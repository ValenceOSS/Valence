import { act, render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { Alert } from "react-native";
import { fetchShares, revokeShare } from "@ValenceClient/sharing/fetchShares";
import { TheShares } from "@ValenceMobile/components/TheAccount/components/TheShares/TheShares";

jest.mock("@ValenceClient/sharing/fetchShares", () => ({
  ...jest.requireActual<object>("@ValenceClient/sharing/fetchShares"),
  fetchShares: jest.fn(),
  revokeShare: jest.fn(),
}));

const aShare = (overrides: object = {}) => ({
  id: "00000000-0000-4000-8000-00000000005a",
  kind: "item" as const,
  mediaId: "00000000-0000-4000-8000-00000000005b",
  seriesId: null,
  bookId: null,
  artworkMediaId: null,
  title: "Arrival",
  createdAt: "2026-09-23T10:00:00.000Z",
  expiresAt: null,
  viewCap: null,
  views: 2,
  isRevoked: false,
  episode: null,
  isSpent: false,
  ...overrides,
});

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe("TheShares", () => {
  it("lists the links handed out, and withdraws a live one once asked", async () => {
    jest.mocked(fetchShares).mockResolvedValue([aShare()]);
    jest.mocked(revokeShare).mockResolvedValue(true);
    const asking = jest.spyOn(Alert, "alert");
    const drawn = await render(<TheShares />, { wrapper: CacheScope });

    expect(await drawn.findByText("Arrival")).toBeTruthy();
    expect(drawn.getAllByText("Live")).toHaveLength(2);
    expect(drawn.getByText(/Opened 2 times/u)).toBeTruthy();
    expect(drawn.getByText("Until revoked")).toBeTruthy();

    await userEvent.press(drawn.getByText("Revoke"));
    await act(() => {
      asking.mock.calls
        .at(-1)?.[2]
        ?.find((button) => button.text === "Revoke")
        ?.onPress?.();
    });

    expect(revokeShare).toHaveBeenCalledWith(aShare().id);
  });

  it("offers no way to withdraw a link that has already been", async () => {
    jest.mocked(fetchShares).mockResolvedValue([aShare({ isRevoked: true })]);
    const drawn = await render(<TheShares />, { wrapper: CacheScope });

    expect(await drawn.findByText("Revoked")).toBeTruthy();
    expect(drawn.queryByText("Revoke")).toBeNull();
  });

  it("puts the links that have ended in a group of their own, beneath the live ones", async () => {
    jest
      .mocked(fetchShares)
      .mockResolvedValue([
        aShare({ id: "00000000-0000-4000-8000-00000000006a", title: "Gone", isRevoked: true }),
        aShare(),
      ]);
    const drawn = await render(<TheShares />, { wrapper: CacheScope });

    await drawn.findByText("Arrival");
    const words = drawn
      .getAllByText(/(Live|Ended|Arrival|Gone)$/u)
      .map((found) => String(found.props.children));

    expect(words.indexOf("Ended")).toBeGreaterThan(words.indexOf("Arrival"));
    expect(words.indexOf("Gone")).toBeGreaterThan(words.indexOf("Ended"));
  });

  it("says none are live when every link has ended", async () => {
    jest.mocked(fetchShares).mockResolvedValue([aShare({ isRevoked: true })]);
    const drawn = await render(<TheShares />, { wrapper: CacheScope });

    expect(await drawn.findByText("None of your share links are live.")).toBeTruthy();
  });
});
