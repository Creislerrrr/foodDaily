import { PACKS } from '../../data/foods';
import type { Food } from './types';

/** All bundled foods, tagged with the region of their pack. Built once at startup. */
export const PACK_FOODS: Food[] = PACKS.flatMap((pack) =>
  pack.foods.map((f) => ({ ...f, unit: f.unit ?? 'g', region: pack.region, origin: 'pack' as const })),
);

const byId = new Map(PACK_FOODS.map((f) => [f.id, f]));
const byBarcode = new Map(PACK_FOODS.filter((f) => f.barcode).map((f) => [f.barcode!, f]));

export function packFood(id: string): Food | undefined {
  return byId.get(id);
}

export function packFoodByBarcode(code: string): Food | undefined {
  return byBarcode.get(code) ?? byBarcode.get(code.replace(/^0+/, ''));
}

export const REGIONS: string[] = [...new Set(PACKS.map((p) => p.region).filter((r) => r !== 'ALL'))].sort();

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

type Indexed = { food: Food; name: string; brand: string; alias: string; aliases: string[]; words: string[] };
const indexCache = new WeakMap<Food[], Indexed[]>();

function index(foods: Food[]): Indexed[] {
  let idx = indexCache.get(foods);
  if (!idx) {
    idx = foods.map((food) => {
      const name = normalize(food.name);
      const brand = normalize(food.brand ?? '');
      const aliases = (food.aliases ?? []).map(normalize);
      const alias = aliases.join(' ');
      return { food, name, brand, alias, aliases, words: `${name} ${brand} ${alias}`.split(' ').filter(Boolean) };
    });
    indexCache.set(foods, idx);
  }
  return idx;
}

/** True when a and b differ by at most one edit (typo tolerance for words of 4+ letters). */
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function tokenScore(token: string, item: Indexed): number {
  if (item.words.some((w) => w === token)) return 12;
  if (item.words.some((w) => w.startsWith(token))) return 9;
  if (token.length >= 3 && (item.name.includes(token) || item.alias.includes(token))) return 5;
  if (token.length >= 4 && item.words.some((w) => oneEdit(token, w.slice(0, token.length)) || oneEdit(token, w))) return 3;
  return 0;
}

export type SearchOptions = {
  region?: string; // preferred region gets a boost; 'ALL' = no filter
  onlyRegion?: string; // hard filter
  personal?: Set<string>; // ids of recent / favorite foods, boosted
  limit?: number;
};

export function searchFoods(foods: Food[], query: string, opts: SearchOptions = {}): Food[] {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const q = tokens.join(' ');
  const results: { food: Food; score: number }[] = [];
  for (const item of index(foods)) {
    if (opts.onlyRegion && item.food.region !== opts.onlyRegion && item.food.region !== 'ALL' && item.food.origin === 'pack') continue;
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      const s = tokenScore(t, item);
      if (!s) { ok = false; break; }
      score += s;
    }
    if (!ok) continue;
    if (item.name === q || item.aliases.includes(q)) score += 30;
    else if (item.name.startsWith(q) || item.aliases.some((a) => a.startsWith(q))) score += 16;
    if (item.food.region === 'ALL') score += 6; // basic foods first: "apple" should be the apple, not apple juice brand X
    if (opts.region && item.food.region === opts.region) score += 4;
    if (opts.personal?.has(item.food.id)) score += 20;
    if (item.food.origin === 'custom') score += 8;
    score -= Math.min(6, item.name.length / 12);
    results.push({ food: item.food, score });
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, opts.limit ?? 60).map((r) => r.food);
}
