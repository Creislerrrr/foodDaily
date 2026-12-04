import nutrientData from '../../data/nutrients.json';

export type NutrientKey =
  | 'kcal' | 'protein' | 'carbs' | 'sugar' | 'fiber' | 'fat' | 'satFat' | 'salt' | 'cholesterol'
  | 'vitA' | 'vitC' | 'vitD' | 'vitE' | 'vitK' | 'vitB1' | 'vitB2' | 'vitB3' | 'vitB6' | 'folate' | 'vitB12'
  | 'sodium' | 'potassium' | 'calcium' | 'iron' | 'magnesium' | 'zinc' | 'phosphorus';

export type Nutrients = Partial<Record<NutrientKey, number>>;

export type NutrientInfo = {
  key: NutrientKey;
  label: string;
  unit: string;
  group: 'energy' | 'macro' | 'vitamin' | 'mineral';
  dv: number;
  kind?: 'limit';
  parent?: NutrientKey;
};

export const NUTRIENTS = nutrientData.nutrients as NutrientInfo[];
export const NUTRIENT = Object.fromEntries(NUTRIENTS.map((n) => [n.key, n])) as Record<NutrientKey, NutrientInfo>;

export type Serving = { label: string; amount: number };

export type Food = {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  aliases?: string[];
  unit: 'g' | 'ml';
  /** Values per 100 g (or 100 ml). */
  per100: Nutrients;
  servings?: Serving[];
  /** Region of the pack it came from, e.g. DE, US, ALL. */
  region?: string;
  origin?: 'pack' | 'custom' | 'online' | 'quick';
};

export type FoodPack = {
  id: string;
  name: string;
  region: string;
  source?: string;
  foods: Food[];
};

export type MealId = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type Entry = {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealId;
  /** Copy of the food at the time it was logged, so history never changes when packs are updated. */
  food: Food;
  /** Grams or ml eaten. */
  amount: number;
  serving?: { label: string; count: number };
  createdAt: number;
};

export type Sex = 'female' | 'male';
export type GoalKind = 'lose' | 'maintain' | 'gain';

export type Profile = {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: number; // TDEE multiplier
  goal: GoalKind;
  region: string; // preferred food region, e.g. DE
  autoGoals: boolean;
};

export type Goals = { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
