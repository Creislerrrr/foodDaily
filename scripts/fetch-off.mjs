#!/usr/bin/env node
// Builds or extends a food pack from Open Food Facts (https://world.openfoodfacts.org, data under ODbL).
//
// By brand (most scanned products of each brand in a country):
//   node scripts/fetch-off.mjs --out de-brands.json --name "German brands" --region DE --country germany \
//        --brands "Müller,Ehrmann,Dr. Oetker" --per-brand 8
// By barcode (exact products, e.g. from a shopping receipt or a list someone sends):
//   node scripts/fetch-off.mjs --out de-brands.json --region DE --barcodes 4008400402222,40255699
//
// Existing foods in --out are kept; products with the same barcode are replaced. Run `npm run foods:check` after.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOODS_DIR, readPacks, round, slug, tidyPer100, validatePack, writePack } from './lib.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, arg, i, all) => {
    if (arg.startsWith('--')) pairs.push([arg.slice(2), all[i + 1]?.startsWith('--') ? 'true' : all[i + 1]]);
    return pairs;
  }, []),
);
if (!args.out || !args.region || (!args.brands && !args.barcodes)) {
  console.error('usage: fetch-off.mjs --out <file.json> --region <DE|US|…> (--brands "A,B" --country <name> | --barcodes 1,2)');
  process.exit(1);
}

const UA = 'foodDaily/0.1 (github.com/Creislerrrr/foodDaily)';
const FIELDS = 'code,product_name,brands,nutriments,serving_quantity,serving_size,product_quantity,product_quantity_unit,quantity';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Open Food Facts stores vitamins and minerals in grams per 100 g.
const MAP = {
  protein: ['proteins_100g', 1], carbs: ['carbohydrates_100g', 1], sugar: ['sugars_100g', 1], fiber: ['fiber_100g', 1],
  fat: ['fat_100g', 1], satFat: ['saturated-fat_100g', 1], salt: ['salt_100g', 1], sodium: ['sodium_100g', 1000],
  cholesterol: ['cholesterol_100g', 1000],
  vitA: ['vitamin-a_100g', 1e6], vitC: ['vitamin-c_100g', 1000], vitD: ['vitamin-d_100g', 1e6], vitE: ['vitamin-e_100g', 1000],
  vitK: ['vitamin-k_100g', 1e6], vitB1: ['vitamin-b1_100g', 1000], vitB2: ['vitamin-b2_100g', 1000], vitB3: ['vitamin-pp_100g', 1000],
  vitB6: ['vitamin-b6_100g', 1000], folate: ['vitamin-b9_100g', 1e6], vitB12: ['vitamin-b12_100g', 1e6],
  potassium: ['potassium_100g', 1000], calcium: ['calcium_100g', 1000], iron: ['iron_100g', 1000],
  magnesium: ['magnesium_100g', 1000], zinc: ['zinc_100g', 1000], phosphorus: ['phosphorus_100g', 1000],
};

function cleanBrand(raw) {
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(',');
  return list.map((b) => String(b).replace(/^[a-z]{2}:/, '').trim()).filter(Boolean);
}

