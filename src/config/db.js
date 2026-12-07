import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;
let listenersAttached = false;

/** Turn the raw driver/OpenSSL message into something a human can act on. */
export function explainMongoError(err) {
  const msg = String(err?.message || err);
  if (/alert number 80|tlsv1 alert internal error|ssl3_read_bytes/i.test(msg) || /Server selection timed out/i.test(msg)) {
    return [
      'Atlas refused the connection before login. This is almost always the Atlas IP Access List:',
      '  1. Atlas dashboard -> Security -> Network Access -> Add IP Address',
      '  2. Click "Add Current IP Address" (or 0.0.0.0/0 for a college/project demo), Confirm',
      '  3. Wait ~1 minute until the entry shows Active, then run again',
      'Also check: the cluster is not Paused (Database -> Clusters), and your Wi-Fi/hotspot is not blocking port 27017.',
      'Your IP changes on mobile data / hostel Wi-Fi, so re-add it when you switch networks.',
    ].join('\n');
  }
  if (/bad auth|authentication failed/i.test(msg)) {
    return 'Wrong Atlas username/password. Atlas -> Security -> Database Access -> edit the user -> reset password. URL-encode special characters in the password (@ -> %40, # -> %23).';
  }
  if (/ENOTFOUND|querySrv|ECONNREFUSED.*_mongodb/i.test(msg)) {
    return 'Could not resolve the cluster hostname. Check MONGODB_URI spelling and your internet/DNS (try switching Wi-Fi or DNS to 8.8.8.8).';
  }
  return null;
}

export async function connectDB(uri = env.mongodbUri, retries = 3) {
  if (isConnected && mongoose.connection.readyState === 1) return mongoose.connection;

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('connected', () => { isConnected = true; });
    mongoose.connection.on('disconnected', () => { isConnected = false; });
    // Do not spam the raw OpenSSL error on every retry; connectDB() reports it once.
    mongoose.connection.on('error', () => {});
  }

  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 15000,
        connectTimeoutMS: 15000,
        family: 4, // force IPv4: avoids TLS/IPv6 handshake failures on many Indian ISPs and hotspots
        maxPoolSize: 10,
      });
      isConnected = true;
      return mongoose.connection;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  const hint = explainMongoError(lastErr);
  if (hint) lastErr.message = `${lastErr.message}\n\n${hint}`;
  throw lastErr;
}

export async function closeDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    isConnected = false;
  }
}
