import { resolvers } from '../graphql/resolvers';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Order } from '../models/Order';
import { Message } from '../models/Message';
import bcrypt from 'bcryptjs';
import type { GraphQLContext } from '../graphql/context';

jest.mock('../models/User');
jest.mock('../models/Product');
jest.mock('../models/Order');
jest.mock('../models/Message');

const mockContext: GraphQLContext = {
  user: { id: 'user123', role: 'CUSTOMER' },
};

const mockAdminContext: GraphQLContext = {
  user: { id: 'admin123', role: 'ADMIN' },
};

describe('Resolvers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Query.me', () => {
    it('should return null if user not authenticated', async () => {
      const result = await resolvers.Query.me(null, null, { user: null });
      expect(result).toBeNull();
    });

    it('should return user if authenticated', async () => {
      const mockUser = {
        _id: 'user123',
        email: 'test@test.com',
        name: 'Test',
        role: 'CUSTOMER',
        createdAt: new Date(),
      };
      (User.findById as jest.Mock).mockResolvedValue(mockUser);
      const result = await resolvers.Query.me(null, null, mockContext);
      expect(result).toBeDefined();
      expect(result?.email).toBe(mockUser.email);
    });
  });

  describe('Query.products', () => {
    it('should return all non-deleted products', async () => {
      const mockProducts = [
        { _id: '1', title: 'Product 1', isDeleted: false, createdAt: new Date() },
        { _id: '2', title: 'Product 2', isDeleted: false, createdAt: new Date() },
      ];
      (Product.find as jest.Mock).mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockProducts),
      });
      const result = await resolvers.Query.products(null, null, { user: null });
      expect(result).toHaveLength(2);
    });
  });

  describe('Mutation.register', () => {
    it('should register a new user', async () => {
      const input = { email: 'new@test.com', password: 'password123', name: 'New User' };
      (User.findOne as jest.Mock).mockResolvedValue(null);
      (User.create as jest.Mock).mockResolvedValue({
        _id: 'new123',
        email: input.email,
        name: input.name,
        role: 'CUSTOMER',
        createdAt: new Date(),
      });
      const result = await resolvers.Mutation.register(null, { input }, { user: null });
      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(input.email);
    });

    it('should throw error if email already exists', async () => {
      const input = { email: 'existing@test.com', password: 'password123', name: 'User' };
      (User.findOne as jest.Mock).mockResolvedValue({ _id: 'existing' });
      await expect(resolvers.Mutation.register(null, { input }, { user: null })).rejects.toThrow(
        'Email already in use',
      );
    });
  });

  describe('Mutation.login', () => {
    it('should login with valid credentials', async () => {
      const input = { email: 'test@test.com', password: 'password123' };
      const mockUser = {
        _id: 'user123',
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 10),
        name: 'Test',
        role: 'CUSTOMER',
        createdAt: new Date(),
      };
      (User.findOne as jest.Mock).mockResolvedValue(mockUser);
      const result = await resolvers.Mutation.login(null, { input }, { user: null });
      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(input.email);
    });

    it('should throw error with invalid credentials', async () => {
      const input = { email: 'test@test.com', password: 'wrong' };
      (User.findOne as jest.Mock).mockResolvedValue({
        passwordHash: await bcrypt.hash('correct', 10),
      });
      await expect(resolvers.Mutation.login(null, { input }, { user: null })).rejects.toThrow(
        'Invalid credentials',
      );
    });
  });

  describe('Mutation.createProduct', () => {
    it('should create product as admin', async () => {
      const input = {
        title: 'New Product',
        description: 'Description',
        price: 99.99,
        stock: 10,
      };
      const mockProduct = {
        _id: 'prod123',
        ...input,
        isDeleted: false,
        createdAt: new Date(),
      };
      (Product.create as jest.Mock).mockResolvedValue(mockProduct);
      const result = await resolvers.Mutation.createProduct(null, { input }, mockAdminContext);
      expect(result.title).toBe(input.title);
    });

    it('should throw error if not admin', async () => {
      const input = { title: 'Product', description: 'Desc', price: 10, stock: 5 };
      await expect(
        resolvers.Mutation.createProduct(null, { input }, mockContext),
      ).rejects.toThrow('Forbidden');
    });
  });

  describe('Mutation.createOrder', () => {
    it('should create order with valid products', async () => {
      const input = {
        items: [
          { productId: 'prod1', quantity: 2 },
          { productId: 'prod2', quantity: 1 },
        ],
      };
      const mockProducts = [
        { id: 'prod1', price: 10 },
        { id: 'prod2', price: 20 },
      ];
      (Product.find as jest.Mock).mockResolvedValue(mockProducts);
      const mockOrder = {
        _id: 'order123',
        user: mockContext.user!.id,
        items: [],
        total: 40,
        populate: jest.fn().mockResolvedValue({
          toObject: () => ({
            _id: 'order123',
            user: { _id: 'user123', email: 'test@test.com', name: 'Test', role: 'CUSTOMER', createdAt: new Date() },
            items: [],
            total: 40,
            status: 'PENDING',
            createdAt: new Date(),
          }),
        }),
      };
      (Order.create as jest.Mock).mockResolvedValue(mockOrder);
      const result = await resolvers.Mutation.createOrder(null, { input }, mockContext);
      expect(result.total).toBe(40);
    });
  });

  describe('Mutation.sendMessage', () => {
    it('should send message and publish event', async () => {
      const input = { toUserId: 'user456', content: 'Hello' };
      const mockMessage = {
        _id: 'msg123',
        from: mockContext.user!.id,
        to: input.toUserId,
        content: input.content,
        populate: jest.fn().mockResolvedValue({
          toObject: () => ({
            _id: 'msg123',
            from: { _id: mockContext.user!.id, email: 'test@test.com', name: 'Test', role: 'CUSTOMER', createdAt: new Date() },
            to: { _id: input.toUserId, email: 'other@test.com', name: 'Other', role: 'CUSTOMER', createdAt: new Date() },
            content: input.content,
            createdAt: new Date(),
          }),
        }),
      };
      (Message.create as jest.Mock).mockResolvedValue(mockMessage);
      const result = await resolvers.Mutation.sendMessage(null, { input }, mockContext);
      expect(result.content).toBe(input.content);
    });
  });
});
