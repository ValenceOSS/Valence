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

const shortcutKey = (label: string) =>
  [...label].map((c) => SYMBOLS[c] ?? c.toLowerCase()).join('');

export { shortcutKey };
