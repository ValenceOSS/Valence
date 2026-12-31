import { appearancesOf } from "@ValenceServer/onScreen/appearancesOf";
import { facesWorthLookingFor } from "@ValenceServer/onScreen/facesWorthLookingFor";
import type { Transcoder } from "@ValenceServer/transcoder/TranscoderClient";
import type { HeldAppearances } from "@ValenceServer/onScreen/HeldOnScreen";
import type { TitleToLookThrough } from "@ValenceServer/onScreen/createOnScreenStore";

const EVERY_SECONDS = 4;

const ENOUGH_OF_THEM = 0.5;

const LARGER_PHOTO = "/h632/";

type FaceFinderOptions = {
  transcoder: Pick<Transcoder, "findFaces">;
  readPhoto: (url: string) => Promise<{ body: ArrayBuffer } | null>;
};

/**
 * Looks through a film or an episode for its own cast, from their catalogue photos.
 *
 * @param options - The media service, and how a photo is read through this server's own cache.
 * @returns A way to look through one title, or nothing where too few photos of its cast could be
 *   had, so it is looked through once there are.
 */
const createFaceFinder =
  ({ transcoder, readPhoto }: FaceFinderOptions) =>
  async (title: TitleToLookThrough, correlationId: string): Promise<HeldAppearances | null> => {
    const people: { id: string; photo: string }[] = [];
    const wanted = facesWorthLookingFor(title.cast);

    for (const { personId, photoUrl } of wanted) {
      const photo = await readPhoto(photoUrl.replace("/w185/", LARGER_PHOTO)).catch(() => null);

      if (photo !== null) {
        people.push({
          id: personId.toString(),
          photo: Buffer.from(photo.body).toString("base64"),
        });
      }
    }

    if (wanted.length === 0) {
      return title.cast.length > 0 ? [] : null;
    }

    if (people.length < wanted.length * ENOUGH_OF_THEM) {
      return null;
    }

    const found = await transcoder.findFaces?.({
      inputPath: title.path,
      everySeconds: EVERY_SECONDS,
      people,
      correlationId,
    });

    return found === undefined ? null : appearancesOf(found);
  };

export { createFaceFinder };
