import {
  Ban as HideIcon,
  BellPlus as FollowIcon,
  EyeOff as NotInterestedIcon,
} from '@keyline-icons/react';
import { ContextMenu } from '@ValenceUI/ContextMenu';
import { Icon } from '@ValenceUI/Icon';
import { MediaCard } from '@ValenceUI/MediaCard';
import { notify } from '@ValenceUI/notify';
import { fetchAudiobookRequestKey } from '@ValenceClient/books/fetchAudiobookDiscovery';
import { useAudiobookWishes } from '@ValenceScreens/books/useAudiobookWishes';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { DiscoveredAudiobookTileProps } from './DiscoveredAudiobookTile.types';
import { say } from '@ValenceI18n/say';

/**
 * One audiobook found for somebody to listen to next, as a square cover with who wrote it and its
 * place in its series. One already in the library says so and opens there; one still to come out
 * says when; any other opens the page for asking for it. Its menu follows its series or author, or
 * stops it, its author, narrator or genre being suggested.
 *
 * @param book - The audiobook.
 * @param today - Today, as a date, for telling what is still to come out.
 * @param onOpen - Told which book in the library to open.
 */
const DiscoveredAudiobookTile = ({ book, today, onOpen }: DiscoveredAudiobookTileProps) => {
  const { go } = usePlace();
  const { isFollowing, follow, hide } = useAudiobookWishes();
  const isComing = book.releaseDate !== null && book.releaseDate > today;
  const place =
    book.series?.position === null || book.series === null
      ? null
      : say('screens.bookRow.bookPosition', { position: book.series.position });
  const narrator = book.narrators[0] ?? null;
  const genre = book.genres[0] ?? null;

  const ask = (openLibraryId: number | null) => {
    if (openLibraryId === null) {
      notify.say(say('screens.audiobookDiscover.thatCannotBeAskedFor'));

      return;
    }

    go({ asking: `book:${openLibraryId.toString()}` });
  };

  return (
    <ContextMenu
      label={book.title}
      groups={[
        {
          items: [
            ...(book.series === null
              ? []
              : [
                  {
                    id: 'series',
                    label: isFollowing('series', book.series.key)
                      ? say('screens.audiobookDiscover.stopFollowingName', {
                          name: book.series.name,
                        })
                      : say('screens.adminArea.titlePage.seasonList.followName', {
                          name: book.series.name,
                        }),
                    icon: <Icon of={FollowIcon} size={16} />,
                    onChoose: () => {
                      if (book.series !== null) {
                        follow(
                          { kind: 'series', key: book.series.key, name: book.series.name },
                          !isFollowing('series', book.series.key),
                        );
                      }
                    },
                  },
                ]),
            ...(book.author === null
              ? []
              : [
                  {
                    id: 'author',
                    label: isFollowing('author', book.author)
                      ? say('screens.audiobookDiscover.stopFollowingName', { name: book.author })
                      : say('screens.adminArea.titlePage.seasonList.followName', {
                          name: book.author,
                        }),
                    icon: <Icon of={FollowIcon} size={16} />,
                    onChoose: () => {
                      if (book.author !== null) {
                        follow(
                          { kind: 'author', key: book.author, name: book.author },
                          !isFollowing('author', book.author),
                        );
                      }
                    },
                  },
                ]),
          ],
        },
        {
          items: [
            {
              id: 'notInterested',
              label: say('screens.audiobookDiscover.notInterested'),
              icon: <Icon of={NotInterestedIcon} size={16} />,
              onChoose: () => {
                hide({ kind: 'book', key: book.key, name: book.title }, true);
              },
            },
            ...(book.author === null
              ? []
              : [
                  {
                    id: 'hideAuthor',
                    label: say('screens.audiobookDiscover.dontSuggestBooksByName', {
                      name: book.author,
                    }),
                    icon: <Icon of={HideIcon} size={16} />,
                    onChoose: () => {
                      if (book.author !== null) {
                        hide({ kind: 'author', key: book.author, name: book.author }, true);
                      }
                    },
                  },
                ]),
            ...(narrator === null
              ? []
              : [
                  {
                    id: 'hideNarrator',
                    label: say('screens.audiobookDiscover.dontSuggestBooksReadByName', {
                      name: narrator,
                    }),
                    icon: <Icon of={HideIcon} size={16} />,
                    onChoose: () => {
                      hide({ kind: 'narrator', key: narrator, name: narrator }, true);
                    },
                  },
                ]),
            ...(genre === null
              ? []
              : [
                  {
                    id: 'hideGenre',
                    label: say('screens.audiobookDiscover.dontSuggestGenre', { genre }),
                    icon: <Icon of={HideIcon} size={16} />,
                    onChoose: () => {
                      hide({ kind: 'genre', key: genre, name: genre }, true);
                    },
                  },
                ]),
          ],
        },
      ]}
    >
      <MediaCard
        title={book.title}
        subtitle={[book.author, place].filter((part) => part !== null).join(' · ')}
        shape="square"
        fitsWhole
        {...(book.coverUrl === null ? {} : { imageUrl: book.coverUrl })}
        {...(book.bookId !== null
          ? { status: { label: say('common.inYourLibrary'), tone: 'success' } }
          : isComing && book.releaseDate !== null
            ? {
                status: {
                  label: say('common.outOn', {
                    date: new Date(book.releaseDate).toLocaleDateString(undefined, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    }),
                  }),
                  tone: 'quiet',
                },
              }
            : {})}
        onSelect={() => {
          if (book.bookId !== null) {
            onOpen(book.bookId);

            return;
          }

          if (book.openLibraryId !== null) {
            ask(book.openLibraryId);

            return;
          }

          void fetchAudiobookRequestKey(book.title, book.author)
            .catch(() => null)
            .then(ask);
        }}
        className="w-full"
      />
    </ContextMenu>
  );
};

DiscoveredAudiobookTile.displayName = 'DiscoveredAudiobookTile';

export { DiscoveredAudiobookTile };
