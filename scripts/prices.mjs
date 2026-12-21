// Daily Element Games price catalogue for the wishlist.
// Reads each 40K faction category page (allowed by elementgames.co.uk/robots.txt; /search is not used),
// and writes data/prices/element-games.json. Polite: one request every few seconds.
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
const BASE = 'https://elementgames.co.uk/';
const UA = 'Mozilla/5.0 (compatible; army-tracker-prices/1.0; personal wishlist, once a day)';
const FACTIONS = {
  'Adeptus Custodes': ['adeptus-custodes', 'custodes'], 'Adeptus Mechanicus': ['adeptus-mechanicus'], 'Adeptus Sororitas': ['sisters-of-battle', 'adepta-sororitas'],
  'Aeldari': ['eldar', 'aeldari'], 'Astra Militarum': ['imperial-guard', 'astra-militarum'], 'Black Templars': ['black-templars-5069', 'black-templars'],
  'Blood Angels': ['blood-angels'], 'Chaos Daemons': ['chaos-daemons'], 'Chaos Knights': ['chaos-knights'], 'Chaos Space Marines': ['chaos-space-marines'],
  'Dark Angels': ['dark-angels'], 'Death Guard': ['death-guard'], 'Deathwatch': ['deathwatch'], 'Drukhari': ['dark-eldar', 'drukhari'],
  "Emperor's Children": ['emperors-children'], 'Genestealer Cults': ['genestealer-cults'], 'Grey Knights': ['grey-knights'], 'Imperial Agents': ['imperial-agents'],
  'Imperial Knights': ['imperial-knights'], 'Leagues of Votann': ['leagues-of-votann'], 'Necrons': ['necrons'], 'Orks': ['orks'],
  'Space Marines': ['space-marines', 'ultramarines', 'imperial-fists-5670', 'iron-hands', 'raven-guard', 'salamanders-', 'white-scars'],
  'Space Wolves': ['space-wolves'], "T'au Empire": ['tau-empire'], 'Thousand Sons': ['thousand-sons'], 'Tyranids': ['tyranids'], 'World Eaters': ['world-eaters'],
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ent = s => s.replace(/&pound;/g, '£').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&ndash;/g, '–').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
async function get(url) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-GB' } }); if (r.ok) return await r.text(); console.log('HTTP', r.status, url); if (r.status === 404) return null; }
    catch (e) { console.log('fetch failed', url, e.message); }
    await sleep(5000);
  }
  return null;
}
function parse(html) {
  const out = [];
  for (const block of html.split('class="productgrid"').slice(1)) {
    const t = block.match(/class="producttitle"[^>]*>([^<]+)</); const h = block.match(/href="(?:\.\.\/)*([^"#?]+)"/);
    const p = block.match(/class="price"[^>]*>\s*&pound;([\d,.]+)/); const o = block.match(/class="oldprice"[^>]*>\s*&pound;([\d,.]+)/);
    if (!t || !h || !p) continue;
    const name = ent(t[1]); if (!name) continue;
    out.push({ name, price: +p[1].replace(/,/g, ''), rrp: o ? +o[1].replace(/,/g, '') : null, url: BASE + h[1].replace(/^\/+/, ''), stock: !/out of stock|pre-?order only|no longer available/i.test(block.slice(0, 4000)) });
  }
  return out;
}
const cats = await get(BASE + 'sitemap/categories.xml');
const known = new Set(cats ? [...cats.matchAll(/games-workshop\/warhammer-40k\/([^<\/]+)<\/loc>/g)].map(m => m[1]) : []);
console.log('40K categories in sitemap:', known.size, [...known].join(' '));
if (process.env.PROBE) { for (const u of ['games-workshop/warhammer-40k', 'games-workshop/warhammer-40k?page=2']) { const h = await get(BASE + u); console.log('ROOT', u, h ? parse(h).map(x => x.name).join(' | ') : 'none'); await sleep(3000); } }
const result = { updated: new Date().toISOString().slice(0, 10), source: 'Element Games (elementgames.co.uk) faction pages', factions: {} };
const prev = existsSync('data/prices/element-games.json') ? JSON.parse(readFileSync('data/prices/element-games.json', 'utf8')) : null;
for (const [fac, slugs] of Object.entries(FACTIONS)) {
  const items = new Map();
  for (const slug of slugs) {
    if (known.size && !known.has(slug) && slugs.length > 1 && slug !== slugs[0]) continue;
    for (let page = 1; page <= 10; page++) {
      await sleep(3000);
      const url = BASE + 'games-workshop/warhammer-40k/' + slug + (page > 1 ? '?page=' + page : '');
      const html = await get(url); if (!html) break;
      const got = parse(html); let added = 0;
      for (const it of got) if (!items.has(it.url)) { items.set(it.url, it); added++; }
      const more = new RegExp('[?&]page=' + (page + 1) + '\\b').test(html);
      if (page === 1) console.log(fac, slug, got.length, 'products', more ? '(more pages)' : '');
      if (!more || !added) break;
    }
  }
  const list = [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length && prev && prev.factions[fac]) { console.log('keeping previous', fac); result.factions[fac] = prev.factions[fac]; }
  else result.factions[fac] = list;
}
const total = Object.values(result.factions).reduce((a, l) => a + l.length, 0);
console.log('total products', total);
if (total < 200) { console.log('Too few products; not saving.'); process.exit(1); }
mkdirSync('data/prices', { recursive: true });
const body = JSON.stringify(result, null, 1) + '\n';
if (prev && JSON.stringify({ ...prev, updated: '' }) === JSON.stringify({ ...result, updated: '' })) console.log('No price changes.');
else writeFileSync('data/prices/element-games.json', body);
