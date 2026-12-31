import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render } from "@testing-library/react-native";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { aLiveChannel } from "@ValenceClient/testing/aLiveChannel";
import { GuideCatchUp } from "@ValenceTv/screens/LiveGuide/components/GuideCatchUp/GuideCatchUp";

const mockMenu: { back: (() => void) | null } = { back: null };

jest.mock("@ValenceTv/navigation/useMenuToClose", () => ({
  useMenuToClose: (back: () => void) => {
    mockMenu.back = back;
  },
}));

const CHANNEL = aLiveChannel({ name: "News 24", archiveDays: 3 });

describe("GuideCatchUp", () => {
  it("is titled by the channel, and Menu puts it away", async () => {
    const cache = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    const onClose = jest.fn();

    cache.setQueryData(liveQueries.recordings(CHANNEL.id).queryKey, []);

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <GuideCatchUp channel={CHANNEL} now={Date.now()} onPlay={jest.fn()} onClose={onClose} />
      </QueryClientProvider>,
    );

    expect(drawn.getByText("News 24 – Catch up")).toBeOnTheScreen();

    await act(() => {
      mockMenu.back?.();
    });

    expect(onClose).toHaveBeenCalled();
  });
});
