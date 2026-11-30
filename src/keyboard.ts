type Key = [code: string, label: string, width?: number];
const letters = (row: string): Key[] => [...row].map((letter) => ['Key' + letter, letter]);
const rows: Key[][] = [
  [
    ['Backquote', '`'],
    ...[...'1234567890'].map((n): Key => ['Digit' + n, n]),
    ['Minus', '−'],
    ['Equal', '='],
    ['Backspace', 'delete', 2],
  ],
  [
    ['Tab', 'tab', 1.5],
    ...letters('QWERTYUIOP'),
    ['BracketLeft', '['],
    ['BracketRight', ']'],
    ['Backslash', '∖', 1.5],
  ],
  [
    ['CapsLock', 'caps', 1.75],
    ...letters('ASDFGHJKL'),
    ['Semicolon', ';'],
    ['Quote', '’'],
    ['Enter', 'return', 2.25],
  ],
  [
    ['ShiftLeft', 'shift', 2.25],
    ...letters('ZXCVBNM'),
    ['Comma', ','],
    ['Period', '.'],
    ['Slash', '/'],
    ['ShiftRight', 'shift', 2.75],
  ],
  [
    ['ControlLeft', 'ctrl', 1.25],
    ['MetaLeft', 'super', 1.25],
    ['AltLeft', 'alt', 1.25],
    ['Space', 'space', 6.25],
    ['AltRight', 'alt', 1.25],
    ['MetaRight', 'super', 1.25],
    ['ContextMenu', 'menu', 1.25],
    ['ControlRight', 'ctrl', 1.25],
  ],
];

const fingers = [
  ['qaz', 'Left pinky'],
  ['wsx', 'Left ring'],
  ['edc', 'Left middle'],
  ['rfvtgb', 'Left index'],
  ['yhnujm', 'Right index'],
  ['ik', 'Right middle'],
  ['ol', 'Right ring'],
  ['p', 'Right pinky'],
] as const;

export function fingerFor(character: string): string {
  if (character === ' ') return 'Either thumb';
  return fingers.find(([keys]) => keys.includes(character))?.[1] ?? '';
}

export function codeFor(character: string): string {
  if (character === ' ') return 'Space';
  return /^[a-z]$/i.test(character) ? 'Key' + character.toUpperCase() : '';
}

export class Keyboard {
  private readonly keys = new Map<string, HTMLElement>();
  private target: HTMLElement | undefined;
  private readonly pulses = new Map<HTMLElement, number>();

  constructor(element: HTMLElement) {
    for (const row of rows) {
      const strip = document.createElement('div');
      strip.className = 'key-row';
      for (const [code, label, width = 1] of row) {
        const cap = document.createElement('span');
        cap.className = width > 1 ? 'key modifier' : 'key';
        cap.style.flexGrow = String(width);
        cap.textContent = label;
        if (code === 'KeyF' || code === 'KeyJ') cap.classList.add('homing');
        if (code === 'Space') cap.className = 'key spacebar';
        strip.append(cap);
        this.keys.set(code, cap);
      }
      element.append(strip);
    }
  }

  guide(character: string): void {
    this.target?.classList.remove('target');
    this.target = this.keys.get(codeFor(character));
    this.target?.classList.add('target');
  }

  /** Keep fast taps visible for a beat, including on touch keyboards without keyup. */
  flash(code: string, error = false): void {
    const key = this.keys.get(code);
    if (!key) return;
    clearTimeout(this.pulses.get(key));
    key.classList.add('pressed');
    key.classList.toggle('wrong', error);
    this.pulses.set(
      key,
      window.setTimeout(() => {
        key.classList.remove('pressed', 'wrong');
        this.pulses.delete(key);
      }, 165),
    );
  }
}
