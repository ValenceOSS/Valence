import type { VideoChapter } from '@ValenceContracts/schemas/VideoChapter';
import type { CreditFrame } from '@ValenceServer/transcoder/TranscoderClient';

const LONG_SECONDS = 70 * 60;

const EVERY_SECONDS = { long: 10 * 60, short: 6 * 60 };

const REACH = 0.35;

const BLACK_PERCENT = 98;

const FROM_BLACK_WITHIN_SECONDS = 10;

const ENDING_SECONDS = 60;

/**
 * How different two keyframes look, from none to about one.
 *
 * @param one - A keyframe.
 * @param other - The one after it.
 * @returns How much changed between them.
 */
const changeBetween = (one: CreditFrame, other: CreditFrame): number =>
  (Math.abs(one.yLow - other.yLow) +
    Math.abs(one.yHigh - other.yHigh) +
    Math.abs(one.saturation - other.saturation)) /
  (3 * 255);

/**
 * Splits a film or episode that has no chapters into some of about ten minutes, or six for a short
 * one, each starting where the picture changes most near that point: out of a fade to black where
 * there is one, and otherwise at the sharpest change of scene. They have no titles, so every app
 * numbers them.
 *
 * @param frames - How each keyframe looks, in order.
 * @param lastsSeconds - How long it lasts.
 * @returns The chapters, or none where it is too short to need any.
 */
const splitAtScenes = (frames: readonly CreditFrame[], lastsSeconds: number): VideoChapter[] => {
  const every = lastsSeconds >= LONG_SECONDS ? EVERY_SECONDS.long : EVERY_SECONDS.short;
  const parts = Math.round(lastsSeconds / every);
  const starts = [0];

  for (let part = 1; part < parts; part += 1) {
    const near = (part * lastsSeconds) / parts;
    const reach = every * REACH;
    let best: { score: number; seconds: number } | null = null;

    for (const [at, frame] of frames.entries()) {
      const before = frames[at - 1];
      const away = Math.abs(frame.seconds - near);

      if (
        before === undefined ||
        away > reach ||
        frame.seconds > lastsSeconds - ENDING_SECONDS ||
        frame.blackPercent >= BLACK_PERCENT
      ) {
        continue;
      }

      const isFromBlack =
        before.blackPercent >= BLACK_PERCENT &&
        frame.seconds - before.seconds <= FROM_BLACK_WITHIN_SECONDS;
      const score = (isFromBlack ? 1 : 0) + changeBetween(before, frame) - (0.1 * away) / reach;

      if (best === null || score > best.score) {
        best = { score, seconds: frame.seconds };
      }
    }

    if (best !== null) {
      starts.push(best.seconds);
    }
  }

  return starts.length < 2
    ? []
    : starts.map((startSeconds, at) => ({
        title: null,
        startSeconds,
        endSeconds: starts[at + 1] ?? lastsSeconds,
      }));
};

export { splitAtScenes };
