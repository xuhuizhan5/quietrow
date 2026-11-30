import './style.css';
import { Session, accuracy, wordsPerMinute } from './session.ts';
import {
  collections,
  focusLetters,
  lengths,
  passage,
  type Collection,
  type Length,
} from './words.ts';
import {
  HISTORY_LIMIT,
  loadHistory,
  loadPreferences,
  savePreferences,
  saveResult,
  type Result,
} from './storage.ts';
import { Keyboard, codeFor, fingerFor } from './keyboard.ts';
import { PassageView, clock, drawHands, element, renderHistory } from './views.ts';

let storage: Storage | null = null;
try {
  storage = window.localStorage;
} catch {
  /* In-memory practice remains available. */
}
const prefs = loadPreferences(storage);
const inMemory = new Map<string, Result>();
const input = element<HTMLTextAreaElement>('capture');
const settings = element<HTMLDialogElement>('settings');
const collectionSelect = element<HTMLSelectElement>('collection');
const lengthSelect = element<HTMLSelectElement>('length');
const promptView = new PassageView();
const keyboard = new Keyboard(element('keyboard'));
const pads = () => document.querySelectorAll<SVGCircleElement>('.pad');
const formatKey = (char: string) => (char === ' ' ? 'Space' : char.toUpperCase());

let session: Session;
let inPractice = true;
let composing = false;
let samples: { time: number; speed: number }[] = [];
let timer: number | undefined;
let lastState = '';

function history(): Result[] {
  const combined = new Map(loadHistory(storage).map((r) => [r.id, r]));
  for (const [id, result] of inMemory) combined.set(id, result);
  return [...combined.values()].sort((a, b) => b.finishedAt - a.finishedAt).slice(0, HISTORY_LIMIT);
}

function memoryNotice(): void {
  element('save-notice').hidden = false;
}

function focusPassage(): void {
  if (inPractice && !session.finished && !settings.open) input.focus({ preventScroll: true });
}

function stopTimer(): void {
  window.clearInterval(timer);
  timer = undefined;
}

function pause(): void {
  session.pause(performance.now());
  stopTimer();
  renderStats();
}

function hint(state: string, text: string): void {
  const status = element('typing-hint');
  if (status.textContent !== text) status.textContent = text;
  status.dataset.state = state;
  if (state === 'miss' && lastState !== state) element('announce').textContent = text;
  lastState = state;
}

function renderStats(): void {
  const now = performance.now();
  const activeMs = session.elapsed(now);
  const speed = activeMs >= 1000 || session.finished ? wordsPerMinute(session.cursor, activeMs) : 0;
  element('wpm').textContent = String(speed);
  const pct = accuracy(session.attempts, session.misses);
  element('accuracy').textContent = pct === null ? '—' : pct + '%';
  element('errors').textContent = String(session.misses);
  element('active-time').textContent = clock(activeMs);
  if (session.finished) {
    stopTimer();
    return;
  }
  if (session.mistyped)
    hint('miss', 'Try ' + formatKey(session.text.charAt(session.cursor)) + ' again');
  else if (session.resting(now)) hint('rest', 'Paused · type to resume');
  else if (session.attempts) hint('active', 'Practicing');
  else
    hint(
      'ready',
      matchMedia('(pointer: coarse)').matches ? 'Tap the passage to type' : 'Ready to type',
    );
  if (session.resting(now)) stopTimer();
}

function plotSpeed(): void {
  const elapsed = session.elapsed(performance.now());
  const previous = samples.at(-1);
  if (elapsed < 1000 || (previous && elapsed - previous.time < 1000 && !session.finished)) return;
  samples.push({ time: elapsed, speed: wordsPerMinute(session.cursor, elapsed) });
  if (samples.length > 30) samples.shift();
  const max = Math.max(10, ...samples.map((sample) => sample.speed));
  const first = samples[0]!.time;
  const span = Math.max(1000, elapsed - first);
  const points = samples.map(
    (s) =>
      (((s.time - first) * 250) / span).toFixed(1) + ',' + (38 - (s.speed * 32) / max).toFixed(1),
  );
  document.getElementById('speed-line')!.setAttribute('points', points.join(' '));
  document.getElementById('speed-plot')!.toggleAttribute('hidden', samples.length < 2);
}

