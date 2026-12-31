import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, userEvent } from "@testing-library/react-native";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { TheCatchUp } from "@ValenceMobile/components/ALivePlayer/components/TheCatchUp/TheCatchUp";
import type { LiveRecording } from "@ValenceContracts/schemas/LiveTv";

const CHANNEL_ID = "00000000-0000-4000-8000-00000000c004";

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
      <TheCatchUp
        channelId={CHANNEL_ID}
        now={Date.parse("2026-12-04T12:00:00.000Z")}
        playing={playing}
        onPlay={onPlay}
        onBackToLive={onBackToLive}
        onClose={jest.fn()}
      />
    </QueryClientProvider>,
  );

  return { ...drawn, onPlay, onBackToLive };
};

describe("TheCatchUp", () => {
  it("lists what can be caught up on, and plays the one chosen", async () => {
    const drawn = await drawPanel([BREAKFAST]);

    expect(drawn.queryByLabelText("Back to live")).toBeNull();

    await userEvent.press(drawn.getByLabelText("Breakfast"));

    expect(drawn.onPlay).toHaveBeenCalledWith(BREAKFAST);
  });

  it("offers the way back to live while a programme is playing", async () => {
    const drawn = await drawPanel([BREAKFAST], BREAKFAST);

    await userEvent.press(drawn.getByLabelText("Back to live"));

    expect(drawn.onBackToLive).toHaveBeenCalled();
  });

  it("runs the day’s programmes earliest to latest, as a timeline reads", async () => {
    const elevenses: LiveRecording = {
      startsAt: "2026-12-04T10:00:00.000Z",
      endsAt: "2026-12-04T11:00:00.000Z",
      title: "Elevenses",
      description: null,
    };
    const drawn = await drawPanel([elevenses, BREAKFAST]);
    const [first, second] = drawn.getAllByLabelText(/(Breakfast|Elevenses)$/u);

    expect(first).toHaveAccessibleName("Breakfast");
    expect(second).toHaveAccessibleName("Elevenses");
  });

  it("says when there is nothing to catch up on yet", async () => {
    const drawn = await drawPanel([]);

    expect(drawn.getByText("Nothing to catch up on yet.")).toBeOnTheScreen();
  });
});
