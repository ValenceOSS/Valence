import { useState } from 'react';
import { X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListGroup } from '@ValenceLabs/core/components/ListGroup/ListGroup';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { useSuggestionBlocks } from '@ValenceClient/music/useSuggestionBlocks';
import { say } from '@ValenceI18n/say';

/**
 * The artists and genres this profile never wants suggested, each with a way to let it be suggested
 * again, and a field to add a genre. Artists are added from a suggested song's menu.
 */
const NeverSuggested = () => {
  const { artists, genres, unblockArtist, blockGenre, unblockGenre } = useSuggestionBlocks();
  const [genre, setGenre] = useState('');
  const isEmpty = artists.length === 0 && genres.length === 0;

  const row = (name: string, onAllow: () => void) => (
    <ListRow key={name} title={name}>
      <Button
        variant="ghost"
        size="sm"
        icon={XIcon}
        label={say('screens.neverSuggested.suggestNameAgain', { name })}
        onClick={onAllow}
      />
    </ListRow>
  );

  return (
    <section aria-label={say('screens.neverSuggested.neverSuggested')}>
      <ListGroup
        title={say('screens.neverSuggested.neverSuggested')}
        {...(isEmpty ? { description: say('screens.neverSuggested.nothingBlocked') } : {})}
      >
        {isEmpty ? null : (
          <List inset>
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
          </List>
        )}

        <Field label={say('screens.neverSuggested.neverSuggestAGenre')} hideLabel>
          <Input
            size="sm"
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
        </Field>
      </ListGroup>
    </section>
  );
};

NeverSuggested.displayName = 'NeverSuggested';

export { NeverSuggested };
