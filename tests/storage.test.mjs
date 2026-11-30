import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  HISTORY_LIMIT,
  loadHistory,
  loadPreferences,
  savePreferences,
  saveResult,
} from '../src/storage.ts';

class MemoryStorage {
  entries = new Map();
  get length() {
    return this.entries.size;
  }
  key(i) {
    return [...this.entries.keys()][i] ?? null;
  }
  getItem(k) {
    return this.entries.get(k) ?? null;
  }
  setItem(k, v) {
    this.entries.set(k, v);
  }
  removeItem(k) {
    this.entries.delete(k);
  }
}

const result = (i) => ({
  id: String(i),
  finishedAt: i,
  collection: 'kitchen',
  words: 15,
  characters: 72,
  attempts: 75,
  misses: 3,
  activeMs: 10_000,
  keys: { a: { attempts: 4, misses: 1 } },
});

test('history survives independent tab writes, damaged records, and a replayed save', () => {
  const db = new MemoryStorage();
  saveResult(db, result(1));
  saveResult(db, result(2));
  saveResult(db, result(2));
  db.setItem('quietrow.v1.lesson.bad', '{');
  db.setItem('quietrow.v1.lesson.other', JSON.stringify({ ...result(2), keys: null }));
  assert.deepEqual(
    loadHistory(db).map((r) => r.id),
    ['2', '1'],
  );
});

test('history keeps the newest hundred completions', () => {
  const db = new MemoryStorage();
  for (let i = 0; i <= HISTORY_LIMIT; i++) saveResult(db, result(i));
  assert.equal(db.length, HISTORY_LIMIT);
  assert.equal(loadHistory(db).at(-1).id, '1');
});

test('preferences recover valid fields and reject inherited collection names', () => {
  const db = new MemoryStorage();
  const prefs = { ...loadPreferences(db), keyboard: false, length: 40 };
  savePreferences(db, prefs);
  assert.deepEqual(loadPreferences(db), prefs);
  db.setItem(
    'quietrow.v1.preferences',
    JSON.stringify({ ...prefs, collection: 'constructor', length: -1 }),
  );
  assert.deepEqual(loadPreferences(db), { ...prefs, collection: 'everyday', length: 25 });
});

test('unavailable browser storage does not interrupt a session', () => {
  const blocked = new Proxy(
    {},
    {
      get() {
        throw new Error('Storage unavailable');
      },
    },
  );
  assert.deepEqual(loadHistory(blocked), []);
  assert.equal(saveResult(blocked, result(1)), false);
  assert.deepEqual(loadPreferences(blocked), loadPreferences(null));
});
