import { refuse } from "@ValenceI18n/refuse";
import type { RefusalBody } from "@ValenceI18n/RefusalBody";
import type { ScreenTimeKind } from "@ValenceContracts/schemas/ScreenTime";
import type { ScreenTimeClock } from "@ValenceServer/screenTime/createScreenTimeClock";

/**
 * The refusal to answer a request to play something with where its profile's screen time is up or
 * it is bedtime, or nothing where it may play.
 *
 * @param clock - What holds each profile to its screen time, where the server keeps it.
 * @param profileId - Who is asking, or nothing where no profile is.
 * @param clientId - The device it would play on, where the request says.
 * @param kind - What kind of thing it is.
 * @param itemId - Which video, song, chapter or book.
 * @returns The refusal, or nothing.
 */
const screenTimeRefusalFor = async (
  clock: Pick<ScreenTimeClock, "mayStart"> | undefined,
  profileId: string | null,
  clientId: string | null,
  kind: ScreenTimeKind,
  itemId: string,
): Promise<RefusalBody | null> => {
  if (clock === undefined || profileId === null) {
    return null;
  }

  const why = await clock.mayStart(profileId, clientId, kind, itemId);

  return why === null
    ? null
    : refuse(
        why === "bedtime" ? "error.playback.itIsBedtime" : "error.playback.screenTimeIsUpForToday",
      );
};

export { screenTimeRefusalFor };
