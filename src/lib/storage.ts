// Native: a SQLite-backed key-value store that ships with Expo Go.
import Storage from 'expo-sqlite/kv-store';

export async function loadJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await Storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveJSON(key: string, value: unknown): Promise<void> {
  await Storage.setItem(key, JSON.stringify(value));
}

export async function clearAll(): Promise<void> {
  await Storage.clear();
}
