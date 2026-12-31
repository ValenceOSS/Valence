import { z } from "zod";
import { mirroredMusicBrainzAddress } from "@ValenceServer/music/web/mirroredMusicBrainzAddress";

type MusicBrainzServerCheck = "answers" | "unreachable" | "searchless";

const NIRVANA = "5b11f4ce-a62d-471e-81fc-a69a8278c7da";

const GIVES_UP_AFTER_MS = 8000;

const LookedUpSchema = z.object({ id: z.literal(NIRVANA) });

const SearchedSchema = z.object({ artists: z.array(z.object({})) });

/**
 * Whether a MusicBrainz server of the admin's own answers as Valence needs it to: a lookup of an
 * artist every copy of MusicBrainz holds, answered with that artist, and a search, answered with a
 * list of artists, which a copy whose search is not set up or not running cannot give.
 *
 * @param address - The server's base address.
 * @param userAgent - Who to say is asking.
 * @param reach - How to fetch, for a test.
 * @returns Whether it answers both, cannot be reached, or answers lookups but not searches.
 */
const checkMusicBrainzServer = async (
  address: string,
  userAgent: string,
  reach: typeof fetch = fetch,
): Promise<MusicBrainzServerCheck> => {
  const ask = async (path: string, schema: z.ZodType): Promise<boolean> => {
    const url = mirroredMusicBrainzAddress(`https://musicbrainz.org${path}`, address);

    if (url === null) {
      return false;
    }

    const answer = await reach(url, {
      headers: { accept: "application/json", "user-agent": userAgent },
      signal: AbortSignal.timeout(GIVES_UP_AFTER_MS),
    }).catch(() => null);
    return schema.safeParse(answer?.ok === true ? await answer.json().catch(() => null) : null)
      .success;
  };

  if (!(await ask(`/ws/2/artist/${NIRVANA}?fmt=json`, LookedUpSchema))) {
    return "unreachable";
  }

  return (await ask("/ws/2/artist/?query=nirvana&limit=1&fmt=json", SearchedSchema))
    ? "answers"
    : "searchless";
};

export type { MusicBrainzServerCheck };

export { checkMusicBrainzServer };
