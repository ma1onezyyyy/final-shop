import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Order } from '../models/Order';
import bcrypt from 'bcryptjs';
import { resolvers } from '../graphql/resolvers';
import type { GraphQLContext } from '../graphql/context';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await User.deleteMany({});
  await Product.deleteMany({});
  await Order.deleteMany({});
});

describe('Integration Tests', () => {
  it('should create user, product, and order end-to-end', async () => {
    const passwordHash = await bcrypt.hash('password123', 10);
    const user = await User.create({
      email: 'test@test.com',
      passwordHash,
      name: 'Test User',
      role: 'CUSTOMER',
    });

    const product = await Product.create({
      title: 'Test Product',
      description: 'Test description for integration test',
      price: 99.99,
      stock: 10,
    });

    const context: GraphQLContext = {
      user: { id: user._id.toString(), role: 'CUSTOMER' },
    };

    const orderInput = {
      items: [{ productId: product._id.toString(), quantity: 2 }],
    };

    const order = await resolvers.Mutation.createOrder(null, { input: orderInput }, context);

    expect(order).toBeDefined();
    expect(order.total).toBe(product.price * 2);

    const savedOrder = await Order.findById(order.id).populate('user').populate('items.product');
    expect(savedOrder).toBeDefined();
    expect(savedOrder?.user._id.toString()).toBe(user._id.toString());
    expect(savedOrder?.items).toHaveLength(1);
  });

  it('should register and login user', async () => {
    const registerInput = {
      email: 'newuser@test.com',
      password: 'password123',
      name: 'New User',
    };

    const registerResult = await resolvers.Mutation.register(null, { input: registerInput }, {
      user: null,
    });

    expect(registerResult).toHaveProperty('token');
    expect(registerResult.user.email).toBe(registerInput.email);

    const loginInput = {
      email: registerInput.email,
      password: registerInput.password,
    };

    const loginResult = await resolvers.Mutation.login(null, { input: loginInput }, { user: null });

    expect(loginResult).toHaveProperty('token');
    expect(loginResult.user.email).toBe(registerInput.email);
  });
});
