import { env } from './config/env.js';
import { connectDB, closeDB } from './config/db.js';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { hashPassword } from './utils/crypto.js';

async function ensureAdmin() {
  const adminExists = await User.findOne({ role: 'admin' });
  if (!adminExists) {
    await User.create({
      name: 'Platform Admin',
      phone: env.adminPhone,
      password_hash: hashPassword(env.adminPassword),
      role: 'admin',
      verified: 1,
      district: 'Pune',
    });
    console.log(`Created admin account: ${env.adminPhone}`);
  }
}

async function start() {
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`AgriEquip Hub running -> http://localhost:${env.port}`);
  });

  // Keep the web app available while MongoDB is offline or misconfigured.
  // Database-backed API requests report a clear 503 until the connection works.
  connectDB()
    .then(ensureAdmin)
    .catch((err) => {
      console.error('MongoDB unavailable; the web page is running, but API features are paused:', err.message);
    });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await closeDB();
      } catch (err) {
        console.error('Error while closing MongoDB:', err.message);
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
