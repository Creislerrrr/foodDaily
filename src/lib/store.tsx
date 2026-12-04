import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { dateKey } from './date';
import { packFood, packFoodByBarcode } from './foods';
import { computeGoals } from './nutrition';
import { clearAll, loadJSON, saveJSON } from './storage';
import type { Entry, Food, Goals, MealId, Profile } from './types';

const DEFAULT_PROFILE: Profile = {
  name: '',
  sex: 'female',
  age: 30,
  heightCm: 170,
  weightKg: 70,
  activity: 1.375,
  goal: 'maintain',
  region: 'DE',
  autoGoals: true,
};

type Data = {
  entries: Entry[];
  profile: Profile;
  manualGoals: Goals;
  favorites: Food[]; // snapshots, so favorites from scans / own foods keep working
  myFoods: Food[]; // own foods and products found online by barcode
  onboarded: boolean;
};

const EMPTY: Data = {
  entries: [],
  profile: DEFAULT_PROFILE,
  manualGoals: computeGoals(DEFAULT_PROFILE),
  favorites: [],
  myFoods: [],
  onboarded: false,
};

const KEYS = Object.keys(EMPTY) as (keyof Data)[];

export type NewEntry = Omit<Entry, 'id' | 'createdAt'>;

type Store = Data & {
  ready: boolean;
  goals: Goals;
  date: string;
  setDate: (d: string) => void;
  addEntry: (e: NewEntry) => Entry;
  updateEntry: (id: string, patch: Partial<NewEntry>) => void;
  removeEntry: (id: string) => Entry | undefined;
  restoreEntry: (e: Entry) => void;
  copyEntries: (list: Entry[], toDate: string, toMeal?: MealId) => void;
  toggleFavorite: (food: Food) => void;
  isFavorite: (id: string) => boolean;
  saveMyFood: (food: Food) => void;
  removeMyFood: (id: string) => void;
  findFood: (id: string) => Food | undefined;
  findByBarcode: (code: string) => Food | undefined;
  setProfile: (patch: Partial<Profile>) => void;
  setManualGoals: (g: Goals) => void;
  finishOnboarding: () => void;
  resetAll: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(EMPTY);
  const [ready, setReady] = useState(false);
  const [date, setDate] = useState(dateKey());
  const dirty = useRef(new Set<keyof Data>());

  useEffect(() => {
    (async () => {
      const loaded = { ...EMPTY };
      for (const key of KEYS) (loaded as any)[key] = await loadJSON(key, EMPTY[key]);
      loaded.profile = { ...DEFAULT_PROFILE, ...loaded.profile };
      setData(loaded);
      setReady(true);
    })();
  }, []);

  // Persist only the parts that changed, shortly after the change.
  useEffect(() => {
    if (!ready || !dirty.current.size) return;
    const t = setTimeout(() => {
      const keys = [...dirty.current];
      dirty.current.clear();
      keys.forEach((k) => saveJSON(k, data[k]));
    }, 150);
    return () => clearTimeout(t);
  }, [data, ready]);

  const update = useCallback(<K extends keyof Data>(key: K, fn: (v: Data[K]) => Data[K]) => {
    dirty.current.add(key);
    setData((d) => ({ ...d, [key]: fn(d[key]) }));
  }, []);

  const addEntry = useCallback(
    (e: NewEntry) => {
      const entry: Entry = { ...e, id: newId(), createdAt: Date.now() };
      update('entries', (list) => [...list, entry]);
      return entry;
    },
    [update],
  );

  const updateEntry = useCallback(
    (id: string, patch: Partial<NewEntry>) => update('entries', (list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e))),
    [update],
  );

  const removeEntry = useCallback(
    (id: string) => {
      const found = data.entries.find((e) => e.id === id);
      update('entries', (list) => list.filter((e) => e.id !== id));
      return found;
    },
    [data.entries, update],
  );

  const restoreEntry = useCallback((e: Entry) => update('entries', (list) => [...list, e]), [update]);

  const copyEntries = useCallback(
    (list: Entry[], toDate: string, toMeal?: MealId) => {
      const now = Date.now();
      const copies = list.map((e, i) => ({ ...e, id: newId() + i, date: toDate, meal: toMeal ?? e.meal, createdAt: now + i }));
      update('entries', (all) => [...all, ...copies]);
    },
    [update],
  );

  const toggleFavorite = useCallback(
    (food: Food) =>
      update('favorites', (list) => (list.some((f) => f.id === food.id) ? list.filter((f) => f.id !== food.id) : [food, ...list])),
    [update],
  );

  const saveMyFood = useCallback(
    (food: Food) => update('myFoods', (list) => [food, ...list.filter((f) => f.id !== food.id)]),
    [update],
  );

  const removeMyFood = useCallback((id: string) => update('myFoods', (list) => list.filter((f) => f.id !== id)), [update]);

  const findFood = useCallback(
    (id: string) =>
      data.myFoods.find((f) => f.id === id) ??
      packFood(id) ??
      data.favorites.find((f) => f.id === id) ??
      [...data.entries].reverse().find((e) => e.food.id === id)?.food,
    [data.myFoods, data.favorites, data.entries],
  );

  const findByBarcode = useCallback(
    (code: string) => data.myFoods.find((f) => f.barcode === code) ?? packFoodByBarcode(code),
    [data.myFoods],
  );

  const value = useMemo<Store>(
    () => ({
      ...data,
      ready,
      goals: data.profile.autoGoals ? computeGoals(data.profile) : data.manualGoals,
      date,
      setDate,
      addEntry,
      updateEntry,
      removeEntry,
      restoreEntry,
      copyEntries,
      toggleFavorite,
      isFavorite: (id) => data.favorites.some((f) => f.id === id),
      saveMyFood,
      removeMyFood,
      findFood,
      findByBarcode,
      setProfile: (patch) => update('profile', (p) => ({ ...p, ...patch })),
      setManualGoals: (g) => update('manualGoals', () => g),
      finishOnboarding: () => update('onboarded', () => true),
      resetAll: async () => {
        await clearAll();
        setData(EMPTY);
      },
    }),
    [data, ready, date, addEntry, updateEntry, removeEntry, restoreEntry, copyEntries, toggleFavorite, saveMyFood, removeMyFood, findFood, findByBarcode, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** Foods the user logged recently, newest first, each with the portion used last time. */
export function recentFoods(entries: Entry[], limit = 30): { food: Food; amount: number; serving?: Entry['serving']; times: number }[] {
  const seen = new Map<string, { food: Food; amount: number; serving?: Entry['serving']; times: number }>();
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.food.origin === 'quick') continue;
    const hit = seen.get(e.food.id);
    if (hit) hit.times++;
    else seen.set(e.food.id, { food: e.food, amount: e.amount, serving: e.serving, times: 1 });
  }
  return [...seen.values()].slice(0, limit);
}

/** The portion this user usually eats of a food (last logged), or the food's default. */
export function lastPortion(entries: Entry[], foodId: string): { amount: number; serving?: Entry['serving'] } | undefined {
  for (let i = entries.length - 1; i >= 0; i--) if (entries[i].food.id === foodId) return { amount: entries[i].amount, serving: entries[i].serving };
  return undefined;
}
