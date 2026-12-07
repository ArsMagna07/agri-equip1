// Downloads a UNIQUE free-licensed photo for every machine (plus one per category as fallback)
// from Wikimedia Commons into public/img/equipment/.
//   1) start the app  2) in another terminal:  npm run photos
//   FORCE=1 npm run photos   -> re-download everything
// Machines are read from the running app (API_URL, default http://localhost:3000/api/equipment);
// if the app isn't running, the built-in demo machine list is used.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/img/equipment');
const API = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api/equipment`;
const force = process.env.FORCE === '1';
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const CAT_QUERIES = {
  'tractor': ['tractor', 'tractor ploughing', 'tractor field', 'farm tractor India'],
  'harvester': ['combine harvester', 'combine harvester wheat', 'harvester harvesting crop', 'combine harvesting'],
  'power-tiller': ['power tiller', 'walk-behind tractor', 'two-wheel tractor', 'hand tractor tiller'],
  'rotavator': ['rotavator', 'rotary tiller tractor', 'rotary tillage', 'tractor tillage implement'],
  'sprayer': ['crop sprayer', 'agricultural sprayer', 'pesticide spraying farm', 'knapsack sprayer'],
  'seed-drill': ['seed drill', 'seed drill tractor', 'sowing machine tractor', 'planter tractor'],
  'thresher': ['thresher', 'threshing machine', 'wheat threshing', 'paddy thresher'],
  'drone': ['agricultural drone spraying', 'agriculture drone', 'spraying drone farm'],
  'irrigation-pump': ['irrigation pump', 'water pump farm', 'diesel water pump', 'pump irrigation field'],
};
const BUILTIN = [
  ['Mahindra Arjun 555 DI (45 HP) + Rotavator', 'Tractor'], ['John Deere 5050D + Seed Drill', 'Seed Drill'],
  ['Kartar 4000 Multi-Crop Combine Harvester', 'Harvester'], ['VST Shakti 24 HP Compact Mini Tractor', 'Tractor'],
  ['ASPEE Tractor-Mounted Boom Sprayer', 'Sprayer'], ['Honda FJ500 Power Tiller / Weeder', 'Power Tiller'],
  ['Shaktiman 6ft Heavy Rotavator', 'Rotavator'], ['Garuda Agri Spraying Drone (10L)', 'Drone'],
];
const BAD = /diagram|drawing|illustration|logo|map\b|poster|model|toy|museum|stamp|postcard|painting|engraving|patent|scheme|cutaway/i;
const UA = { 'User-Agent': 'AgriEquipHub-demo/1.0 (local project photo fetch)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || '').replace(/<[^>]*>/g, '').trim();
const sha = (b) => crypto.createHash('sha1').update(b).digest('hex');

async function getJson(url) {
  for (let a = 1; a <= 3; a++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return await r.json(); } catch { /* retry */ }
    await sleep(1500 * a);
  }
  return null;
}
async function search(q) {
  const api = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: q, gsrnamespace: '6', gsrlimit: '40',
    prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '900', origin: '*',
  });
  const data = await getJson(api);
  return Object.values(data?.query?.pages || {}).sort((a, b) => a.index - b.index)
    .map((p) => ({ title: p.title, i: p.imageinfo?.[0] }))
    .filter(({ title, i }) => i && i.mime === 'image/jpeg' && i.width >= 700 && i.height >= 400
      && i.width >= i.height && i.thumburl && !BAD.test(title));
}
async function download(url) {
  for (let a = 1; a <= 3; a++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 5000) return b; }
    } catch { /* retry */ }
    await sleep(2000 * a);
  }
  return null;
}

fs.mkdirSync(OUT, { recursive: true });
const usedTitles = new Set(); const usedHashes = new Set();
const creditsFile = path.join(OUT, 'CREDITS.txt');
if (fs.existsSync(creditsFile)) {
  for (const line of fs.readFileSync(creditsFile, 'utf8').split('\n')) { const t = line.split(' - ')[1]; if (t) usedTitles.add(t.trim()); }
}
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.jpg')) usedHashes.add(sha(fs.readFileSync(path.join(OUT, f))));

// the machines to cover
let items = [];
try {
  const r = await fetch(API); const j = await r.json();
  const arr = Array.isArray(j) ? j : j.items || [];
  items = arr.map((e) => [e.title, e.category]).filter(([t]) => t);
  console.log(`Read ${items.length} machines from ${API}`);
} catch { console.log(`App not reachable at ${API} - using the built-in demo machine list.`); }
if (!items.length) items = BUILTIN;

async function fetchOne(file, queries, label) {
  if (!force && fs.existsSync(file) && fs.statSync(file).size > 5000) { console.log(`SKIP ${path.basename(file)} (exists)`); return true; }
  for (const q of queries) {
    for (const c of await search(q)) {
      if (usedTitles.has(c.title)) continue;
      const buf = await download(c.i.thumburl);
      if (!buf || usedHashes.has(sha(buf))) continue;
      fs.writeFileSync(file, buf); usedTitles.add(c.title); usedHashes.add(sha(buf));
      const m = c.i.extmetadata || {};
      fs.appendFileSync(creditsFile, `${path.basename(file)} - ${c.title} - ${strip(m.Artist?.value)} - ${strip(m.LicenseShortName?.value)} - ${c.i.descriptionurl}\n`);
      console.log(`OK   ${path.basename(file)}  <- ${c.title}`);
      await sleep(1000); return true;
    }
    await sleep(500);
  }
  console.log(`FAIL ${label}: no photo found`); return false;
}

const failed = [];
for (const [title, category] of items) {   // one unique photo per machine
  const base = title.replace(/[^a-zA-Z0-9 ]+/g, ' ').replace(/\b\d+\s*(HP|ft|L)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  const queries = [base, ...(CAT_QUERIES[slug(category)] || [category])];
  if (!(await fetchOne(path.join(OUT, `item-${slug(title)}.jpg`), queries, title))) failed.push(title);
}
const cats = [...new Set([...Object.keys(CAT_QUERIES), ...items.map(([, c]) => slug(c))])];
for (const c of cats) {                    // per-category fallback photos
  if (!(await fetchOne(path.join(OUT, `${c}.jpg`), CAT_QUERIES[c] || [c], c))) failed.push(c);
}
console.log(failed.length ? `\nStill missing: ${failed.join(', ')}\nRe-run npm run photos, or save your own photo using the file name shown.` : '\nAll photos ready. Credits: public/img/equipment/CREDITS.txt');
