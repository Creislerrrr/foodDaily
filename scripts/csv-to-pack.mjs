#!/usr/bin/env node
// Turns a spreadsheet (CSV, comma or semicolon separated) into a food pack.
//   node scripts/csv-to-pack.mjs my-foods.csv --out tr-brands.json --name "Turkey · brands" --region TR
//
// Required columns: name, kcal, protein, carbs, fat   (all values per 100 g or 100 ml)
// Optional columns: brand, barcode, unit (g|ml), aliases (separated by |), servings ("1 cup=240|1 glass=250"),
//                   and any nutrient key from data/nutrients.json (sugar, fiber, satFat, salt, vitC, iron, …).
// Decimal commas (3,5) are accepted. Existing foods in --out are kept; same id = replaced.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { FOODS_DIR, NUTRIENT_KEYS, slug, tidyPer100, validatePack, writePack } from './lib.mjs';

const [input, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.reduce((p, a, i, all) => (a.startsWith('--') && p.push([a.slice(2), all[i + 1]]), p), []));
if (!input || !opt.out || !opt.region) {
  console.error('usage: csv-to-pack.mjs <file.csv> --out <pack.json> --region <DE|US|…> [--name "Pack name"]');
  process.exit(1);
}

function parseCsv(text) {
  const firstLine = text.split(/\r?\n/, 1)[0];
  const sep = (firstLine.match(/;/g) ?? []).length > (firstLine.match(/,/g) ?? []).length ? ';' : ',';
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const [header, ...lines] = parseCsv(readFileSync(input, 'utf8'));
const cols = header.map((h) => h.trim());
const num = (v) => (v === undefined || v.trim() === '' ? undefined : Number(v.replace(',', '.')));
const prefix = opt.region.toLowerCase();

const foods = lines.map((cells, i) => {
  const row = Object.fromEntries(cols.map((c, j) => [c, (cells[j] ?? '').trim()]));
  const per100 = {};
  for (const key of cols) if (NUTRIENT_KEYS.has(key) && num(row[key]) !== undefined) per100[key] = num(row[key]);
  const food = {
    id: row.id || (row.barcode ? `${prefix}-${row.barcode}` : `${prefix}-${slug(`${row.brand ?? ''} ${row.name}`)}`),
    name: row.name,
    ...(row.brand ? { brand: row.brand } : {}),
    ...(row.barcode ? { barcode: row.barcode } : {}),
    ...(row.aliases ? { aliases: row.aliases.split('|').map((a) => a.trim()).filter(Boolean) } : {}),
    unit: row.unit === 'ml' ? 'ml' : 'g',
    per100: tidyPer100(per100),
  };
  if (row.servings) {
    food.servings = row.servings.split('|').map((s) => {
      const [label, amount] = s.split('=');
      return { label: label.trim(), amount: num(amount) };
    });
  }
  if (!food.name) console.warn(`row ${i + 2}: no name`);
  return food;
});

const out = join(FOODS_DIR, opt.out);
const pack = existsSync(out)
  ? JSON.parse(readFileSync(out, 'utf8'))
  : { id: opt.out.replace(/\.json$/, ''), name: opt.name ?? opt.out, region: opt.region, source: opt.source ?? basename(input), foods: [] };
const byId = new Map(pack.foods.map((f) => [f.id, f]));
for (const f of foods) byId.set(f.id, f);
pack.foods = [...byId.values()];

const problems = validatePack(pack, opt.out);
writePack(out, pack);
console.log(`${opt.out}: ${pack.foods.length} foods (${foods.length} from ${input})`);
if (problems.length) {
  console.error(problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
