import { AlbumCard } from '@ValenceLabs/core/components/AlbumCard/AlbumCard';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const ALBUMS = [
  { title: 'Lisbon', cover: '/photos/photo-134.webp', detail: '48 items · May 2025' },
  { title: 'Cornwall weekend', cover: '/photos/photo-130.webp', detail: '112 items · Aug 2025' },
  { title: 'Tuscany', cover: '/photos/photo-116.webp', detail: '236 items · Jun – Jul 2025' },
  { title: 'Lake District', cover: '/photos/photo-128.webp', detail: '64 items · Oct 2024' },
  { title: 'Glastonbury', cover: '/photos/photo-117.webp', detail: '93 items · Jun 2024' },
  { title: 'Havana cars', cover: '/photos/photo-133.webp', detail: '31 items · Mar 2024' },
] as const;

const AlbumCardPage = () => (
  <Section
    title="AlbumCard"
    note="An album: its cover above its name and a line about what's in it. The whole card opens the album, and its cover leans in a touch when a pointer rests on it."
  >
    <Demo title="Albums" wide>
      <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-x-4 gap-y-5">
        {ALBUMS.map((album) => (
          <AlbumCard key={album.title} {...album} onOpen={() => undefined} />
        ))}
      </div>
    </Demo>
  </Section>
);
AlbumCardPage.displayName = 'AlbumCardPage';

export { AlbumCardPage };
