import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import { ApolloServer } from 'apollo-server-express';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { useServer } from 'graphql-ws/lib/use/ws';
import { WebSocketServer } from 'ws';
import type { Express } from 'express';
import type { Server } from 'http';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import { createContext, createWsContext } from './graphql/context';

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo:27017/final_shop';

async function start() {
  const app: Express = express();
  const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:3000';
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        // Allow localhost and the configured client origin
        if (origin === clientOrigin || origin.includes('localhost')) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );

  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  const httpServer: Server = http.createServer(app);

  const schema = makeExecutableSchema({ typeDefs, resolvers });

  const wsServer = new WebSocketServer({
    server: httpServer,
    path: process.env.WS_PATH || '/graphql',
  });

  useServer(
    {
      schema,
      context: createWsContext,
    },
    wsServer,
  );

  const apolloServer = new ApolloServer({
    schema,
    context: createContext,
    formatError: (formattedError) => {
      const code = formattedError.extensions?.code || 'INTERNAL_SERVER_ERROR';
      return {
        message: formattedError.message,
        locations: formattedError.locations,
        path: formattedError.path,
        extensions: {
          code,
          details: formattedError.extensions?.details,
        },
      };
    },
  });

  await apolloServer.start();
  apolloServer.applyMiddleware({
    app: app as any,
    path: process.env.GRAPHQL_PATH || '/graphql',
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server ready at http://0.0.0.0:${PORT}${apolloServer.graphqlPath}`);
    console.log(`📡 WebSocket ready at ws://0.0.0.0:${PORT}${process.env.WS_PATH || '/graphql'}`);
  });
}

start().catch((err) => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});
