import { Download, Heart, Share } from '@keyline-icons/react';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { PhotoTile } from '@ValenceLabs/core/components/PhotoTile/PhotoTile';
import { PhotoViewer } from '@ValenceLabs/core/components/PhotoViewer/PhotoViewer';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { PhotoDetails } from '@ValenceLabsSite/pages/photos/PhotoDetails';
import { libraryOf } from '@ValenceLabsSite/pages/photos/libraryOf';

const { photos: PHOTOS } = libraryOf(40);
const BY_ID = new Map(PHOTOS.map((photo) => [photo.id, photo]));

const Viewer = ({ actions }: { actions: boolean }) => {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-1">
        {PHOTOS.slice(0, 16).map((photo, n) => (
          <div
            key={photo.id}
            className="aspect-square overflow-hidden rounded-[calc(8px*var(--round))]"
          >
            <PhotoTile photo={photo} onOpen={() => setOpen(n)} />
          </div>
        ))}
      </div>
      <PhotoViewer
        photos={PHOTOS}
        index={open}
        onIndexChange={setOpen}
        onClose={() => setOpen(null)}
        details={(photo) => {
          const full = BY_ID.get(photo.id);
          return full === undefined ? null : <PhotoDetails photo={full} />;
        }}
        actions={
          actions
            ? () => (
                <>
                  <Button variant="glass" icon={Share} label="Share" />
                  <Button variant="glass" icon={Heart} label="Favourite" />
                  <Button variant="glass" icon={Download} label="Download" />
                </>
              )
            : undefined
        }
      />
    </>
  );
};
Viewer.displayName = 'Viewer';

const PhotoViewerPage = () => (
  <Section
    title="PhotoViewer"
    note="A photo filling the screen, with the rest of the set a swipe, an arrow key or a thumbnail away. Pinch, ctrl and the wheel, a double press or the zoom button look closer, up to four times, and a drag looks around without letting the photo leave its edges. The neighbours load ahead, so moving on is instant, and the details open beside the photo, or beneath it on a phone. Press i for the details, 0 to zoom back out."
  >
    <Demo title="Open a photo" wide>
      <Viewer actions />
    </Demo>
  </Section>
);
PhotoViewerPage.displayName = 'PhotoViewerPage';

export { PhotoViewerPage };
