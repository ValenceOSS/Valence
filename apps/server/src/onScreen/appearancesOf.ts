import { addToGroup } from "@ValenceCore/functions/addToGroup";
import { joinedStretches } from "@ValenceServer/onScreen/joinedStretches";
import type { FaceSighting } from "@ValenceServer/transcoder/TranscoderClient";
import type { HeldAppearances } from "@ValenceServer/onScreen/HeldOnScreen";

const CERTAIN = 0.45;

const LIKELY_BESIDE_CERTAIN = 0.38;

const BESIDE_SECONDS = 30;

const SAME_SCENE_SECONDS = 45;

const EITHER_SIDE_SECONDS = 8;

/**
 * Works out when each person is in a film's scenes from where their face was seen. A face seen for
 * certain counts, and one that is only likely counts beside one that is certain, since the same
 * person half turned away moments later is a likelier story than a stranger. Sightings close
 * together are one appearance, so somebody the camera cuts away from stays in the scene.
 *
 * @param sightings - Who was seen, when, and how alike their photo they were.
 * @returns Each person seen for certain, and when they appear.
 */
const appearancesOf = (sightings: readonly FaceSighting[]): HeldAppearances => {
  const byPerson = new Map<string, FaceSighting[]>();

  for (const sighting of sightings) {
    addToGroup(byPerson, sighting.personId, sighting);
  }

  return [...byPerson].flatMap(([personId, seen]) => {
    const certain = seen.filter((one) => one.likeness >= CERTAIN);

    if (certain.length === 0) {
      return [];
    }

    const counted = seen.filter(
      (one) =>
        one.likeness >= CERTAIN ||
        (one.likeness >= LIKELY_BESIDE_CERTAIN &&
          certain.some((sure) => Math.abs(sure.seconds - one.seconds) <= BESIDE_SECONDS)),
    );

    return [
      {
        personId: Number(personId),
        appearances: joinedStretches(
          counted.map((one) => ({ startSeconds: one.seconds, endSeconds: one.seconds })),
          SAME_SCENE_SECONDS,
        ).map((one) => ({
          startSeconds: Math.max(0, one.startSeconds - EITHER_SIDE_SECONDS),
          endSeconds: one.endSeconds + EITHER_SIDE_SECONDS,
        })),
      },
    ];
  });
};

export { appearancesOf };
