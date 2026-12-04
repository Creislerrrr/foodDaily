// Barcode lookup on Open Food Facts (free, crowd-sourced, ODbL) when a product is not in the bundled packs.
import type { Food, Nutrients } from './types';

const FIELDS = 'code,product_name,brands,nutriments,serving_quantity,serving_size,product_quantity,product_quantity_unit,quantity';

const MAP: [keyof Nutrients, string, number][] = [
  ['protein', 'proteins_100g', 1], ['carbs', 'carbohydrates_100g', 1], ['sugar', 'sugars_100g', 1],
  ['fiber', 'fiber_100g', 1], ['fat', 'fat_100g', 1], ['satFat', 'saturated-fat_100g', 1], ['salt', 'salt_100g', 1],
  ['sodium', 'sodium_100g', 1000], ['cholesterol', 'cholesterol_100g', 1000],
  ['vitA', 'vitamin-a_100g', 1e6], ['vitC', 'vitamin-c_100g', 1000], ['vitD', 'vitamin-d_100g', 1e6],
  ['vitE', 'vitamin-e_100g', 1000], ['vitK', 'vitamin-k_100g', 1e6], ['vitB1', 'vitamin-b1_100g', 1000],
  ['vitB2', 'vitamin-b2_100g', 1000], ['vitB3', 'vitamin-pp_100g', 1000], ['vitB6', 'vitamin-b6_100g', 1000],
  ['folate', 'vitamin-b9_100g', 1e6], ['vitB12', 'vitamin-b12_100g', 1e6], ['potassium', 'potassium_100g', 1000],
  ['calcium', 'calcium_100g', 1000], ['iron', 'iron_100g', 1000], ['magnesium', 'magnesium_100g', 1000],
  ['zinc', 'zinc_100g', 1000], ['phosphorus', 'phosphorus_100g', 1000],
];

export type LookupResult = { status: 'found'; food: Food } | { status: 'missing' } | { status: 'offline' };

export async function lookupBarcode(code: string): Promise<LookupResult> {
  let data: any;
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
    if (res.status === 404) return { status: 'missing' };
    if (!res.ok) return { status: 'offline' };
    data = await res.json();
  } catch {
    return { status: 'offline' };
  }
  const p = data?.product;
  const n = p?.nutriments;
  if (data?.status !== 1 || !p?.product_name || !n) return { status: 'missing' };
  const kcal = n['energy-kcal_100g'] ?? (n['energy-kj_100g'] !== undefined ? n['energy-kj_100g'] / 4.184 : undefined);
  if (kcal === undefined || n.proteins_100g === undefined || n.carbohydrates_100g === undefined || n.fat_100g === undefined) {
    return { status: 'missing' };
  }
  const per100: Nutrients = { kcal: Math.round(kcal) };
  for (const [key, field, factor] of MAP) if (typeof n[field] === 'number') per100[key] = Math.round(n[field] * factor * 1000) / 1000;
  if (per100.salt !== undefined && per100.sodium === undefined) per100.sodium = per100.salt * 400;

  const servings = [];
  if (p.serving_quantity > 0 && p.serving_quantity <= 600) servings.push({ label: '1 serving', amount: Number(p.serving_quantity) });
  if (p.product_quantity > 0 && p.product_quantity <= 500) servings.push({ label: '1 package', amount: Number(p.product_quantity) });
  const brand = String(p.brands ?? '').split(',')[0]?.trim() || undefined;
  return {
    status: 'found',
    food: {
      id: `off-${code}`,
      name: String(p.product_name).trim(),
      brand,
      barcode: code,
      unit: /ml|l$/i.test(String(p.product_quantity_unit ?? p.quantity ?? '')) ? 'ml' : 'g',
      per100,
      servings,
      origin: 'online',
    },
  };
}
