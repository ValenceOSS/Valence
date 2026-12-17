import { isApple } from '../Kbd/isApple';
import { shortcutKey } from './shortcutKey';

const NAMES: Readonly<Record<string, string>> = { mod: '', alt: 'Alt', shift: 'Shift', backspace: 'Backspace', delete: 'Delete', enter: 'Enter', escape: 'Escape' };

/** Turns a shortcut label such as "⌘⇧S" into the aria-keyshortcuts form, such as "Meta+Shift+S". */
const ariaShortcut = (label: string): string =>
  shortcutKey(label)
    .split('+')
    .map((part) => (part === 'mod' ? (isApple() ? 'Meta' : 'Control') : (NAMES[part] ?? part.toUpperCase())))
    .join('+');

export { ariaShortcut };
