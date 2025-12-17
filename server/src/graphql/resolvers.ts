import { PubSub } from 'graphql-subscriptions';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Order } from '../models/Order';
import { Message } from '../models/Message';
import type { GraphQLContext } from './context';

const pubsub = new PubSub();
const MESSAGE_ADDED = 'MESSAGE_ADDED';

// Validation schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  role: z.enum(['ADMIN', 'CUSTOMER'], { errorMap: () => ({ message: 'Role must be ADMIN or CUSTOMER' }) }),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const productSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(200),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000),
  price: z.number().nonnegative('Price must be non-negative'),
  stock: z.number().int().nonnegative('Stock must be a non-negative integer'),
});

const orderItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
});

const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'Order must have at least one item'),
});

const sendMessageSchema = z.object({
  toUserId: z.string().min(1, 'Recipient user ID is required'),
  content: z.string().min(1, 'Message content cannot be empty').max(2000, 'Message is too long'),
});

// Auth helpers
function requireAuth(ctx: GraphQLContext): void {
  if (!ctx.user) {
    const error = new Error('Unauthorized');
    (error as any).extensions = { code: 'UNAUTHORIZED' };
    throw error;
  }
}

function requireAdmin(ctx: GraphQLContext): void {
  requireAuth(ctx);
  if (ctx.user?.role !== 'ADMIN') {
    const error = new Error('Forbidden');
    (error as any).extensions = { code: 'FORBIDDEN' };
    throw error;
  }
}

function createToken(userId: string, role: 'ADMIN' | 'CUSTOMER'): string {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET || 'dev-secret', {
    expiresIn: '7d',
  });
}

