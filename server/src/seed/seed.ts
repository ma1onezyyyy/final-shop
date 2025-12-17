import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Order } from '../models/Order';
import { Message } from '../models/Message';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/final_shop';

const PRODUCTS = [
  // Electronics
  { title: 'iPhone 15 Pro Max', description: 'Latest iPhone with A17 Pro chip, 256GB storage, Titanium design. Professional camera system with 5x zoom.', price: 1199.99, stock: 15 },
  { title: 'Samsung Galaxy S24 Ultra', description: 'Premium Android phone with S Pen, 512GB, 200MP camera, Snapdragon 8 Gen 3.', price: 1099.99, stock: 12 },
  { title: 'MacBook Pro 16" M3', description: 'Powerful laptop with M3 Max chip, 32GB RAM, 1TB SSD. Perfect for professionals and creators.', price: 3499.99, stock: 8 },
  { title: 'Dell XPS 15', description: 'High-performance laptop with Intel i9, 32GB RAM, 1TB SSD, 4K OLED display.', price: 2299.99, stock: 10 },
  { title: 'iPad Pro 12.9"', description: 'M2 chip, 256GB, Liquid Retina XDR display. Ideal for creative professionals.', price: 1099.99, stock: 20 },
  
  // Audio
  { title: 'Sony WH-1000XM5', description: 'Premium noise-cancelling headphones with 30-hour battery, LDAC support.', price: 399.99, stock: 25 },
  { title: 'AirPods Pro 2', description: 'Active noise cancellation, Spatial Audio, MagSafe charging case.', price: 249.99, stock: 30 },
  { title: 'Bose QuietComfort 45', description: 'Industry-leading noise cancellation, 24-hour battery life.', price: 329.99, stock: 18 },
  { title: 'JBL Flip 6', description: 'Portable Bluetooth speaker, waterproof, 12-hour battery, powerful bass.', price: 129.99, stock: 40 },
  
  // Gaming
  { title: 'PlayStation 5', description: 'Next-gen gaming console with 825GB SSD, 4K gaming, ray tracing support.', price: 499.99, stock: 5 },
  { title: 'Xbox Series X', description: 'Most powerful Xbox ever, 1TB SSD, 4K gaming at 60fps, backward compatible.', price: 499.99, stock: 6 },
  { title: 'Nintendo Switch OLED', description: '7-inch OLED screen, 64GB storage, enhanced audio, dock included.', price: 349.99, stock: 15 },
  { title: 'Steam Deck 512GB', description: 'Handheld gaming PC, 512GB SSD, 7-inch touchscreen, runs full PC games.', price: 649.99, stock: 8 },
  { title: 'Razer DeathAdder V3', description: 'Pro gaming mouse, 30K DPI sensor, 90-hour battery, wireless.', price: 149.99, stock: 22 },
  { title: 'Logitech G Pro X Keyboard', description: 'Mechanical gaming keyboard, RGB lighting, GX Blue switches.', price: 199.99, stock: 18 },
  
  // Smart Home
  { title: 'Amazon Echo Dot 5', description: 'Smart speaker with Alexa, improved audio, temperature sensor.', price: 49.99, stock: 50 },
  { title: 'Google Nest Hub Max', description: '10-inch smart display, camera, Google Assistant, video calls.', price: 229.99, stock: 20 },
  { title: 'Philips Hue Starter Kit', description: '3 color bulbs + bridge, 16M colors, voice control compatible.', price: 199.99, stock: 15 },
  { title: 'Ring Video Doorbell Pro 2', description: '1080p HD video, motion detection, two-way talk, night vision.', price: 249.99, stock: 12 },
  
  // Cameras
  { title: 'Canon EOS R6 Mark II', description: 'Full-frame mirrorless camera, 24MP, 4K video, 40fps burst.', price: 2499.99, stock: 5 },
  { title: 'Sony A7 IV', description: '33MP full-frame camera, 4K 60p video, 10fps continuous shooting.', price: 2499.99, stock: 4 },
  { title: 'GoPro Hero 12', description: 'Action camera, 5.3K video, HyperSmooth 6.0, waterproof to 33ft.', price: 399.99, stock: 25 },
  { title: 'DJI Mini 4 Pro', description: '4K drone, 34-min flight time, obstacle sensing, 3-axis gimbal.', price: 1099.99, stock: 8 },
  
  // Accessories
  { title: 'Apple Watch Series 9', description: '45mm GPS, Always-On display, S9 chip, health tracking.', price: 429.99, stock: 20 },
  { title: 'Samsung Galaxy Watch 6', description: '44mm, LTE, health monitoring, sleep tracking, 40-hour battery.', price: 329.99, stock: 18 },
  { title: 'Anker Power Bank 20000mAh', description: 'High-speed charging, USB-C PD, compatible with all devices.', price: 49.99, stock: 35 },
  { title: 'Belkin MagSafe Charger', description: '15W wireless charging, compatible with iPhone 12 and later.', price: 39.99, stock: 45 },
  { title: 'Samsung 980 PRO 2TB SSD', description: 'NVMe M.2 SSD, 7000MB/s read speed, perfect for gaming.', price: 199.99, stock: 15 },
  { title: 'Corsair Vengeance 32GB RAM', description: 'DDR5 5600MHz, RGB lighting, compatible with latest CPUs.', price: 149.99, stock: 20 },
  
  // Monitors & Displays
  { title: 'LG UltraGear 27" 4K', description: '27-inch 4K monitor, 144Hz, HDR10, G-Sync compatible.', price: 449.99, stock: 12 },
  { title: 'Samsung Odyssey G9', description: '49-inch curved gaming monitor, 240Hz, QLED, dual QHD.', price: 1299.99, stock: 6 },
  { title: 'Dell UltraSharp 32" 4K', description: 'Professional monitor, 4K UHD, USB-C, color-accurate display.', price: 699.99, stock: 10 },
  
  // Storage & Peripherals
  { title: 'WD My Passport 4TB', description: 'Portable external hard drive, USB 3.0, password protection.', price: 119.99, stock: 30 },
  { title: 'SanDisk Extreme Pro 1TB', description: 'SD card, 200MB/s read, 4K video recording, durable.', price: 149.99, stock: 25 },
  { title: 'Logitech MX Master 3S', description: 'Wireless mouse, 8K DPI, 70-day battery, ergonomic design.', price: 99.99, stock: 28 },
  { title: 'Keychron K8 Pro', description: 'Wireless mechanical keyboard, RGB backlight, hot-swappable switches.', price: 119.99, stock: 22 },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error('MongoDB connection not initialized');
    }
    await db.dropDatabase();
    console.log('🗑️  Dropped existing database');

    // Create admin user
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const admin = await User.create({
      email: 'admin@shop.com',
      passwordHash: adminPasswordHash,
      name: 'Admin User',
      role: 'ADMIN',
    });
    console.log('👤 Created admin user');

    // Create customer users
    const customerPasswordHash = await bcrypt.hash('customer123', 10);
    const customer1 = await User.create({
      email: 'customer1@shop.com',
      passwordHash: customerPasswordHash,
      name: 'John Doe',
      role: 'CUSTOMER',
    });

    const customer2 = await User.create({
      email: 'customer2@shop.com',
      passwordHash: customerPasswordHash,
      name: 'Jane Smith',
      role: 'CUSTOMER',
    });
    console.log('👥 Created customer users');

    // Create products
    const products = await Product.create(PRODUCTS);
    console.log(`📦 Created ${products.length} products`);

    // Create sample orders
    const order1 = await Order.create({
      user: customer1._id,
      items: [
        { product: products[0]._id, quantity: 1, price: products[0].price },
        { product: products[5]._id, quantity: 1, price: products[5].price },
      ],
      total: products[0].price + products[5].price,
      status: 'PENDING',
    });

    const order2 = await Order.create({
      user: customer2._id,
      items: [{ product: products[2]._id, quantity: 1, price: products[2].price }],
      total: products[2].price,
      status: 'PAID',
    });
    console.log('🛒 Created sample orders');

    // Create sample messages
    await Message.create([
      {
        from: customer1._id,
        to: admin._id,
        content: 'Hello, I have a question about my order delivery.',
        isRead: false,
        messageType: 'TEXT',
      },
      {
        from: admin._id,
        to: customer1._id,
        content: 'Hi! How can I help you today?',
        isRead: false,
        messageType: 'TEXT',
      },
    ]);
    console.log('💬 Created sample messages');

    console.log('\n✅ Seed completed successfully!');
    console.log('\n📋 Test accounts:');
    console.log('   Admin: admin@shop.com / admin123');
    console.log('   Customer: customer1@shop.com / customer123');
    console.log(`\n📊 Created: ${await User.countDocuments()} users, ${await Product.countDocuments()} products, ${await Order.countDocuments()} orders`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
