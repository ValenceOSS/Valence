const SYMBOLS: Readonly<Record<string, string>> = {
  '⌘': 'mod+',
  '⌃': 'mod+',
  '⌥': 'alt+',
  '⇧': 'shift+',
  '⌫': 'backspace',
  '⌦': 'delete',
  '↵': 'enter',
  '⎋': 'escape',
};

/** A shortcut label such as ⌘⇧S written the way a key press is, such as mod+shift+s. */
const shortcutKey = (label: string) =>
  [...label].map((c) => SYMBOLS[c] ?? c.toLowerCase()).join('');

export { shortcutKey };
