import { createHash } from 'node:crypto';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

type FeedEpisode = {
  key: string;
  title: string;
  publishedAt: string | null;
  durationSeconds: number | null;
  audioUrl: string;
  artworkUrl: string | null;
  summary: string | null;
};

type PodcastFeed = {
  title: string;
  author: string | null;
  description: string | null;
  artworkUrl: string | null;
  episodes: FeedEpisode[];
};

const MOST_EPISODES = 300;

const SUMMARY_LENGTH = 600;

const DESCRIPTION_LENGTH = 1_000;

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/**
 * Turns the character references in feed text back into the characters they stand for.
 *
 * @param text - The text as written.
 * @returns The text as meant.
 */
const decoded = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/giu, (whole, name: string) => {
    if (name.startsWith('#x') || name.startsWith('#X')) {
      return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
    }

    if (name.startsWith('#')) {
      return String.fromCodePoint(Number.parseInt(name.slice(1), 10));
    }

    return ENTITIES[name.toLowerCase()] ?? whole;
  });

const BLOCKS = /<\/?(?:p|br|div|li|ul|ol|h[1-6]|blockquote|tr|td|hr)\b[^<>]*>/giu;

const MARKUP = /<!--[\s\S]*?-->|<\/?[a-z][a-z0-9:-]*\b[^<>]*>/giu;

/**
 * Takes the markup out of some text: what breaks a line or starts a paragraph becomes a space, and
 * anything else, such as bold or a link, goes without leaving a gap before the words after it. Only
 * what is written as a tag is taken, so a "<3" or a "1 < 2" in the words stays.
 *
 * @param text - The text.
 * @returns It, without its markup.
 */
const unmarked = (text: string): string => text.replace(BLOCKS, ' ').replace(MARKUP, '');

/**
 * The text of the first element of a name in a piece of a feed, without its markup. A feed often
 * writes an episode's notes as markup escaped inside its own, so the text is unescaped twice and
 * markup taken out each time — otherwise the notes would read "&nbsp;" and "<p>" where they meant
 * a space and a paragraph.
 *
 * @param xml - The piece.
 * @param name - The element, with its namespace where it has one.
 * @returns Its text, or null where there is none.
 */
const textOf = (xml: string, name: string): string | null => {
  const found = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'iu').exec(xml)?.[1];

  if (found === undefined) {
    return null;
  }

  const inner = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/u.exec(found)?.[1] ?? found;
  const plain = decoded(unmarked(decoded(unmarked(inner))))
    .replace(/\s+/gu, ' ')
    .trim();

  return plain === '' ? null : plain;
};

/**
 * The value of an attribute of the first element of a name in a piece of a feed.
 *
 * @param xml - The piece.
 * @param name - The element.
 * @param attribute - The attribute.
 * @returns Its value, or null where there is none.
 */
const attributeOf = (xml: string, name: string, attribute: string): string | null => {
  const element = new RegExp(`<${name}\\s[^>]*>`, 'iu').exec(xml)?.[0];
  const value =
    element === undefined
      ? undefined
      : new RegExp(`\\s${attribute}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'iu').exec(element);

  return value === undefined || value === null ? null : decoded(value[2] ?? value[3] ?? '');
};

/**
 * How long an episode lasts, as a feed writes it: in seconds, or as minutes and seconds, or hours,
 * minutes and seconds.
 *
 * @param written - The duration as written.
 * @returns The seconds, or null where it cannot be read.
 */
const secondsOf = (written: string | null): number | null => {
  if (written === null) {
    return null;
  }

  const parts = written.split(':').map((part) => Number(part.trim()));

  if (parts.some((part) => !Number.isFinite(part))) {
    return null;
  }

  return Math.round(parts.reduce((total, part) => total * 60 + part, 0));
};

/**
 * Reads a podcast's RSS feed: what the show is called, who makes it and its artwork, and its
 * episodes, newest as the feed lists them, each with the address of its sound. An episode without
 * any sound is left out. Each episode is known by a key drawn from its feed and its own id, so it is
 * the same episode however often the feed is read.
 *
 * @param web - The way out to the web.
 * @param feedUrl - The feed's address.
 * @returns The feed, or null where it could not be read.
 */
const readPodcastFeed = async (web: MusicWeb, feedUrl: string): Promise<PodcastFeed | null> => {
  const xml = await web.text(feedUrl);

  if (xml === null || !/<rss[\s>]|<channel[\s>]/iu.test(xml)) {
    return null;
  }

  const firstItem = xml.search(/<item[\s>]/iu);
  const channel = firstItem === -1 ? xml : xml.slice(0, firstItem);
  const showArtwork = attributeOf(channel, 'itunes:image', 'href') ?? textOf(channel, 'url');
  const items: string[] = [];

  for (const [item] of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/giu)) {
    if (items.length >= MOST_EPISODES) {
      break;
    }

    items.push(item);
  }

  return {
    title: textOf(channel, 'title') ?? feedUrl,
    author: textOf(channel, 'itunes:author'),
    description:
      (textOf(channel, 'itunes:summary') ?? textOf(channel, 'description'))?.slice(
        0,
        DESCRIPTION_LENGTH,
      ) ?? null,
    artworkUrl: showArtwork,
    episodes: items.flatMap((item) => {
      const audioUrl = attributeOf(item, 'enclosure', 'url');

      if (audioUrl === null) {
        return [];
      }

      const id = textOf(item, 'guid') ?? audioUrl;
      const published = textOf(item, 'pubDate');
      const at = published === null ? Number.NaN : Date.parse(published);
      const summary = textOf(item, 'itunes:summary') ?? textOf(item, 'description');

      return [
        {
          key: createHash('sha256').update(`${feedUrl}\n${id}`).digest('hex').slice(0, 40),
          title: textOf(item, 'title') ?? id,
          publishedAt: Number.isNaN(at) ? null : new Date(at).toISOString(),
          durationSeconds: secondsOf(textOf(item, 'itunes:duration')),
          audioUrl,
          artworkUrl: attributeOf(item, 'itunes:image', 'href') ?? showArtwork,
          summary: summary === null ? null : summary.slice(0, SUMMARY_LENGTH),
        },
      ];
    }),
  };
};

export type { FeedEpisode, PodcastFeed };

export { readPodcastFeed };
