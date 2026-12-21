import { Bin, FolderPlus, Share } from '@keyline-icons/react';
import { useMemo, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { SelectionBar } from '@ValenceLabs/core/components/DataTable/components/SelectionBar/SelectionBar';
import { PhotoGrid } from '@ValenceLabs/core/components/PhotoGrid/PhotoGrid';
import { PhotoTile } from '@ValenceLabs/core/components/PhotoTile/PhotoTile';
import { PhotoViewer } from '@ValenceLabs/core/components/PhotoViewer/PhotoViewer';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { PhotoDetails } from '@ValenceLabsSite/pages/photos/PhotoDetails';
import { libraryOf } from '@ValenceLabsSite/pages/photos/libraryOf';

const LIBRARY = libraryOf(520);
const BY_ID = new Map(LIBRARY.photos.map((photo) => [photo.id, photo]));
const TILES = [
  LIBRARY.photos[0]!,
  LIBRARY.photos.find((p) => p.kind === 'video')!,
  LIBRARY.photos.find((p) => p.kind === 'live')!,
  LIBRARY.photos.find((p) => p.kind === 'burst')!,
  LIBRARY.photos.find((p) => p.favourite === true)!,
];

const Library = () => {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<number | null>(null);
  const order = useMemo(() => LIBRARY.photos.map((p) => p.id), []);
  return (
    <div className="grid w-full gap-2">
      <div className="flex min-h-10 items-center">
        {selected.size === 0 ? (
          <span className="ps-1.5 text-[13px] text-muted">
            {LIBRARY.photos.length.toLocaleString()} photos and videos
          </span>
        ) : (
          <SelectionBar
            count={selected.size}
            total={LIBRARY.photos.length}
            onSelectAll={() => setSelected(new Set(order))}
            onClear={() => setSelected(new Set())}
          >
            <Button variant="ghost" size="sm" icon={Share}>
              Share
            </Button>
            <Button variant="ghost" size="sm" icon={FolderPlus}>
              Add to album
            </Button>
            <Button variant="ghost" size="sm" icon={Bin}>
              Move to bin
            </Button>
          </SelectionBar>
        )}
      </div>
      <PhotoGrid
        groups={LIBRARY.groups}
        selected={selected}
        onSelectedChange={setSelected}
        onOpen={(photo) => setOpen(order.indexOf(photo.id))}
        label="Library"
      />
      <PhotoViewer
        photos={LIBRARY.photos}
        index={open}
        onIndexChange={setOpen}
        onClose={() => setOpen(null)}
        details={(photo) => {
          const full = BY_ID.get(photo.id);
          return full === undefined ? null : <PhotoDetails photo={full} />;
        }}
      />
    </div>
  );
};
Library.displayName = 'Library';

const Tiles = () => {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set([TILES[4]!.id]));
  return (
    <div className="flex flex-wrap gap-2">
      {TILES.map((photo) => (
        <div key={photo.id} className="size-40 overflow-hidden rounded-[calc(12px*var(--round))]">
          <PhotoTile
            photo={photo}
            selected={ticked.has(photo.id)}
            onToggle={() =>
              setTicked((now) => {
                const next = new Set(now);
                if (next.has(photo.id)) next.delete(photo.id);
                else next.add(photo.id);
                return next;
              })
            }
          />
        </div>
      ))}
    </div>
  );
};
Tiles.displayName = 'Tiles';

const PhotoGridPage = () => (
  <>
    <Section
      title="PhotoGrid"
      note="A whole photo library as one timeline. Each day gets its own heading, and its photos are laid in rows that fill the width while keeping every photo's shape, so nothing is cropped to a square. Only the rows in view are drawn, so hundreds of thousands of photos scroll as easily as fifty. The rail of years at the side jumps through time: point at it to see the month, press or drag to go there. Tick a photo from its corner, a whole day from its heading, a run with shift, or drag across several from one tick; once anything is ticked, a press ticks rather than opens. Escape clears the lot."
    >
      <Demo title="A library" wide>
        <Library />
      </Demo>
    </Section>
    <Section
      title="PhotoTile"
      note="One photo in the grid. It fades in over a blurred stand-in drawn from a few bytes, so the grid never shows grey holes. Videos say how long they run, live photos and bursts are marked, favourites carry a heart, and a ticked photo draws back from its edges. On a touch screen, a long press ticks it."
    >
      <Demo title="Kinds of photo" wide>
        <Tiles />
      </Demo>
    </Section>
  </>
);
PhotoGridPage.displayName = 'PhotoGridPage';

export { PhotoGridPage };
