// Downloads photos from URLs YOU choose (e.g. Google Images: right-click image -> "Copy image address")
// into public/img/equipment/. Edit scripts/photo-urls.txt, then run:  npm run photos:urls
// Line format:   <file name> <image URL>      (lines starting with # or without a URL are ignored)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../public/img/equipment');
const LIST = path.join(here, 'photo-urls.txt');
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', Accept: 'image/*,*/*' };

fs.mkdirSync(OUT, { recursive: true });
let ok = 0, bad = 0;
for (const raw of fs.readFileSync(LIST, 'utf8').split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const m = line.match(/^(\S+)\s+(https?:\/\/\S+)$/);
  if (!m) continue;
  const [, name, url] = m;
  const file = path.join(OUT, name.endsWith('.jpg') ? name : `${name}.jpg`);
  try {
    const r = await fetch(url, { headers: UA, redirect: 'follow' });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) throw new Error(`not an image (HTTP ${r.status}, ${type || 'no type'})`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 3000) throw new Error('file too small');
    fs.writeFileSync(file, buf);
    console.log(`OK   ${path.basename(file)}`); ok++;
  } catch (e) { console.log(`FAIL ${name}: ${e.message}`); bad++; }
}
console.log(`\n${ok} saved, ${bad} failed. Hard-refresh the browser.`);
if (bad) console.log('For a failed one: open the image in a new tab, right-click -> Save image as, and use the file name shown above in public/img/equipment/.');
