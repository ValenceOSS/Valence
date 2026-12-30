import { AlbumCard } from '@ValenceLabs/core/components/AlbumCard/AlbumCard';
import { MonogramArt } from '@ValenceLabs/core/components/MonogramArt/MonogramArt';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const ALBUMS = [
  {
    title: 'Lisbon',
    covers: ['/photos/photo-134.webp', '/photos/photo-106.webp', '/photos/photo-129.webp'],
    detail: '48 items · May 2025',
  },
  {
    title: 'Cornwall weekend',
    covers: ['/photos/photo-130.webp', '/photos/photo-135.webp', '/photos/photo-126.webp'],
    detail: '112 items · Aug 2025',
  },
  {
    title: 'Tuscany',
    covers: ['/photos/photo-116.webp', '/photos/photo-110.webp', '/photos/photo-141.webp'],
    detail: '236 items · Jun – Jul 2025',
  },
  {
    title: 'Lake District',
    covers: ['/photos/photo-128.webp', '/photos/photo-121.webp', '/photos/photo-113.webp'],
    detail: '64 items · Oct 2024',
  },
  {
    title: 'Glastonbury',
    covers: ['/photos/photo-117.webp', '/photos/photo-104.webp', '/photos/photo-109.webp'],
    detail: '93 items · Jun 2024',
  },
  {
    title: 'Havana cars',
    covers: ['/photos/photo-133.webp', '/photos/photo-111.webp', '/photos/photo-142.webp'],
    detail: '31 items · Mar 2024',
  },
] as const;

const AlbumCardPage = () => (
  <Section
    title="AlbumCard"
    note="An album as a little stack of three of its photos, which fans out when a pointer rests on it, above its name and a line about what's in it. The whole card opens the album."
  >
    <Demo title="Albums" wide>
      <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-x-4 gap-y-5">
        {ALBUMS.map((album) => (
          <AlbumCard key={album.title} {...album} onOpen={() => undefined} />
        ))}
      </div>
    </Demo>
    <Demo title="Without a cover" wide>
      <div className="flex gap-4">
        {['Late night drives', 'Sunday morning', 'Gym'].map((title) => (
          <span
            key={title}
            className="relative block aspect-square w-36 overflow-hidden rounded-[calc(14px*var(--round))] bg-raised"
          >
            <MonogramArt title={title} />
          </span>
        ))}
      </div>
    </Demo>
  </Section>
);
AlbumCardPage.displayName = 'AlbumCardPage';

export { AlbumCardPage };
