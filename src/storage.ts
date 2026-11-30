import { collections, lengths, type Collection, type Length } from './words.ts';
import type { KeyCounts } from './session.ts';

export interface Preferences {
  collection: Collection;
  length: Length;
  adaptive: boolean;
  keyboard: boolean;
  fingers: boolean;
}

export interface Result {
  id: string;
  finishedAt: number;
  collection: Collection;
  words: Length;
  characters: number;
  attempts: number;
  misses: number;
  activeMs: number;
  keys: KeyCounts;
}

const PREFIX = 'quietrow.v1.';
const LESSON = PREFIX + 'lesson.';
const preferencesKey = PREFIX + 'preferences';
export const HISTORY_LIMIT = 100;
const defaults: Preferences = {
  collection: 'everyday',
  length: 25,
  adaptive: true,
  keyboard: true,
  fingers: true,
};

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function collection(value: unknown): value is Collection {
  return typeof value === 'string' && Object.hasOwn(collections, value);
}

function length(value: unknown): value is Length {
  return lengths.some((n) => n === value);
}

export function loadPreferences(storage: Storage | null): Preferences {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(preferencesKey) ?? 'null');
    if (object(raw)) {
      return {
        collection: collection(raw.collection) ? raw.collection : defaults.collection,
        length: length(raw.length) ? raw.length : defaults.length,
        adaptive: typeof raw.adaptive === 'boolean' ? raw.adaptive : defaults.adaptive,
        keyboard: typeof raw.keyboard === 'boolean' ? raw.keyboard : defaults.keyboard,
        fingers: typeof raw.fingers === 'boolean' ? raw.fingers : defaults.fingers,
      };
    }
  } catch {
    /* Invalid or unavailable storage can start with a fresh profile. */
  }
  return { ...defaults };
}

export function savePreferences(storage: Storage | null, prefs: Preferences): boolean {
  try {
    if (!storage) return false;
    storage.setItem(preferencesKey, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

function isResult(v: unknown): v is Result {
  return (
    object(v) &&
    typeof v.id === 'string' &&
    count(v.finishedAt) &&
    v.finishedAt <= 8.64e15 &&
    collection(v.collection) &&
    length(v.words) &&
    count(v.characters) &&
    v.characters > 0 &&
    count(v.attempts) &&
    count(v.misses) &&
    v.attempts - v.misses >= v.characters &&
    typeof v.activeMs === 'number' &&
    Number.isFinite(v.activeMs) &&
    v.activeMs >= 0 &&
    object(v.keys) &&
    Object.entries(v.keys).every(
      ([k, n]) =>
        /^[a-z ]$/.test(k) &&
        object(n) &&
        count(n.attempts) &&
        count(n.misses) &&
        n.misses <= n.attempts,
    )
  );
}

export function loadHistory(storage: Storage | null): Result[] {
  const results: Result[] = [];
  if (!storage) return results;
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(LESSON)) continue;
      try {
        const value: unknown = JSON.parse(storage.getItem(key) ?? 'null');
        if (isResult(value) && key === LESSON + value.id) results.push(value);
      } catch {
        /* A damaged entry should not hide other completed sessions. */
      }
    }
  } catch {
    /* Storage access can be revoked during a session. */
  }
  return results.sort((a, b) => b.finishedAt - a.finishedAt || b.id.localeCompare(a.id));
}

/** One record per completion avoids overwriting a lesson saved from another tab. */
export function saveResult(storage: Storage | null, result: Result): boolean {
  if (!storage) return false;
  try {
    storage.setItem(LESSON + result.id, JSON.stringify(result));
    for (const old of loadHistory(storage).slice(HISTORY_LIMIT))
      storage.removeItem(LESSON + old.id);
    return true;
  } catch {
    return false;
  }
}
