import { useMemo } from 'react';
import type { KbdProps } from './Kbd.types';
import { isApple } from './isApple';
import { keysOf } from './keysOf';
import './kbd.css';

const NAMES: Readonly<Record<string, string>> = {
  '⌘': 'Command',
  '⌃': 'Control',
  '⌥': 'Option',
  '⇧': 'Shift',
  '↵': 'Enter',
  '⏎': 'Enter',
  '⌫': 'Backspace',
  '⌦': 'Delete',
  '⎋': 'Escape',
  '⇥': 'Tab',
  '↑': 'Up arrow',
  '↓': 'Down arrow',
  '←': 'Left arrow',
  '→': 'Right arrow',
  Ctrl: 'Control',
  Esc: 'Escape',
};

/** A keyboard shortcut drawn as keys, read aloud by name, with mod showing ⌘ on Apple devices and Ctrl elsewhere. */
const Kbd = ({
  keys,
  look = 'cap',
  variant = 'secondary',
  tone = 'page',
  size = 'md',
  names = NAMES,
  className,
}: KbdProps) => {
  const apple = useMemo(() => isApple(), []);
  const shown = keysOf(keys).map((k) => (k === 'mod' ? (apple ? '⌘' : 'Ctrl') : k));
  return (
    <kbd
      className={['v-kbd', className].filter(Boolean).join(' ')}
      data-look={look}
      data-variant={variant}
      data-tone={tone}
      data-size={size}
    >
      <span className="v-kbd-keys" aria-hidden="true">
        {shown.map((k, i) => (
          <kbd
            key={`${k}-${i}`}
            className="v-kbd-key"
            data-wide={[...k].length > 1 || undefined}
            data-symbol={/^[^\p{L}\p{N}]$/u.test(k) || undefined}
          >
            {k}
          </kbd>
        ))}
      </span>
      <span className="sr-only">{shown.map((k) => names[k] ?? k).join(' ')}</span>
    </kbd>
  );
};
Kbd.displayName = 'Kbd';

export { Kbd };
