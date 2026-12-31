import { sendToLiveTv } from "@ValenceClient/live/sendToLiveTv";
import { LiveStreamSchema } from "@ValenceContracts/schemas/LiveTv";
import type { Sent } from "@ValenceClient/requests/sendToRequests";
import type { LiveLeaving, LiveRecording, LiveStream } from "@ValenceContracts/schemas/LiveTv";

/**
 * Asks the server to play an earlier programme of a channel, kept by its provider, from its start.
 *
 * @param channelId - The channel.
 * @param recording - The programme.
 * @param leaving - What this player was playing before, whose stream it may take over.
 * @returns Where to play it from, or why it could not be.
 */
const watchLiveRecording = (
  channelId: string,
  recording: Pick<LiveRecording, "startsAt" | "endsAt">,
  leaving: LiveLeaving | null = null,
): Promise<Sent<LiveStream | null>> =>
  sendToLiveTv(
    `/channels/${encodeURIComponent(channelId)}/recordings/watch`,
    "POST",
    LiveStreamSchema,
    { startsAt: recording.startsAt, endsAt: recording.endsAt, leaving },
  );

export { watchLiveRecording };
