// Usage: npm run check-db   -> tells you exactly why Atlas is (not) connecting.
import dns from 'node:dns/promises';
import net from 'node:net';
import { env } from '../src/config/env.js';
import { connectDB, closeDB, explainMongoError } from '../src/config/db.js';

const uri = env.mongodbUri;
const redacted = uri.replace(/(:\/\/[^:]+:)[^@]+@/, '$1****@');
console.log('URI :', redacted);

const host = (uri.match(/@([^/?]+)/) || [])[1];
if (uri.startsWith('mongodb+srv://') && host) {
  try {
    const srv = await dns.resolveSrv('_mongodb._tcp.' + host);
    console.log(`DNS : OK (${srv.length} shard hosts)`);
    await new Promise((resolve) => {
      const s = net.connect({ host: srv[0].name, port: srv[0].port, timeout: 6000 });
      s.on('connect', () => { console.log('TCP : OK (port 27017 reachable)'); s.destroy(); resolve(); });
      s.on('timeout', () => { console.log('TCP : TIMEOUT - network/firewall blocks port 27017 (try mobile hotspot)'); s.destroy(); resolve(); });
      s.on('error', (e) => { console.log('TCP : FAIL -', e.code); resolve(); });
    });
  } catch (e) {
    console.log('DNS : FAIL -', e.code || e.message, '\n      -> check internet / switch DNS to 8.8.8.8');
  }
}

try {
  await connectDB(uri, 1);
  console.log('AUTH: OK - Atlas connection works.');
  await closeDB();
} catch (err) {
  console.log('AUTH: FAIL -', String(err.message).split('\n')[0]);
  const hint = explainMongoError(err);
  if (hint) console.log('\nFIX :\n' + hint);
  process.exitCode = 1;
}
