import type { Entry, Food, GoalKind, Goals, MealId, NutrientKey, Nutrients, Profile } from './types';

export const MEALS: { id: MealId; label: string; icon: string }[] = [
  { id: 'breakfast', label: 'Breakfast', icon: 'sunny-outline' },
  { id: 'lunch', label: 'Lunch', icon: 'restaurant-outline' },
  { id: 'dinner', label: 'Dinner', icon: 'moon-outline' },
  { id: 'snacks', label: 'Snacks', icon: 'cafe-outline' },
];

export function mealLabel(id: MealId): string {
  return MEALS.find((m) => m.id === id)?.label ?? id;
}

/** Picks the meal that fits the current time, so the user rarely has to choose. */
export function mealForNow(date = new Date()): MealId {
  const h = date.getHours();
  if (h < 11) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h >= 17 && h < 22) return 'dinner';
  return 'snacks';
}

export function scale(per100: Nutrients, amount: number): Nutrients {
  const out: Nutrients = {};
  for (const [key, value] of Object.entries(per100) as [NutrientKey, number][]) out[key] = (value * amount) / 100;
  return out;
}

export function sum(list: Nutrients[]): Nutrients {
  const out: Nutrients = {};
  for (const n of list) {
    for (const [key, value] of Object.entries(n) as [NutrientKey, number][]) out[key] = (out[key] ?? 0) + value;
  }
  return out;
}

export function entryNutrients(e: Entry): Nutrients {
  return scale(e.food.per100, e.amount);
}

export function totals(entries: Entry[]): Nutrients {
  return sum(entries.map(entryNutrients));
}

/** Default portion: the first serving the pack offers, otherwise 100 g/ml. */
export function defaultPortion(food: Food): { amount: number; serving?: { label: string; count: number } } {
  const s = food.servings?.[0];
  return s ? { amount: s.amount, serving: { label: s.label, count: 1 } } : { amount: 100 };
}

export function formatAmount(amount: number, unit: string): string {
  return `${Math.round(amount * 10) / 10} ${unit}`;
}

export function portionLabel(e: Pick<Entry, 'amount' | 'serving' | 'food'>): string {
  if (!e.serving) return formatAmount(e.amount, e.food.unit);
  const count = e.serving.count === 1 ? '' : `${fmtCount(e.serving.count)} × `;
  return `${count}${e.serving.label} · ${formatAmount(e.amount, e.food.unit)}`;
}

export function fmtCount(n: number): string {
  if (n === 0.5) return '½';
  if (n === 1.5) return '1½';
  if (n === 0.25) return '¼';
  return String(Math.round(n * 100) / 100);
}

export function fmt(value: number | undefined, digits = 0): string {
  if (value === undefined || Number.isNaN(value)) return '–';
  if (digits === 0 || Math.abs(value) >= 100) return String(Math.round(value));
  const f = 10 ** digits;
  return String(Math.round(value * f) / f);
}

/** Smart rounding for nutrient values: big numbers whole, small numbers with decimals. */
export function fmtNutrient(value: number | undefined): string {
  if (value === undefined) return '–';
  if (value >= 10) return String(Math.round(value));
  if (value >= 1) return String(Math.round(value * 10) / 10);
  return String(Math.round(value * 100) / 100);
}

export const ACTIVITY_LEVELS = [
  { value: 1.2, label: 'Sitting', hint: 'Desk job, little exercise' },
  { value: 1.375, label: 'Light', hint: 'Walks, sport 1–3× a week' },
  { value: 1.55, label: 'Active', hint: 'Sport 3–5× a week' },
  { value: 1.725, label: 'Very active', hint: 'Hard training or physical job' },
];

export const GOAL_KINDS: { value: GoalKind; label: string }[] = [
  { value: 'lose', label: 'Lose' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'gain', label: 'Gain' },
];

/** Mifflin–St Jeor BMR × activity, adjusted for the goal; macros from body weight. */
export function computeGoals(p: Profile): Goals {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const tdee = bmr * p.activity;
  const adjust = p.goal === 'lose' ? -500 : p.goal === 'gain' ? 300 : 0;
  const kcal = Math.max(p.sex === 'male' ? 1500 : 1200, Math.round((tdee + adjust) / 10) * 10);
  const proteinPerKg = p.goal === 'lose' ? 2 : p.goal === 'gain' ? 1.8 : 1.6;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round((kcal * 0.3) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const fiber = Math.round((kcal / 1000) * 14);
  return { kcal, protein, carbs, fat, fiber };
}

export function bmi(p: Profile): number {
  return p.weightKg / (p.heightCm / 100) ** 2;
}
