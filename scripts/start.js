// `npm start`: use MongoDB Atlas when reachable, otherwise fall back to the
// zero-setup SQLite backend so the app is never down. Force one with BACKEND=atlas|local.
import { env } from '../src/config/env.js';

const forced = (process.env.BACKEND || '').toLowerCase();
const hasUri = Boolean(process.env.MONGODB_URI);

async function useLocal(reason) {
  if (reason) console.warn(`\n[start] ${reason}\n[start] Falling back to the local SQLite backend (data in ./data). Fix Atlas, then restart to switch back.\n`);
  await import('../server/index.js');
}

if (forced === 'local' || (!hasUri && forced !== 'atlas')) {
  await useLocal(forced === 'local' ? '' : 'MONGODB_URI is not set in .env.');
} else {
  const { connectDB, closeDB, explainMongoError } = await import('../src/config/db.js');
  try {
    await connectDB(env.mongodbUri, 2);
    await closeDB();
    console.log('[start] MongoDB Atlas reachable - starting Atlas backend');
    await import('../src/index.js');
  } catch (err) {
    if (forced === 'atlas') { console.error(err.message); process.exit(1); }
    await useLocal(`Atlas connection failed: ${String(err.message).split('\n')[0]}\n${explainMongoError(err) || ''}`);
  }
}
