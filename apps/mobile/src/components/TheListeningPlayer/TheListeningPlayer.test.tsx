import { render, userEvent } from "@testing-library/react-native";
import { tracksOf } from "@ValenceClient/books/tracksOf";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { aFakeAudiobookPlayer } from "@ValenceMobile/testing/aFakeAudiobookPlayer";
import { holdAWindowOf } from "@ValenceMobile/testing/holdAWindowOf";
import { usePictureLights } from "@ValenceMobile/hooks/usePictureLights";
import { t } from "@ValenceI18n/t";
import { TheListeningPlayer } from "@ValenceMobile/components/TheListeningPlayer/TheListeningPlayer";

jest.mock("@ValenceMobile/hooks/usePictureLights", () => {
  const { usePictureLights: actual } = jest.requireActual<{
    usePictureLights: typeof usePictureLights;
  }>("@ValenceMobile/hooks/usePictureLights");

  return { usePictureLights: jest.fn(actual) };
});

let mockFake = aFakeAudiobookPlayer();

jest.mock("@ValenceMobile/books/thePhonesAudiobookPlayer", () => ({
  thePhonesAudiobookPlayer: () => mockFake.player,
}));

const openTheBook = (): void => {
  const { book, chapters } = anAudiobook();

  mockFake.player.open(book, tracksOf(chapters), null);
  mockFake.audio.fire("loadedmetadata");
  mockFake.audio.fire("playing");
};

beforeEach(() => {
  mockFake = aFakeAudiobookPlayer();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("TheListeningPlayer", () => {
  it("says so while no book is open", async () => {
    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.getByText("Nothing is playing")).toBeTruthy();
  });

  it("shows the chapter playing, the book and who wrote it", async () => {
    openTheBook();

    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.getByText("Part 1")).toBeTruthy();
    expect(drawn.getByText("Red Rising · Pierce Brown")).toBeTruthy();
  });

  it("is lit by a narrowed copy of the cover, not the whole one it draws", async () => {
    openTheBook();

    await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    expect(usePictureLights).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/cover\?size=small$/u),
    );
  });

  it("pauses, goes on thirty seconds, back fifteen, and to the next chapter", async () => {
    openTheBook();

    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    await userEvent.press(drawn.getByRole("button", { name: "Skip forward 30 seconds" }));
    expect(mockFake.player.read().bookPositionSeconds).toBe(30);

    await userEvent.press(drawn.getByRole("button", { name: "Back 15 seconds" }));
    expect(mockFake.player.read().bookPositionSeconds).toBe(15);

    await userEvent.press(drawn.getByRole("button", { name: "Next chapter" }));
    expect(mockFake.player.read().bookPositionSeconds).toBe(600);

    await userEvent.press(drawn.getByRole("button", { name: "Pause" }));
    expect(mockFake.audio.pause).toHaveBeenCalled();
  });

  it("plays faster and sets a sleep timer, saying so beneath the buttons", async () => {
    openTheBook();

    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    await userEvent.press(drawn.getByRole("button", { name: "Speed, 1×" }));
    await userEvent.press(drawn.getByRole("button", { name: "1.5×" }));
    await userEvent.press(drawn.getByRole("button", { name: "Sleep timer" }));
    await userEvent.press(drawn.getByRole("button", { name: "End of this chapter" }));

    expect(mockFake.player.read().speed).toBe(1.5);
    expect(mockFake.player.read().sleep.kind).toBe("endOfChapter");
    expect(drawn.getByText("1.5× · Stops at the end of this chapter")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Sleep timer, on", selected: true })).toBeTruthy();
  });

  it("opens every chapter to go straight to", async () => {
    openTheBook();

    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    await userEvent.press(drawn.getByRole("button", { name: "Chapters" }));

    expect(drawn.getByRole("button", { name: "The Institute" })).toBeTruthy();
  });

  it("lists every chapter beside the player while held wide, with no button to open them", async () => {
    holdAWindowOf(1194, 834);
    openTheBook();

    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.getByText(t("common.chapters"))).toBeTruthy();
    expect(
      drawn.getByText(t("common.count.chapters", { count: 3 }), { exact: false }),
    ).toBeTruthy();
    expect(drawn.getByRole("button", { name: "The Institute" })).toBeTruthy();
    expect(drawn.queryByRole("button", { name: t("common.chapters") })).toBeNull();
  });

  it("draws the ways to the chapter before and the next only once while held wide", async () => {
    holdAWindowOf(1194, 834);
    openTheBook();

    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.getAllByRole("button", { name: t("common.chapterBefore") })).toHaveLength(1);
    expect(drawn.getAllByRole("button", { name: t("common.nextChapter") })).toHaveLength(1);
  });

  it("offers the chapters from a button while held upright, with no list beside the player", async () => {
    holdAWindowOf(393, 852);
    openTheBook();

    const drawn = await render(<TheListeningPlayer onBack={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.getByRole("button", { name: t("common.chapters") })).toBeTruthy();
    expect(
      drawn.queryByText(t("common.count.chapters", { count: 3 }), { exact: false }),
    ).toBeNull();
    expect(drawn.queryByRole("button", { name: "The Institute" })).toBeNull();
  });
});
