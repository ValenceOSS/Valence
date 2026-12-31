import { render } from "@testing-library/react-native";
import { AHistoryCard } from "@ValenceMobile/components/TheAccount/components/TheHistory/components/AHistoryCard/AHistoryCard";

const card = (overrides: Partial<Parameters<typeof AHistoryCard>[0]> = {}) => ({
  name: "The Paper",
  under: "The Pilot",
  said: "Yesterday · 21:55 watched",
  artwork: null,
  fraction: 0.4,
  action: "Resume",
  onAction: jest.fn(),
  onForget: jest.fn(),
  ...overrides,
});

describe("AHistoryCard", () => {
  it("says what it is, the episode, and when it was watched", async () => {
    const drawn = await render(<AHistoryCard {...card()} />);

    expect(drawn.getByText("The Paper")).toBeTruthy();
    expect(drawn.getByText("The Pilot")).toBeTruthy();
    expect(drawn.getByText("Yesterday · 21:55 watched")).toBeTruthy();
  });
});
