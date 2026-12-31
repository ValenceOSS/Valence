import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render } from "@testing-library/react-native";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { CatchUpPanel } from "@ValenceTv/screens/LivePlayer/components/CatchUpPanel/CatchUpPanel";
import type { LiveRecording } from "@ValenceContracts/schemas/LiveTv";

const CHANNEL_ID = "00000000-0000-4000-8000-00000000c004";

const NOW = Date.parse("2026-12-04T12:00:00.000Z");

const BREAKFAST: LiveRecording = {
  startsAt: "2026-12-04T07:00:00.000Z",
  endsAt: "2026-12-04T09:00:00.000Z",
  title: "Breakfast",
  description: null,
};

/**
 * Draws the panel over the recordings given, already read.
 *
 * @param recordings - What the channel can be caught up on.
 * @param playing - What is playing.
 * @returns What was drawn, and what it was told.
 */
const drawPanel = async (recordings: LiveRecording[], playing: LiveRecording | null = null) => {
  const cache = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  const onPlay = jest.fn();
  const onBackToLive = jest.fn();

  cache.setQueryData(liveQueries.recordings(CHANNEL_ID).queryKey, recordings);

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <CatchUpPanel
        channelId={CHANNEL_ID}
        now={NOW}
        playing={playing}
        onPlay={onPlay}
        onBackToLive={onBackToLive}
      />
    </QueryClientProvider>,
  );

  return { ...drawn, onPlay, onBackToLive };
};

describe("CatchUpPanel", () => {
  it("lists what can be caught up on, and plays the one chosen", async () => {
    const drawn = await drawPanel([BREAKFAST]);

    expect(drawn.getByText("Catch up")).toBeOnTheScreen();
    expect(drawn.queryByLabelText("Back to live")).toBeNull();

    await fireEvent.press(drawn.getByLabelText(/Breakfast, /));

    expect(drawn.onPlay).toHaveBeenCalledWith(BREAKFAST);
  });

  it("offers the way back to live while a programme is playing", async () => {
    const drawn = await drawPanel([BREAKFAST], BREAKFAST);

    await fireEvent.press(drawn.getByLabelText("Back to live"));

    expect(drawn.onBackToLive).toHaveBeenCalled();
  });

  it("says when there is nothing to catch up on yet", async () => {
    const drawn = await drawPanel([]);

    expect(drawn.getByText("Nothing to catch up on yet.")).toBeOnTheScreen();
  });
});