function renderTarget(): void {
  promptView.update(session.cursor, session.mistyped, session.corrected);
  const char = session.text.charAt(session.cursor);
  keyboard.guide(char);
  if (!char) return;
  const name = fingerFor(char);
  for (const tip of pads()) tip.classList.toggle('lit', tip.dataset.finger === name);
  element('guide-key').textContent = formatKey(char);
  element('finger-name').textContent = name;
}

function complete(): void {
  const result: Result = {
    id: crypto.randomUUID(),
    finishedAt: Date.now(),
    collection: prefs.collection,
    words: prefs.length,
    characters: session.text.length,
    attempts: session.attempts,
    misses: session.misses,
    activeMs: session.elapsed(performance.now()),
    keys: session.keyCounts,
  };
  if (!saveResult(storage, result)) {
    inMemory.set(result.id, result);
    if (inMemory.size > HISTORY_LIMIT) inMemory.delete(inMemory.keys().next().value!);
    memoryNotice();
  }
  const score =
    wordsPerMinute(result.characters, result.activeMs) +
    ' WPM · ' +
    accuracy(result.attempts, result.misses) +
    '% accuracy';
  element('announce').textContent = 'Passage complete. ' + score;
  showReview(true);
  element('next').focus({ preventScroll: true });
}

function type(char: string, code = codeFor(char)): void {
  if (!inPractice || settings.open || session.finished) return;
  const outcome = session.type(char, performance.now());
  if (outcome === 'ignored') return;
  keyboard.flash(code, outcome === 'miss');
  renderTarget();
  plotSpeed();
  renderStats();
  if (session.finished) complete();
  else if (timer === undefined) timer = window.setInterval(renderStats, 200);
}

function erase(): void {
  session.backspace(performance.now());
  keyboard.flash('Backspace');
  renderTarget();
  renderStats();
  if (session.attempts && !session.finished && timer === undefined)
    timer = window.setInterval(renderStats, 200);
}

// The review reuses the typed glyphs and score, including every corrected position.
function showReview(finished: boolean): void {
  element('practice-view').toggleAttribute('data-review', finished);
  element('practice-title').textContent = finished ? 'Passage complete.' : 'Typing studio';
  element('passage-title').textContent = finished ? 'Your passage' : 'Practice passage';
  input.hidden = finished;
  element('guidance').hidden = finished;
  element('practice-status').hidden = finished;
  element('next').hidden = !finished;
  element('new-passage').querySelector('span')!.textContent = finished
    ? 'Retry passage'
    : 'New passage';
  if (finished) {
    const recovered = session.corrected.size;
    element('word-progress').textContent =
      recovered === 0
        ? ''
        : recovered + (recovered === 1 ? ' corrected character' : ' corrected characters');
    element('viewport').scrollTop = 0;
  }
}

function begin(text?: string): void {
  stopTimer();
  const focus = prefs.adaptive
    ? focusLetters(
        history()
          .slice(0, 10)
          .map((r) => r.keys),
      )
    : [];
  session = new Session(text ?? passage(prefs.collection, prefs.length, focus));
  samples = [];
  document.getElementById('speed-line')!.setAttribute('points', '');
  input.value = '';
  document.getElementById('speed-plot')!.setAttribute('hidden', '');
  showReview(false);
  element('announce').textContent = '';
  promptView.load(session.text);
  renderTarget();
  renderStats();
}

function route(): void {
  inPractice = location.hash !== '#progress';
  element('practice-view').hidden = !inPractice;
  element('progress-view').hidden = inPractice;
  element(inPractice ? 'nav-progress' : 'nav-practice').removeAttribute('aria-current');
  element(inPractice ? 'nav-practice' : 'nav-progress').setAttribute('aria-current', 'page');
  document.title = inPractice
    ? 'Quietrow · Free touch typing practice'
    : 'Practice history · Quietrow';
  if (inPractice) {
    if (matchMedia('(pointer: fine)').matches) focusPassage();
    promptView.reveal();
  } else {
    pause();
    renderHistory(history());
  }
}

