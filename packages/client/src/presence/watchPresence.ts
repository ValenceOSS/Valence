import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { theDeviceHints } from "@ValenceClient/platform/theDeviceHints";
import { getRealtimeClient } from "@ValenceClient/realtime/getRealtimeClient";
import type { RealtimeClient } from "@ValenceClient/realtime/createRealtimeClient";
import { emitPresenceEvent } from "@ValenceClient/presence/presenceEvents";
import { PresenceEventSchema } from "@ValenceClient/presence/PresenceEventSchema";

/**
 * Puts this tab in the administrator's list of open sessions, and carries an instruction to stop or
 * pause back to it.
 *
 * The socket is the presence connection rather than something kept alongside one, so a tab that has
 * gone is noticed by the same thing that noticed it arrive, and there is no second stream that can
 * drift out of step with it.
 *
 * What kind of client this is goes with it, because a list of sessions read by shape is read faster
 * than one read by name, and guessing at the shape from the name gets a phone somebody called
 * after themselves wrong.
 *
 * @param client - The connection to watch over, which is the shared one unless a test says otherwise.
 * @returns The function that stops watching.
 */
const watchPresence = (client: RealtimeClient = getRealtimeClient()): (() => void) => {
  const release = client.subscribe("presence", (event) => {
    const parsed = PresenceEventSchema.safeParse(event.payload);

    if (parsed.success) {
      emitPresenceEvent(parsed.data);
    }
  });

  client.identify({
    profileId: null,
    clientId: platformInUse().thisClientId(),
    deviceLabel: platformInUse().describeThisClient(),
    clientKind: platformInUse().thisClientKind(),
    device: theDeviceHints(),
  });

  return release;
};

export { watchPresence };