export function offToFood(p, region, brandHint) {
  const n = p.nutriments ?? {};
  let kcal = n['energy-kcal_100g'];
  if (kcal === undefined && n['energy-kj_100g'] !== undefined) kcal = n['energy-kj_100g'] / 4.184;
  if (kcal === undefined || n.proteins_100g === undefined || n.carbohydrates_100g === undefined || n.fat_100g === undefined) return null;
  const per100 = { kcal };
  for (const [key, [field, factor]] of Object.entries(MAP)) {
    if (typeof n[field] === 'number') per100[key] = n[field] * factor;
  }
  const name = String(p.product_name ?? '').replace(/^[^\p{L}\d]+/u, '').replace(/\s+/g, ' ').trim();
  // Packs are for Latin-script markets; skip names in other scripts and obvious junk.
  if (name.length < 3 || !/^[\p{Script=Latin}\d\s\p{P}\p{S}]+$/u.test(name)) return null;
  const brands = cleanBrand(p.brands);
  const brand = brandHint ?? brands[0];
  const unit = /ml|l$/i.test(String(p.product_quantity_unit ?? p.quantity ?? '')) ? 'ml' : 'g';
  const servings = [];
  if (p.serving_quantity > 0 && p.serving_quantity <= 600) {
    const label = String(p.serving_size ?? '').replace(/\s*\(.*\)\s*$/, '').trim() || '1 serving';
    servings.push({ label: /^\d/.test(label) && !/serving|portion/i.test(label) ? '1 serving' : label, amount: round(Number(p.serving_quantity), 1) });
  }
  if (p.product_quantity > 0 && p.product_quantity <= 500 && p.product_quantity !== p.serving_quantity) {
    servings.push({ label: '1 package', amount: round(Number(p.product_quantity), 1) });
  }
  return {
    id: `${region.toLowerCase()}-${p.code}`,
    name: brand && name.toLowerCase().endsWith(` - ${brand.toLowerCase()}`) ? name.slice(0, -(brand.length + 3)) : name,
    brand,
    barcode: String(p.code),
    unit,
    per100: tidyPer100(per100),
    ...(servings.length ? { servings } : {}),
  };
}

async function getJson(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return res.json();
    await sleep(1500 * (attempt + 1));
  }
  throw new Error(`request failed: ${url}`);
}

async function byBrand(brand, country, perBrand, region) {
  const q = `"${brand}" countries:"en:${country}"`;
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&sort_by=-unique_scans_n&page_size=60&fields=${FIELDS}`;
  const data = await getJson(url);
  const want = slug(brand);
  const seen = new Set();
  const foods = [];
  for (const hit of data.hits ?? []) {
    if (!cleanBrand(hit.brands).some((b) => slug(b) === want || slug(b).startsWith(want))) continue;
    const food = offToFood(hit, region, brand);
    if (!food || validatePack({ id: 'x', name: 'x', region, foods: [food] }).length) continue;
    const key = slug(food.name);
    if (seen.has(key)) continue;
    seen.add(key);
    foods.push(food);
    if (foods.length >= perBrand) break;
  }
  return foods;
}

async function byBarcode(code, region) {
  const data = await getJson(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS}`);
  return data.status === 1 ? offToFood({ ...data.product, code }, region) : null;
}

const out = join(FOODS_DIR, args.out);
const pack = existsSync(out)
  ? JSON.parse(readFileSync(out, 'utf8'))
  : { id: args.out.replace(/\.json$/, ''), name: args.name ?? args.out, region: args.region, source: 'Open Food Facts (ODbL)', foods: [] };

const fresh = [];
if (args.brands) {
  for (const brand of args.brands.split(',').map((b) => b.trim()).filter(Boolean)) {
    const foods = await byBrand(brand, args.country ?? 'world', Number(args['per-brand'] ?? 8), args.region);
    console.log(`${brand}: ${foods.length}`);
    fresh.push(...foods);
    await sleep(700);
  }
}
if (args.barcodes) {
  for (const code of args.barcodes.split(',').map((c) => c.trim()).filter(Boolean)) {
    const food = await byBarcode(code, args.region);
    console.log(`${code}: ${food ? food.name : 'not found / no nutrition data'}`);
    if (food) fresh.push(food);
    await sleep(700);
  }
}

// Do not add a barcode that another pack already has.
const elsewhere = new Set(readPacks().filter((p) => p.file !== args.out).flatMap((p) => p.pack.foods.map((f) => f.barcode)).filter(Boolean));
const byId = new Map(pack.foods.map((f) => [f.id, f]));
for (const food of fresh) if (!elsewhere.has(food.barcode)) byId.set(food.id, food);
pack.foods = [...byId.values()];
writePack(out, pack);
console.log(`${args.out}: ${pack.foods.length} foods`);