for (const [key, value] of Object.entries(collections))
  collectionSelect.add(new Option(value.name, key));
for (const n of lengths) lengthSelect.add(new Option(n + ' words', String(n)));
collectionSelect.value = prefs.collection;
lengthSelect.value = String(prefs.length);
function storePrefs(): void {
  if (!savePreferences(storage, prefs)) memoryNotice();
}
for (const select of [collectionSelect, lengthSelect])
  select.addEventListener('change', () => {
    prefs.collection = collectionSelect.value as Collection;
    prefs.length = Number(lengthSelect.value) as Length;
    storePrefs();
    begin();
    focusPassage();
  });

function applyGuides(): void {
  element('keyboard-section').hidden = !prefs.keyboard;
  element('finger-section').hidden = !prefs.fingers;
}
applyGuides();
for (const key of ['adaptive', 'keyboard', 'fingers'] as const) {
  const toggle = element<HTMLInputElement>('pref-' + key);
  toggle.checked = prefs[key];
  toggle.addEventListener('change', () => {
    prefs[key] = toggle.checked;
    applyGuides();
    storePrefs();
  });
}
element('settings-open').addEventListener('click', () => {
  pause();
  settings.showModal();
});
element('settings-close').addEventListener('click', () => settings.close());
settings.addEventListener('click', (event) => {
  const bounds = settings.getBoundingClientRect();
  if (
    event.target === settings &&
    (event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom)
  )
    settings.close();
});
element('new-passage').addEventListener('click', () => {
  begin(session.finished ? session.text : undefined);
  focusPassage();
});
element('next').addEventListener('click', () => {
  begin();
  focusPassage();
});

// Physical keys expose a scan code. Software keyboards can send text edits without a keydown.
input.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing || event.keyCode === 229)
    return;
  if (event.key === 'Backspace') {
    event.preventDefault();
    erase();
  } else if (event.key.length === 1) {
    event.preventDefault();
    type(event.key, event.code || codeFor(event.key));
  } else if (event.code !== 'Tab') keyboard.flash(event.code);
});
input.addEventListener('beforeinput', (event) => {
  const edit = event as InputEvent;
  if (edit.isComposing || composing) return;
  if (!edit.cancelable) return; // The input fallback consumes it after the native edit.
  edit.preventDefault();
  if (edit.inputType === 'deleteContentBackward') erase();
  else if (edit.inputType === 'insertText' && edit.data?.length === 1) type(edit.data);
});
input.addEventListener('input', (event) => {
  const edit = event as InputEvent;
  if (composing || edit.isComposing) return;
  if (edit.inputType === 'insertText' && edit.data?.length === 1) type(edit.data);
  else if (edit.inputType === 'deleteContentBackward') erase();
  input.value = '';
});
input.addEventListener('compositionstart', () => {
  composing = true;
});
input.addEventListener('compositionend', (event) => {
  composing = false;
  input.value = '';
  if (event.data.length === 1) type(event.data);
});
for (const name of ['paste', 'drop'])
  input.addEventListener(name, (event) => event.preventDefault());
input.addEventListener('blur', () => {
  if (!session.finished) pause();
});
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('hashchange', route);
window.addEventListener('resize', () => promptView.reveal());
window.addEventListener('storage', () => {
  if (!inPractice) renderHistory(history());
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') element('type-zone').classList.add('tab-focus');
  // A click on blank page space should not make the next printable keystroke disappear.
  if (
    event.target === document.body &&
    inPractice &&
    !settings.open &&
    !session.finished &&
    event.key.length === 1 &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !event.isComposing
  ) {
    event.preventDefault();
    focusPassage();
    type(event.key, event.code);
  }
});
document.addEventListener('pointerdown', () => element('type-zone').classList.remove('tab-focus'));
drawHands();
begin();
route();
