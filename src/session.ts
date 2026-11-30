/** A long think counts for up to five seconds. Returning to a hidden tab costs no time. */
export const IDLE_MS = 5_000;

export type KeyCounts = Record<string, { attempts: number; misses: number }>;
export type Stroke = 'correct' | 'miss' | 'ignored';

export function wordsPerMinute(characters: number, activeMs: number): number {
  return activeMs > 0 ? Math.round((characters / 5) * (60_000 / activeMs)) : 0;
}

export function accuracy(attempts: number, misses: number): number | null {
  return attempts ? Math.round(((attempts - misses) / attempts) * 100) : null;
}

/** The caller supplies monotonic timestamps so scoring is independent of the DOM and wall clock. */
export class Session {
  readonly text: string;
  readonly keyCounts: KeyCounts = {};
  readonly corrected = new Set<number>();
  cursor = 0;
  attempts = 0;
  misses = 0;
  mistyped = false;
  private bankedMs = 0;
  private lastStroke: number | null = null;

  constructor(text: string) {
    this.text = text;
  }

  get finished(): boolean {
    return this.cursor === this.text.length;
  }

  elapsed(now: number): number {
    if (this.lastStroke === null) return this.bankedMs;
    return this.bankedMs + Math.min(IDLE_MS, Math.max(0, now - this.lastStroke));
  }

  resting(now: number): boolean {
    return (
      !this.finished &&
      this.attempts > 0 &&
      (this.lastStroke === null || now - this.lastStroke >= IDLE_MS)
    );
  }

  pause(now: number): void {
    this.bankedMs = this.elapsed(now);
    this.lastStroke = null;
  }

  private tick(now: number): void {
    this.bankedMs = this.elapsed(now);
    this.lastStroke = now;
  }

  /** A miss stays on its target. Corrections advance the caret but retain the original miss. */
  type(character: string, now: number): Stroke {
    if (this.finished || character.length !== 1) return 'ignored';
    this.tick(now);
    const target = this.text.charAt(this.cursor);
    const counts = (this.keyCounts[target] ??= { attempts: 0, misses: 0 });
    this.attempts++;
    counts.attempts++;
    if (character !== target) {
      counts.misses++;
      this.misses++;
      this.corrected.add(this.cursor);
      this.mistyped = true;
      return 'miss';
    }
    this.mistyped = false;
    this.cursor++;
    if (this.finished) this.pause(now);
    return 'correct';
  }

  backspace(now: number): void {
    if (this.finished || !this.attempts) return;
    this.tick(now);
    if (!this.mistyped && this.cursor > 0) this.cursor--;
    this.mistyped = false;
  }
}
