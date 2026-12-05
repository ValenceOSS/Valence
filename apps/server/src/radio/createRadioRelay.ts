import { stripIcyTitles } from '@ValenceServer/radio/stripIcyTitles';

type RadioRelay = {
  open: (streamUrl: string, signal: AbortSignal) => Promise<Response | null>;
  nowPlaying: (streamUrl: string) => string | null;
};

const NOT_SOUND = /mpegurl|scpls|x-mpegurl|text\/html|application\/json/iu;

/**
 * Plays a radio station through the server rather than straight from it: a page served securely
 * cannot play a station that is not, and many stations refuse to be played from another site. The
 * station is asked to say what is playing as it goes, which is kept to be read, and only the sound
 * is passed on. A station that answers with a list of other addresses rather than sound is not
 * played.
 *
 * @param options - How the stations are reached.
 * @param options.fetcher - How to reach stations, held to the public internet.
 * @param options.userAgent - Who the server says it is.
 * @returns How to open a station, and what each is playing.
 */
const createRadioRelay = ({
  fetcher,
  userAgent,
}: {
  fetcher: typeof fetch;
  userAgent: string;
}): RadioRelay => {
  const titles = new Map<string, string | null>();

  return {
    open: async (streamUrl, signal) => {
      const answer = await fetcher(streamUrl, {
        headers: { 'Icy-MetaData': '1', 'user-agent': userAgent },
        signal,
      }).catch(() => null);
      const type = answer?.headers.get('content-type') ?? 'audio/mpeg';

      if (answer === null || !answer.ok || answer.body === null || NOT_SOUND.test(type)) {
        void answer?.body?.cancel();

        return null;
      }

      const every = Number(answer.headers.get('icy-metaint') ?? '0');
      const sound =
        Number.isInteger(every) && every > 0
          ? answer.body.pipeThrough(
              stripIcyTitles(every, (title) => {
                titles.set(streamUrl, title);
              }),
            )
          : answer.body;

      return new Response(sound, {
        headers: { 'content-type': type, 'cache-control': 'no-store' },
      });
    },

    nowPlaying: (streamUrl) => titles.get(streamUrl) ?? null,
  };
};

export type { RadioRelay };

export { createRadioRelay };