export const resolvers = {
  Query: {
    me: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      if (!ctx.user) return null;
      const user = await User.findById(ctx.user.id).lean();
      if (!user) return null;
      return {
        id: (user as any)._id.toString(),
        email: (user as any).email,
        name: (user as any).name,
        role: (user as any).role,
        createdAt: (user as any).createdAt.toISOString(),
      };
    },

    users: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      const users = await User.find({ isDeleted: false }).lean();
      return users.map((u: any) => ({
        id: u._id.toString(),
        email: u.email,
        name: u.name,
        role: u.role,
        createdAt: u.createdAt.toISOString(),
      }));
    },

    getAdmin: async () => {
      const admin = await User.findOne({ role: 'ADMIN', isDeleted: false }).lean();
      if (!admin) return null;
      return {
        id: (admin as any)._id.toString(),
        email: (admin as any).email,
        name: (admin as any).name,
        role: (admin as any).role,
        createdAt: (admin as any).createdAt.toISOString(),
      };
    },

    products: async () => {
      const products = await Product.find({ isDeleted: false }).lean();
      return products.map((p: any) => ({
        id: p._id.toString(),
        title: p.title,
        description: p.description,
        price: p.price,
        stock: p.stock,
        isDeleted: p.isDeleted,
        createdAt: p.createdAt.toISOString(),
      }));
    },

    product: async (_: unknown, args: { id: string }) => {
      const product = await Product.findOne({ _id: args.id, isDeleted: false }).lean();
      if (!product) return null;
      return {
        id: (product as any)._id.toString(),
        title: (product as any).title,
        description: (product as any).description,
        price: (product as any).price,
        stock: (product as any).stock,
        isDeleted: (product as any).isDeleted,
        createdAt: (product as any).createdAt.toISOString(),
      };
    },

    orders: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const filter = ctx.user?.role === 'ADMIN' ? {} : { user: ctx.user?.id };
      const orders = await Order.find(filter).populate('user').populate('items.product').lean();
      return orders.map((order: any) => ({
        id: order._id.toString(),
        user: {
          id: order.user._id.toString(),
          email: order.user.email,
          name: order.user.name,
          role: order.user.role,
          createdAt: order.user.createdAt.toISOString(),
        },
        items: order.items.map((item: any) => ({
          product: {
            id: item.product._id.toString(),
            title: item.product.title,
            description: item.product.description,
            price: item.product.price,
            stock: item.product.stock,
            isDeleted: item.product.isDeleted,
            createdAt: item.product.createdAt.toISOString(),
          },
          quantity: item.quantity,
          price: item.price,
        })),
        total: order.total,
        status: order.status,
        createdAt: order.createdAt.toISOString(),
      }));
    },

    order: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const order = await Order.findById(args.id).populate('user').populate('items.product').lean();
      if (!order) return null;
      if (ctx.user?.role !== 'ADMIN' && String((order as any).user._id) !== ctx.user?.id) {
        const error = new Error('Forbidden');
        (error as any).extensions = { code: 'FORBIDDEN' };
        throw error;
      }
      return {
        id: (order as any)._id.toString(),
        user: {
          id: (order as any).user._id.toString(),
          email: (order as any).user.email,
          name: (order as any).user.name,
          role: (order as any).user.role,
          createdAt: (order as any).user.createdAt.toISOString(),
        },
        items: (order as any).items.map((item: any) => ({
          product: {
            id: item.product._id.toString(),
            title: item.product.title,
            description: item.product.description,
            price: item.product.price,
            stock: item.product.stock,
            isDeleted: item.product.isDeleted,
            createdAt: item.product.createdAt.toISOString(),
          },
          quantity: item.quantity,
          price: item.price,
        })),
        total: (order as any).total,
        status: (order as any).status,
        createdAt: (order as any).createdAt.toISOString(),
      };
    },

    messages: async (_: unknown, args: { withUserId: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const userId = ctx.user!.id;
      const userRole = ctx.user!.role;

      // Get the other user to check their role
      const otherUser = await User.findById(args.withUserId).lean();
      if (!otherUser) {
        return [];
      }

      let query: any;

      if (userRole === 'ADMIN') {
        // Admin viewing customer chat: show all messages between any admin and this customer
        // Find all admin IDs
        const admins = await User.find({ role: 'ADMIN', isDeleted: false }).select('_id').lean();
        const adminIds = admins.map((a: any) => a._id);

        query = {
          $or: [
            // Messages from any admin to this customer
            { from: { $in: adminIds }, to: args.withUserId },
            // Messages from this customer to any admin
            { from: args.withUserId, to: { $in: adminIds } },
          ],
        };
      } else {
        // Customer viewing admin chat: show all messages between this customer and any admin
        // Find all admin IDs
        const admins = await User.find({ role: 'ADMIN', isDeleted: false }).select('_id').lean();
        const adminIds = admins.map((a: any) => a._id);

        query = {
          $or: [
            // Messages from this customer to any admin
            { from: userId, to: { $in: adminIds } },
            // Messages from any admin to this customer
            { from: { $in: adminIds }, to: userId },
          ],
        };
      }

      const messages = await Message.find(query)
          .sort({ createdAt: 1 })
          .populate('from')
          .populate('to')
          .lean();
      return messages.map((msg: any) => ({
        id: msg._id.toString(),
        from: {
          id: msg.from._id.toString(),
          email: msg.from.email,
          name: msg.from.name,
          role: msg.from.role,
          createdAt: msg.from.createdAt.toISOString(),
        },
        to: {
          id: msg.to._id.toString(),
          email: msg.to.email,
          name: msg.to.name,
          role: msg.to.role,
          createdAt: msg.to.createdAt.toISOString(),
        },
        content: msg.content,
        isRead: msg.isRead || false,
        messageType: msg.messageType || 'TEXT',
        createdAt: msg.createdAt.toISOString(),
      }));
    },
  },

  Mutation: {
    register: async (_: unknown, args: { input: unknown }) => {
      const { email, password, name, role } = registerSchema.parse(args.input);
      const existing = await User.findOne({ email });
      if (existing) {
        const error = new Error('Email already in use');
        (error as any).extensions = { code: 'BAD_USER_INPUT' };
        throw error;
      }
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        email,
        passwordHash,
        name,
        role,
      });
      const token = createToken(user.id, user.role);
      return {
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt.toISOString(),
        },
      };
    },

    login: async (_: unknown, args: { input: unknown }) => {
      const { email, password } = loginSchema.parse(args.input);
      const user = await User.findOne({ email });
      if (!user) {
        const error = new Error('Invalid credentials');
        (error as any).extensions = { code: 'UNAUTHORIZED' };
        throw error;
      }
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        const error = new Error('Invalid credentials');
        (error as any).extensions = { code: 'UNAUTHORIZED' };
        throw error;
      }
      const token = createToken(user.id, user.role);
      return {
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt.toISOString(),
        },
      };
    },

    createProduct: async (_: unknown, args: { input: unknown }, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      const validated = productSchema.parse(args.input);
      const product = await Product.create(validated);
      return {
        id: product._id.toString(),
        title: product.title,
        description: product.description,
        price: product.price,
        stock: product.stock,
        isDeleted: product.isDeleted,
        createdAt: product.createdAt.toISOString(),
      };
    },

    updateProduct: async (_: unknown, args: { id: string; input: unknown }, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      const validated = productSchema.parse(args.input);
      const product = await Product.findByIdAndUpdate(args.id, { $set: validated }, { new: true });
      if (!product) {
        const error = new Error('Product not found');
        (error as any).extensions = { code: 'NOT_FOUND' };
        throw error;
      }
      return {
        id: product._id.toString(),
        title: product.title,
        description: product.description,
        price: product.price,
        stock: product.stock,
        isDeleted: product.isDeleted,
        createdAt: product.createdAt.toISOString(),
      };
    },

    softDeleteProduct: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      const product = await Product.findByIdAndUpdate(args.id, { $set: { isDeleted: true } }, { new: true });
      return Boolean(product);
    },

    createOrder: async (_: unknown, args: { input: unknown }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const validated = createOrderSchema.parse(args.input);
      const productIds = validated.items.map((i) => i.productId);
      const products = await Product.find({
        _id: { $in: productIds },
        isDeleted: false,
      });
      if (products.length !== productIds.length) {
        const error = new Error('Some products not found');
        (error as any).extensions = { code: 'BAD_USER_INPUT' };
        throw error;
      }
      const productMap = new Map(products.map((p) => [p.id, p]));

      // Check stock availability before creating order
      for (const item of validated.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          const error = new Error(`Product ${item.productId} not found`);
          (error as any).extensions = { code: 'BAD_USER_INPUT' };
          throw error;
        }
        if (product.stock < item.quantity) {
          const error = new Error(`Insufficient stock for ${product.title}. Available: ${product.stock}, Requested: ${item.quantity}`);
          (error as any).extensions = { code: 'BAD_USER_INPUT' };
          throw error;
        }
      }

      const itemsWithPrice = validated.items.map((item) => {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new Error('Product not found');
        }
        return {
          product: product.id,
          quantity: item.quantity,
          price: product.price,
        };
      });
      const total = itemsWithPrice.reduce((sum, item) => sum + item.price * item.quantity, 0);

      // Update stock for all products
      for (const item of validated.items) {
        const product = productMap.get(item.productId);
        if (product) {
          product.stock -= item.quantity;
          await product.save();
        }
      }

      const order = await Order.create({
        user: ctx.user!.id,
        items: itemsWithPrice,
        total,
        status: 'PENDING',
      });
      const populated = await order.populate([
        { path: 'user' },
        { path: 'items.product' },
      ]);
      const orderObj = populated.toObject();
      return {
        id: (orderObj as any)._id.toString(),
        user: {
          id: (orderObj as any).user._id.toString(),
          email: (orderObj as any).user.email,
          name: (orderObj as any).user.name,
          role: (orderObj as any).user.role,
          createdAt: (orderObj as any).user.createdAt.toISOString(),
        },
        items: (orderObj as any).items.map((item: any) => ({
          product: {
            id: item.product._id.toString(),
            title: item.product.title,
            description: item.product.description,
            price: item.product.price,
            stock: item.product.stock,
            isDeleted: item.product.isDeleted,
            createdAt: item.product.createdAt.toISOString(),
          },
          quantity: item.quantity,
          price: item.price,
        })),
        total: (orderObj as any).total,
        status: (orderObj as any).status,
        createdAt: (orderObj as any).createdAt.toISOString(),
      };
    },

    sendMessage: async (_: unknown, args: { input: unknown }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const validated = sendMessageSchema.parse(args.input);
      const message = await Message.create({
        from: ctx.user!.id,
        to: validated.toUserId,
        content: validated.content,
      });
      const populated = await message.populate([
        { path: 'from' },
        { path: 'to' },
      ]);
      const msgObj = populated.toObject();
      const messagePayload = {
        id: (msgObj as any)._id.toString(),
        from: {
          id: (msgObj as any).from._id.toString(),
          email: (msgObj as any).from.email,
          name: (msgObj as any).from.name,
          role: (msgObj as any).from.role,
          createdAt: (msgObj as any).from.createdAt.toISOString(),
        },
        to: {
          id: (msgObj as any).to._id.toString(),
          email: (msgObj as any).to.email,
          name: (msgObj as any).to.name,
          role: (msgObj as any).to.role,
          createdAt: (msgObj as any).to.createdAt.toISOString(),
        },
        content: (msgObj as any).content,
        isRead: (msgObj as any).isRead || false,
        messageType: (msgObj as any).messageType || 'TEXT',
        createdAt: (msgObj as any).createdAt.toISOString(),
      };
      await pubsub.publish(MESSAGE_ADDED, {
        messageAdded: messagePayload,
      });
      return messagePayload;
    },
  },

  Subscription: {
    messageAdded: {
      subscribe: async (_: unknown, args: { withUserId: string }, ctx: GraphQLContext) => {
        requireAuth(ctx);
        return pubsub.asyncIterator(MESSAGE_ADDED);
      },
      resolve: async (payload: { messageAdded: any }, args: { withUserId: string }, ctx: GraphQLContext) => {
        const message = payload.messageAdded;
        const userId = ctx.user!.id;
        const userRole = ctx.user!.role;

        // Get the other user to check their role
        const otherUser = await User.findById(args.withUserId).lean();
        if (!otherUser) {
          return null;
        }

        if (userRole === 'ADMIN') {
          // Admin: show message if it's between any admin and the selected customer
          const otherUserRole = (otherUser as any).role;
          if (otherUserRole === 'CUSTOMER') {
            // Check if message is between any admin and this customer
            const messageFromRole = message.from.role;
            const messageToRole = message.to.role;

            if (
                (messageFromRole === 'ADMIN' && message.to.id === args.withUserId) ||
                (messageFromRole === 'CUSTOMER' && message.from.id === args.withUserId && messageToRole === 'ADMIN')
            ) {
              return message;
            }
          }
        } else {
          // Customer: show message if it's between this customer and any admin
          const messageFromRole = message.from.role;
          const messageToRole = message.to.role;

          if (
              (messageFromRole === 'CUSTOMER' && message.from.id === userId && messageToRole === 'ADMIN') ||
              (messageFromRole === 'ADMIN' && message.to.id === userId)
          ) {
            return message;
          }
        }

        return null;
      },
    },
  },
};
