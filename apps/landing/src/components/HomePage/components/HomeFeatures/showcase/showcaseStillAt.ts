import { SHOWCASE_FILMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_FILMS';
import { showcaseGuideOf } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseGuideOf';

/**
 * A still of what the landing's first channel is showing at a moment, from the film's own backdrop.
 *
 * @param now - The moment, in milliseconds.
 * @returns The still's address, or null when nothing on it has one.
 */
const showcaseStillAt = (now: number): string | null => {
  const guide = showcaseGuideOf(now, now + 1);
  const first = guide.channels[0]?.id;
  const onNow = guide.programmes.find(
    (programme) =>
      programme.channelId === first &&
      Date.parse(programme.startsAt) <= now &&
      now < Date.parse(programme.endsAt),
  );
  const backdrop = SHOWCASE_FILMS.find((film) => film.title === onNow?.title)?.artwork?.backdrop;

  return backdrop === undefined ? null : `${backdrop}-w1280.webp`;
};

export { showcaseStillAt };
