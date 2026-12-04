import { AudiobookDiscoverRows } from '@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows';
import { BookSection } from '@ValenceScreens/components/BookSection/BookSection';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { usePlace } from '@ValenceScreens/navigation/usePlace';

/**
 * The audiobooks page of the audio section: what somebody is partway through, then what to listen
 * to next — the next in their series, what is coming, books like those they finished, series like
 * theirs and more from the narrators and authors they like — and then every audiobook on the server.
 */
const AudiobooksView = () => {
  const { go } = usePlace();

  return (
    <BookSection
      keeps="heard"
      lanes={MUSIC_LANES.page}
      discover={
        <div className="-mx-[var(--music-lane)] flex flex-col gap-10 py-4">
          <AudiobookDiscoverRows
            onOpen={(bookId) => {
              go({ book: bookId });
            }}
          />
        </div>
      }
    />
  );
};

AudiobooksView.displayName = 'AudiobooksView';

export { AudiobooksView };
