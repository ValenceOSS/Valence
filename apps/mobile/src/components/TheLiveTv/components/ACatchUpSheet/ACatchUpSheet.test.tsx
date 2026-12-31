import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, userEvent } from "@testing-library/react-native";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import type { LiveRecording } from "@ValenceContracts/schemas/LiveTv";
import { ACatchUpSheet } from "@ValenceMobile/components/TheLiveTv/components/ACatchUpSheet/ACatchUpSheet";

const CHANNEL = {
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  sourceId: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
  number: "1",
  name: "UK News 1",
  group: null,
  region: null,
  health: "onAir" as const,
  checkedAt: null,
  hasLogo: false,
  isFavourite: false,
  isEmbedded: false,
  isAdult: false,
  archiveDays: 3,
};

const LATER: LiveRecording = {
  startsAt: new Date(2026, 11, 4, 10).toISOString(),
  endsAt: new Date(2026, 11, 4, 11).toISOString(),
  title: "World Desk",
  description: null,
};

const EARLIER: LiveRecording = {
  startsAt: new Date(2026, 11, 3, 9).toISOString(),
  endsAt: new Date(2026, 11, 3, 10).toISOString(),
  title: "The Briefing",
  description: "The headlines, with weather and travel.",
};

/**
 * Draws the sheet over the programmes given, already read.
 *
 * @param recordings - What the channel can be caught up on, newest first.
 * @returns What was drawn, and what it was told.
 */
const drawSheet = async (recordings: LiveRecording[]) => {
  const cache = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  const onPlay = jest.fn();

  cache.setQueryData(liveQueries.recordings(CHANNEL.id).queryKey, recordings);

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <ACatchUpSheet
        channel={CHANNEL}
        now={new Date(2026, 11, 4, 12).getTime()}
        onPlay={onPlay}
        onClose={jest.fn()}
      />
    </QueryClientProvider>,
  );

  return { ...drawn, onPlay };
};

describe("ACatchUpSheet", () => {
  it("lists the channel’s earlier programmes by day, newest first, and plays the one chosen", async () => {
    const drawn = await drawSheet([LATER, EARLIER]);

    expect(drawn.getByText("UK News 1 – Catch up")).toBeOnTheScreen();
    expect(drawn.getByText("The headlines, with weather and travel.")).toBeOnTheScreen();
    expect(drawn.getByText("Today")).toBeOnTheScreen();
    expect(drawn.getByText("Yesterday")).toBeOnTheScreen();

    const [first, second] = drawn.getAllByLabelText(/(World Desk|The Briefing)$/u);

    expect(first).toHaveAccessibleName("World Desk");
    expect(second).toHaveAccessibleName("The Briefing");

    await userEvent.press(drawn.getByLabelText("The Briefing"));

    expect(drawn.onPlay).toHaveBeenCalledWith(CHANNEL, EARLIER);
  });

  it("says when there is nothing to catch up on yet", async () => {
    const drawn = await drawSheet([]);

    expect(drawn.getByText(/nothing to catch up on/iu)).toBeOnTheScreen();
  });
});
