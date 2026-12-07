import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const localEnvPath = path.join(projectDir, '.env');
const localEnv = dotenv.config({ path: localEnvPath });

// In this workspace the shared .env is kept at the Desktop level. Prefer a
// project-local .env, and only fall back when that file does not exist.
if (localEnv.error?.code === 'ENOENT') {
  dotenv.config({ path: path.resolve(projectDir, '../../.env') });
}

const requiredInProd = ['JWT_SECRET', 'MONGODB_URI'];
if (process.env.NODE_ENV === 'production') {
  for (const key of requiredInProd) {
    if (!process.env[key] || process.env[key] === 'change-me') {
      throw new Error(`Missing or insecure required environment variable in production: ${key}`);
    }
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agriequip_hub',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  platformFee: Number(process.env.PLATFORM_FEE || 250),
  variableCost: Number(process.env.VARIABLE_COST || 85),
  lateFeeMultiplier: Number(process.env.LATE_FEE_MULTIPLIER || 1.5),
  adminPhone: process.env.ADMIN_PHONE || '9000000000',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
};
