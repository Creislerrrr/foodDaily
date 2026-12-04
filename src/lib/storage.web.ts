// Web preview: browser localStorage (can be unavailable in private windows, so every call is guarded).
const PREFIX = 'foodDaily:';

export async function loadJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveJSON(key: string, value: unknown): Promise<void> {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage unavailable: data lives for this session only */
  }
}

export async function clearAll(): Promise<void> {
  try {
    Object.keys(window.localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}
