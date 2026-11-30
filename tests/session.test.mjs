import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accuracy, IDLE_MS, Session, wordsPerMinute } from '../src/session.ts';
import { collections, focusLetters, lengths, passage } from '../src/words.ts';

test('a miss holds the target, and a correction preserves attempt history', () => {
  const run = new Session('ab');
  assert.equal(run.type('x', 0), 'miss');
  assert.equal(run.cursor, 0);
  assert.equal(run.type('a', 100), 'correct');
  assert.ok(run.corrected.has(0));
  assert.equal(run.type('b', 200), 'correct');
  assert.deepEqual(run.keyCounts.a, { attempts: 2, misses: 1 });
  assert.equal(accuracy(run.attempts, run.misses), 67);
  assert.equal(run.type('c', 300), 'ignored');
  assert.equal(run.elapsed(30_000), 200);
});

test('backspace first clears an error and then rewinds one character', () => {
  const run = new Session('abc');
  run.type('a', 0);
  run.type('x', 150);
  run.backspace(200);
  assert.equal(run.cursor, 1);
  run.backspace(300);
  assert.equal(run.cursor, 0);
  assert.equal(run.attempts, 2);
  assert.equal(run.misses, 1);
});

test('idle time is capped and the first returning key is accepted', () => {
  const run = new Session('abc');
  run.type('a', 100);
  assert.equal(run.elapsed(40_000), IDLE_MS);
  assert.ok(run.resting(40_000));
  run.type('b', 40_000);
  assert.equal(run.cursor, 2);
  assert.ok(!run.resting(40_000));
  run.type('c', 40_120);
  assert.equal(run.elapsed(90_000), IDLE_MS + 120);
});

test('explicit pauses and repeated blur events freeze the clock immediately', () => {
  const run = new Session('abc');
  run.type('a', 200);
  run.pause(500);
  run.pause(600);
  run.type('b', 5_000);
  run.type('c', 5_500);
  assert.equal(run.elapsed(6_000), 800);
});

test('zero denominators and five-character WPM are defined', () => {
  assert.equal(wordsPerMinute(50, 10_000), 60);
  assert.equal(wordsPerMinute(1, 0), 0);
  assert.equal(accuracy(0, 0), null);
});

test('every collection supports every length with unique, typeable words', () => {
  for (const [name, { words }] of Object.entries(collections)) {
    const entries = words.split(' ');
    assert.equal(new Set(entries).size, entries.length, name);
    for (const length of lengths) {
      const text = passage(name, length, ['a', 'e']);
      assert.match(text, /^[a-z]+( [a-z]+)*$/);
      assert.equal(new Set(text.split(' ')).size, length);
    }
  }
});

test('adaptive practice favors recurring misses and ignores separators', () => {
  const weak = focusLetters([
    {
      a: { attempts: 4, misses: 2 },
      b: { attempts: 1, misses: 1 },
      ' ': { attempts: 12, misses: 12 },
    },
    { c: { attempts: 30, misses: 2 }, a: { attempts: 2, misses: 1 } },
  ]);
  assert.deepEqual(weak, ['a', 'c']);
  assert.ok(
    passage('everyday', 15, ['z'], () => 0.5)
      .split(' ')
      .includes('zip'),
  );
});
