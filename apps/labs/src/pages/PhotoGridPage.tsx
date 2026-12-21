import { Bin, FolderPlus, Share } from '@keyline-icons/react';
import { useMemo, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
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
    <div className="w-full">
      <PhotoGrid
        groups={LIBRARY.groups}
        selected={selected}
        onSelectedChange={setSelected}
        onOpen={(photo) => setOpen(order.indexOf(photo.id))}
        label="Library"
        actions={
          <>
            <Button variant="ghost" size="sm" icon={Share}>
              Share
            </Button>
            <Button variant="ghost" size="sm" icon={FolderPlus}>
              Add to album
            </Button>
            <Button variant="ghost" size="sm" icon={Bin}>
              Move to bin
            </Button>
          </>
        }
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
        <div key={photo.id} className="size-40">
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
      note="A whole photo library as a stream of moments: one card for each outing, saying where and when, with its lead photo large among the rest. A moment shows its first three rows and counts the rest on its last tile, which opens it out. Only the moments in view are drawn, so a library of any size scrolls as easily as a few days. The rail of months at the side jumps through time. Tick a photo from the checkbox on its corner, a whole moment from its Select button, a run with shift, or several by dragging across from one tick; once anything is ticked, a bar floats up with what can be done to them, a press ticks rather than opens, and Escape clears the lot."
    >
      <Demo title="A library" wide>
        <Library />
      </Demo>
    </Section>
    <Section
      title="PhotoTile"
      note="One photo in a moment. It fades in over a blurred stand-in drawn from a few bytes, so a moment never shows grey holes. Its marks sit together on one glass pill: a heart for a favourite, live photos and bursts, and how long a video runs. A ticked photo sinks back into an accent ring on the bounce. On a touch screen, a long press ticks it."
    >
      <Demo title="Kinds of photo" wide>
        <Tiles />
      </Demo>
    </Section>
  </>
);
PhotoGridPage.displayName = 'PhotoGridPage';

export { PhotoGridPage };
