import { useState } from 'react';
import { Calendar } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { ReleaseTimeline } from '@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline';
import type { TimelineRow } from '@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline.types';

const DAY_MS = 24 * 60 * 60 * 1000;

const AVAILABLE = { label: 'Available', tone: 'success' } as const;

const DOWNLOADING = { label: 'Downloading', tone: 'working' } as const;

const WANTED = { label: 'Wanted', tone: 'info' } as const;

const NOT_OUT = { label: 'Not out yet', tone: 'quiet' } as const;

const poster = (name: string) => `/art/${name}-poster-w640.webp`;

const SHOWS = [
  { title: 'Severance', season: 2, first: 4, from: -15, every: 7, count: 7, state: DOWNLOADING },
  { title: 'Slow Horses', season: 5, first: 3, from: -12, every: 7, count: 4, state: AVAILABLE },
  { title: 'The Bear', season: 4, first: 7, from: -6, every: 1, count: 4, state: NOT_OUT },
  { title: 'Shōgun', season: 2, first: 1, from: 3, every: 7, count: 10, state: NOT_OUT },
  { title: 'Andor', season: 2, first: 7, from: -2, every: 7, count: 6, state: WANTED },
  { title: 'Silo', season: 3, first: 1, from: 10, every: 7, count: 8, state: NOT_OUT },
  { title: 'The Last of Us', season: 3, first: 1, from: 24, every: 7, count: 7, state: NOT_OUT },
  {
    title: 'Only Murders in the Building',
    season: 5,
    first: 8,
    from: -20,
    every: 7,
    count: 3,
    state: AVAILABLE,
  },
] as const;

const FILMS = [
  { title: 'Arrival', detail: 'Film · Director’s cut', at: -4, art: 'arrival', state: AVAILABLE },
  {
    title: 'Interstellar',
    detail: 'Film · IMAX edition',
    at: 0,
    art: 'interstellar',
    state: DOWNLOADING,
  },
  {
    title: 'Blade Runner 2049',
    detail: 'Film · Asked for by Sam',
    at: 2,
    art: 'blade-runner-2049',
    state: WANTED,
  },
  {
    title: 'Dune: Part Three',
    detail: 'Film · Asked for by you',
    at: 9,
    art: 'dune-part-two',
    state: WANTED,
  },
  { title: 'Parasite', detail: 'Film · Black and white', at: 16, art: 'parasite', state: NOT_OUT },
  {
    title: 'The Dark Knight',
    detail: 'Film · Asked for by Alex',
    at: 31,
    art: 'the-dark-knight',
    state: WANTED,
  },
] as const;

/**
 * A day some days on from today, as YYYY-MM-DD.
 *
 * @param today - Today, in milliseconds.
 * @param days - How many days on, or back where negative.
 * @returns The day.
 */
const dayFrom = (today: number, days: number): string =>
  new Date(today + days * DAY_MS).toISOString().slice(0, 10);

/**
 * An episode's number the way a show is written, such as S02E04.
 *
 * @param season - The season.
 * @param episode - The episode.
 * @returns The number.
 */
const episodeOf = (season: number, episode: number): string =>
  `S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`;

/**
 * The lab's shows and films, laid out around today.
 *
 * @param now - Today, in milliseconds.
 * @returns The rows, soonest first.
 */
const rowsAround = (now: number): TimelineRow[] =>
  [
    ...SHOWS.map((show) => {
      const releases = Array.from({ length: show.count }, (_, index) => ({
        id: `${show.title}-${index.toString()}`,
        date: dayFrom(now, show.from + index * show.every),
        label: episodeOf(show.season, show.first + index),
      }));

      return {
        id: show.title,
        title: show.title,
        detail: `${releases[0]?.label ?? ''} – ${releases[releases.length - 1]?.label ?? ''}`,
        state: show.state,
        releases,
      };
    }),
    ...FILMS.map((film) => ({
      id: film.title,
      title: film.title,
      detail: film.detail,
      poster: poster(film.art),
      state: film.state,
      releases: [{ id: film.title, date: dayFrom(now, film.at), label: 'Film' }],
    })),
  ].sort((one, other) =>
    (one.releases[0]?.date ?? '').localeCompare(other.releases[0]?.date ?? ''),
  );

/**
 * The lab's timeline, opened on today with a month before it and two after, and the show last
 * pressed said under it.
 *
 * @param isEmpty - Whether there is nothing to show.
 */
const Timeline = ({ isEmpty = false }: { isEmpty?: boolean }) => {
  const [now] = useState(() => Date.now());
  const [opened, setOpened] = useState<string | null>(null);

  return (
    <div className="flex flex-col">
      <ReleaseTimeline
        label="Releases"
        rows={isEmpty ? [] : rowsAround(now)}
        from={dayFrom(now, -30)}
        until={dayFrom(now, 60)}
        today={dayFrom(now, 0)}
        onOpen={setOpened}
        corner="Shows and films"
        empty={
          <ErrorState
            quiet
            icon={Calendar}
            title="No releases on these dates"
            detail="Episodes of shows in your library, and films and shows you’ve asked for, appear here once they have a release date."
          />
        }
        className="h-[640px]"
      />
      {opened === null ? null : <p className="px-4 py-2 text-xs text-muted">Opened {opened}</p>}
    </div>
  );
};
Timeline.displayName = 'Timeline';

const ReleaseTimelinePage = () => (
  <Section
    title="ReleaseTimeline"
    note="A ReleaseTimeline is a calendar laid out like a programme guide, in days rather than hours: the shows down the side with their poster, what is coming of them and where they stand, held in place as the days scroll; the months and days along the top, held as the shows scroll; and each show's run as a bar from its first release to its last, tinted by where it stands, with a dot on every day something comes out, filled once it is out and hollow while to come. A line runs down every row at today, and runs that are over are dimmed. A bar in the corner turns back to today and shows the days a week or a month at a glance. It fills the height it is given, with no frame of its own, so a page can give it the whole window, and only the rows near the view are drawn. The words come from the caller, in English unless told otherwise."
  >
    <Demo title="Two months of releases" flush>
      <Timeline />
    </Demo>
    <Demo title="Nothing coming out" flush>
      <Timeline isEmpty />
    </Demo>
  </Section>
);
ReleaseTimelinePage.displayName = 'ReleaseTimelinePage';

export { ReleaseTimelinePage };
