import { accuracy, wordsPerMinute } from './session.ts';
import { collections, focusLetters } from './words.ts';
import type { Result } from './storage.ts';

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing view element #' + id);
  return node as T;
}

export function clock(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

/** Words wrap as a unit. Each trailing space still has a visible target and its own score. */
export class PassageView {
  private glyphs: HTMLElement[] = [];
  private readonly container = element('passage');
  private readonly viewport = element('viewport');
  private cursor = 0;
  private completedWords: number[] = [];
  private marks: HTMLElement[] = [];

  load(text: string): void {
    const words = text.split(' ');
    const fragment = document.createDocumentFragment();
    this.glyphs = [];
    this.completedWords = [0];
    this.marks = words.map(() => document.createElement('i'));
    element('word-strip').replaceChildren(...this.marks);
    this.cursor = 0;
    let complete = 0;
    for (const [i, word] of words.entries()) {
      const group = document.createElement('span');
      group.className = 'word';
      for (const char of word + (i < words.length - 1 ? ' ' : '')) {
        const span = document.createElement('span');
        span.className = 'glyph';
        span.textContent = char;
        group.append(span);
        this.glyphs.push(span);
        if (char === ' ' || this.glyphs.length === text.length) complete++;
        this.completedWords.push(complete);
      }
      fragment.append(group, document.createElement('wbr'));
    }
    this.container.replaceChildren(fragment);
    this.viewport.scrollTop = 0;
    element('accessible-passage').textContent = text;
  }

  update(cursor: number, mistyped: boolean, corrected: Set<number>): void {
    // Only the old and new target can change on a single input event.
    for (let i = Math.min(this.cursor, cursor); i <= Math.max(this.cursor, cursor); i++) {
      const span = this.glyphs[i];
      if (!span) continue;
      span.className =
        'glyph' +
        (i < cursor ? ' done' : '') +
        (i === cursor ? ' current' : '') +
        (i === cursor && mistyped ? ' error' : '') +
        (i < cursor && corrected.has(i) ? ' corrected' : '');
    }
    const previousWord = this.completedWords[this.cursor] ?? 0;
    const word = this.completedWords[cursor] ?? 0;
    for (let i = Math.min(previousWord, word); i <= Math.max(previousWord, word); i++) {
      const mark = this.marks[i];
      mark?.classList.toggle('read', i < word);
      mark?.classList.toggle('here', i === word);
    }
    this.cursor = cursor;
    element('word-progress').textContent =
      this.completedWords[cursor] + ' / ' + this.completedWords.at(-1) + ' words';
    this.reveal();
  }

  reveal(): void {
    const word = this.glyphs[this.cursor]?.parentElement;
    if (!word) return;
    const line = word.offsetHeight;
    if (
      word.offsetTop < this.viewport.scrollTop ||
      word.offsetTop + line > this.viewport.scrollTop + this.viewport.clientHeight + 1
    ) {
      this.viewport.scrollTop = Math.max(0, word.offsetTop - line);
    }
  }
}

const svgNS = 'http://www.w3.org/2000/svg';

/** Both hand diagrams share one outline, mirrored around the center of the guide. */
export function drawHands(): void {
  const svg = element('hands');
  for (const side of ['Left', 'Right']) {
    const group = document.createElementNS(svgNS, 'g');
    if (side === 'Right') group.setAttribute('transform', 'translate(220 0) scale(-1 1)');
    const outline = document.createElementNS(svgNS, 'path');
    outline.setAttribute('class', 'hand');
    outline.setAttribute(
      'd',
      'M29 76Q18 67 17 56L13 33Q12 27 17 26Q22 24 24 32L28 44L25 19Q24 12 30 11Q36 10 37 18L40 39L39 12Q39 5 45 5Q51 5 51 12L53 38L55 17Q56 10 62 11Q68 12 66 20L65 47L76 37Q82 32 86 37Q89 41 84 47L70 65Q65 72 62 77Z',
    );
    group.append(outline);
    const tips = [
      ['pinky', 18, 32],
      ['ring', 31, 18],
      ['middle', 45, 12],
      ['index', 61, 18],
      ['thumb', 81, 40],
    ] as const;
    for (const [digit, x, y] of tips) {
      const pad = document.createElementNS(svgNS, 'circle');
      pad.setAttribute('class', 'pad');
      pad.setAttribute('cx', String(x));
      pad.setAttribute('cy', String(y));
      pad.setAttribute('r', '3.8');
      pad.dataset.finger = digit === 'thumb' ? 'Either thumb' : side + ' ' + digit;
      group.append(pad);
    }
    svg.append(group);
  }
}

export function renderHistory(results: Result[]): void {
  const root = element('history-content');
  if (!results.length) {
    root.innerHTML =
      '<div class="empty"><h2>No completed passages yet.</h2><p>Finish a passage to record your speed and accuracy.</p><a class="primary" href="#practice">Start practicing</a></div>';
    return;
  }
  const total = (f: (r: Result) => number) => results.reduce((sum, r) => sum + f(r), 0);
  const best = Math.max(...results.map((r) => wordsPerMinute(r.characters, r.activeMs)));
  const summary = [
    ['Passages', results.length],
    ['Best WPM', best],
    [
      'Accuracy',
      accuracy(
        total((r) => r.attempts),
        total((r) => r.misses),
      ) + '%',
    ],
  ];
  root.innerHTML =
    '<div class="summary-stats"></div><p class="focus-note"></p><section class="history-panel"><h2>Recent practice</h2><table><thead><tr><th>Completed</th><th>Collection</th><th>Words</th><th>WPM</th><th>Accuracy</th><th>Active time</th></tr></thead><tbody></tbody></table></section>';
  const stats = root.querySelector('.summary-stats')!;
  for (const [name, value] of summary) {
    const card = document.createElement('div');
    card.className = 'summary-stat';
    const label = document.createElement('h2');
    label.textContent = String(name);
    const number = document.createElement('strong');
    number.textContent = String(value);
    card.append(label, number);
    stats.append(card);
  }
  const focus = focusLetters(results.slice(0, 10).map((r) => r.keys));
  const note = root.querySelector<HTMLElement>('.focus-note')!;
  note.hidden = !focus.length;
  if (focus.length) note.textContent = 'Letters to practice  ·  ' + focus.join('   ');
  const body = root.querySelector('tbody')!;
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  for (const result of results) {
    const row = body.insertRow();
    for (const value of [
      date.format(result.finishedAt),
      collections[result.collection].name,
      result.words,
      wordsPerMinute(result.characters, result.activeMs),
      accuracy(result.attempts, result.misses) + '%',
      clock(result.activeMs),
    ]) {
      row.insertCell().textContent = String(value);
    }
  }
}
