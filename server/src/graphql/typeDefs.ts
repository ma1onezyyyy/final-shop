import { gql } from 'apollo-server-express';

export const typeDefs = gql`
  enum UserRole {
    ADMIN
    CUSTOMER
  }

  type User {
    id: ID!
    email: String!
    name: String!
    role: UserRole!
    createdAt: String!
  }

  type Product {
    id: ID!
    title: String!
    description: String!
    price: Float!
    stock: Int!
    isDeleted: Boolean!
    createdAt: String!
  }

  type OrderItem {
    product: Product!
    quantity: Int!
    price: Float!
  }

  type Order {
    id: ID!
    user: User!
    items: [OrderItem!]!
    total: Float!
    status: String!
    createdAt: String!
  }

  type Message {
    id: ID!
    from: User!
    to: User!
    content: String!
    isRead: Boolean!
    messageType: String!
    createdAt: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input RegisterInput {
    email: String!
    password: String!
    name: String!
    role: UserRole!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input ProductInput {
    title: String!
    description: String!
    price: Float!
    stock: Int!
  }

  input OrderItemInput {
    productId: ID!
    quantity: Int!
  }

  input CreateOrderInput {
    items: [OrderItemInput!]!
  }

  input SendMessageInput {
    toUserId: ID!
    content: String!
  }

  type Query {
    me: User
    users: [User!]!
    getAdmin: User
    products: [Product!]!
    product(id: ID!): Product
    orders: [Order!]!
    order(id: ID!): Order
    messages(withUserId: ID!): [Message!]!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    createProduct(input: ProductInput!): Product!
    updateProduct(id: ID!, input: ProductInput!): Product!
    softDeleteProduct(id: ID!): Boolean!
    createOrder(input: CreateOrderInput!): Order!
    sendMessage(input: SendMessageInput!): Message!
  }

  type Subscription {
    messageAdded(withUserId: ID!): Message!
  }
`;
