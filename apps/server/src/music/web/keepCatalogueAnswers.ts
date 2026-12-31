import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import { createAnswerKeeper } from "@ValenceServer/sources/createAnswerKeeper";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { DiskAnswers } from "@ValenceServer/sources/createDiskAnswers";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

type CatalogueKeeping = {
  isKept: (url: string) => boolean;
  livesForMs: number;
  holds: number;
  onDisk: { answers: DiskAnswers; livesForMs: number } | null;
};

/**
 * The way out to the web, keeping what a catalogue answered: the same lookup asked again — an
 * artist found for every one of their covers, or their albums listed for every album page — is
 * answered from memory, or from disk after a restart, rather than asked of the site again.
 *
 * Asking ahead of everything else, in the background and when nothing else is waiting keep their
 * answers apart in memory
 * and share them on disk, where they are kept there too, so somebody waiting is never held behind a
 * lookup a scan queued first; an answer either way is read back from disk by the other. Somebody
 * who comes to wait on an answer still being fetched asks the web for it too, which joins the same
 * request rather than sending another, so their wait lifts it in the queue. Nothing is
 * kept that came back while the site was failing, and a failure handed back from the minute it is
 * held for counts as one, as asking would have.
 *
 * @param web - The way out to the web.
 * @param keeping - Which lookups to keep, for how long and how many at most in memory, and where
 *   on disk and for how long, if at all.
 * @returns The same way out, keeping those answers.
 */
const keepCatalogueAnswers = <Web extends MusicWeb>(web: Web, keeping: CatalogueKeeping): Web => {
  const kept = (inner: MusicWeb): Pick<MusicWeb, "json" | "failures"> => {
    let heldFailures = 0;
    const fetching = new Set<string>();
    const { onDisk } = keeping;
    const keeper = createAnswerKeeper<JsonValue | null>(keeping.livesForMs, {
      holds: keeping.holds,
      ...(onDisk === null
        ? {}
        : {
            stored: {
              answers: onDisk.answers,
              schema: JsonValueSchema.nullable(),
              livesForMs: onDisk.livesForMs,
            },
          }),
    });

    return {
      json: async (url) => {
        if (!keeping.isKept(url)) {
          return inner.json(url);
        }

        const asking = { isAsked: false };
        const { value, trouble } = await troubleWatch.during(() => {
          if (fetching.has(url)) {
            void inner.json(url);
          }

          return keeper.keep(`web:${url}`, async () => {
            asking.isAsked = true;
            fetching.add(url);

            try {
              return await inner.json(url);
            } finally {
              fetching.delete(url);
            }
          });
        });

        if (trouble !== null && !asking.isAsked) {
          heldFailures += 1;
        }

        return value;
      },
      failures: () => (inner.failures?.() ?? 0) + heldFailures,
    };
  };
  const { urgent, soon, idle } = web;

  return {
    ...web,
    ...kept(web),
    ...(urgent === undefined ? {} : { urgent: { ...urgent, ...kept(urgent) } }),
    ...(soon === undefined ? {} : { soon: { ...soon, ...kept(soon) } }),
    ...(idle === undefined ? {} : { idle: { ...idle, ...kept(idle) } }),
  };
};

export { keepCatalogueAnswers };
