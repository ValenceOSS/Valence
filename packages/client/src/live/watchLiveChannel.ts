import { sendToLiveTv } from "@ValenceClient/live/sendToLiveTv";
import { LiveStreamSchema } from "@ValenceContracts/schemas/LiveTv";
import type { Sent } from "@ValenceClient/requests/sendToRequests";
import type { LiveLeaving, LiveStream } from "@ValenceContracts/schemas/LiveTv";

/**
 * Asks where to play a channel from, through the server.
 *
 * @param id - The channel.
 * @param leaving - What this player was playing before, whose stream it may take over where the
 *   provider allows only so many.
 * @returns The stream's address, or why it could not be started.
 */
const watchLiveChannel = (
  id: string,
  leaving: LiveLeaving | null = null,
): Promise<Sent<LiveStream | null>> =>
  sendToLiveTv(
    `/channels/${encodeURIComponent(id)}/watch`,
    "POST",
    LiveStreamSchema,
    leaving === null ? undefined : { leaving },
  );

export { watchLiveChannel };
