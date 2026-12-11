import { useState } from 'react';
import { X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SettingRow } from '@ValenceUI/SettingRow';
import { TextField } from '@ValenceUI/TextField';
import { useSuggestionBlocks } from '@ValenceClient/music/useSuggestionBlocks';
import { say } from '@ValenceI18n/say';

/**
 * The artists and genres this profile never wants suggested, each with a way to let it be suggested
 * again, and a field to add a genre. Artists are added from a suggested song's menu.
 */
const NeverSuggested = () => {
  const { artists, genres, unblockArtist, blockGenre, unblockGenre } = useSuggestionBlocks();
  const [genre, setGenre] = useState('');

  const row = (name: string, onAllow: () => void) => (
    <li key={name} className="flex items-center justify-between gap-3 py-1.5">
      <span className="min-w-0 truncate text-sm text-text">{name}</span>
      <Button
        isIconOnly
        variant="ghost"
        size="sm"
        label={say('screens.neverSuggested.suggestNameAgain', { name })}
        onClick={onAllow}
      >
        <Icon of={XIcon} size={14} />
      </Button>
    </li>
  );

  return (
    <section
      aria-label={say('screens.neverSuggested.neverSuggested')}
      className="flex flex-col gap-3"
    >
      <SettingRow
        title={say('screens.neverSuggested.neverSuggested')}
        {...(artists.length === 0 && genres.length === 0
          ? { description: say('screens.neverSuggested.nothingBlocked') }
          : {})}
        className="py-0"
      />

      {artists.length === 0 && genres.length === 0 ? null : (
        <ul className="flex flex-col divide-y divide-border">
          {artists.map((name) =>
            row(name, () => {
              void unblockArtist(name);
            }),
          )}
          {genres.map((name) =>
            row(name, () => {
              void unblockGenre(name);
            }),
          )}
        </ul>
      )}

      <TextField
        size="sm"
        label={say('screens.neverSuggested.neverSuggestAGenre')}
        placeholder={say('screens.neverSuggested.genreExample')}
        value={genre}
        onValueChange={setGenre}
        onKeyDown={(event) => {
          const named = genre.trim();

          if (event.key === 'Enter' && named !== '' && !genres.includes(named)) {
            event.preventDefault();
            void blockGenre(named);
            setGenre('');
          }
        }}
      />
    </section>
  );
};

NeverSuggested.displayName = 'NeverSuggested';

export { NeverSuggested };
