import type { ExpressContext } from 'apollo-server-express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

export interface AuthUser {
  id: string;
  role: 'ADMIN' | 'CUSTOMER';
}

export interface GraphQLContext {
  user: AuthUser | null;
}

interface JwtPayload {
  userId: string;
  role: 'ADMIN' | 'CUSTOMER';
}

async function getUserFromToken(token: string): Promise<AuthUser | null> {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret') as JwtPayload;
    const dbUser = await User.findById(decoded.userId).lean();
    if (!dbUser || (dbUser as any).isDeleted) {
      return null;
    }
    return {
      id: (dbUser as any)._id.toString(),
      role: (dbUser as any).role,
    };
  } catch {
    return null;
  }
}

export const createContext = async ({ req }: ExpressContext): Promise<GraphQLContext> => {
  const authHeader = req?.headers.authorization;
  if (!authHeader) {
    return { user: null };
  }
  const token = authHeader.replace('Bearer ', '');
  const user = await getUserFromToken(token);
  return { user };
};

export const createWsContext = async (ctx: {
  connectionParams?: Record<string, unknown>;
}): Promise<GraphQLContext> => {
  const connectionParams = ctx.connectionParams as { authorization?: string } | undefined;
  if (!connectionParams?.authorization) {
    return { user: null };
  }
  const token = connectionParams.authorization.replace('Bearer ', '');
  const user = await getUserFromToken(token);
  return { user };
};
