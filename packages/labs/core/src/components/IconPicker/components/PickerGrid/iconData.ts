import type { EmojiDataResolver } from 'frimousse';
import { loadIcons } from '@ValenceLabs/core/components/IconPicker/loadIcons';

const NO_TONES = { light: '', 'medium-light': '', medium: '', 'medium-dark': '', dark: '' };

/** Hands frimousse every Keyline icon in place of emoji, each by its name in words, so the icons are searched, grouped and walked exactly as the emoji are. */
const iconData: EmojiDataResolver = async (locale) => {
  const groups = await loadIcons();
  return {
    locale,
    categories: groups.map((g, index) => ({ index, label: g.name })),
    emojis: groups.flatMap((g, category) =>
      g.icons.map(([name]) => ({
        emoji: name,
        category,
        label: name.charAt(0).toUpperCase() + name.slice(1),
        version: 0,
        tags: name.split(' '),
      })),
    ),
    skinTones: NO_TONES,
  };
};

export { iconData };
