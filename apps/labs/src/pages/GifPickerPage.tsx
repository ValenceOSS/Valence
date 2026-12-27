import { useState } from 'react';
import { GifPicker } from '@ValenceLabs/core/components/GifPicker/GifPicker';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const ART = [
  ['interstellar', 'Interstellar', '/art/interstellar-poster-w640.webp'],
  ['dune', 'Dune', '/art/dune-part-two-poster-w640.webp'],
  ['arrival', 'Arrival', '/art/arrival-poster-w640.webp'],
  ['inception', 'Inception', '/art/inception-poster-w640.webp'],
  ['blade runner', 'Blade Runner', '/art/blade-runner-2049-poster-w640.webp'],
  ['fight club', 'Fight Club', '/art/fight-club-poster-w640.webp'],
] as const;

const CATEGORIES = ART.map(([query, name, preview]) => ({ query, name, preview }));

const GIFS = ART.map(([id, title, moving], at) => ({
  id,
  title,
  moving,
  width: 2,
  height: at % 2 === 0 ? 3 : 2,
}));

const GifPickerPage = () => {
  const [query, setQuery] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const found =
    query === null
      ? null
      : GIFS.filter((gif) => query === '' || gif.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <Section
      title="GifPicker"
      note="Looking for a GIF: categories first, trending leading them, then what was typed in two columns at each GIF's own height, with more read when asked. The words it shows can all be passed in, such as the placeholder a GIF service asks for."
    >
      <Demo title="Choosing a GIF" wide>
        <div className="flex max-w-md flex-col gap-3">
          <GifPicker
            query={query}
            onQueryChange={setQuery}
            categories={CATEGORIES}
            trendingPreview={ART[0][2]}
            gifs={found}
            onPick={(gif) => {
              setPicked(gif.title);
            }}
          />
          <p className="m-0 text-sm text-muted">
            {picked === null ? 'Nothing chosen' : `Chosen: ${picked}`}
          </p>
        </div>
      </Demo>
    </Section>
  );
};
GifPickerPage.displayName = 'GifPickerPage';

export { GifPickerPage };
