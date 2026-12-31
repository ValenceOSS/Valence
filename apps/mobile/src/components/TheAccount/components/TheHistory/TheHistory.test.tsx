import { act, render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { Alert } from "react-native";
import { fetchReading, forgetReading } from "@ValenceClient/books/fetchBooks";
import { fetchHistory, forgetHistory } from "@ValenceClient/history/fetchHistory";
import { aBook } from "@ValenceMobile/testing/aBook";
import { TheHistory } from "@ValenceMobile/components/TheAccount/components/TheHistory/TheHistory";

jest.mock("@ValenceClient/history/fetchHistory", () => ({
  ...jest.requireActual<object>("@ValenceClient/history/fetchHistory"),
  fetchHistory: jest.fn(),
  forgetHistory: jest.fn(() => Promise.resolve(true)),
}));
jest.mock("@ValenceClient/books/fetchBooks", () => ({
  ...jest.requireActual<object>("@ValenceClient/books/fetchBooks"),
  fetchReading: jest.fn(),
  forgetReading: jest.fn(() => Promise.resolve(true)),
}));

const ARRIVAL = {
  id: "v1",
  mediaItemId: "arrival",
  title: "Arrival",
  seriesTitle: null,
  seriesId: null,
  seasonNumber: null,
  episodeNumber: null,
  startedAt: "2026-09-22T10:00:00.000Z",
  lastWatchedAt: "2026-09-22T12:00:00.000Z",
  secondsWatched: 3600,
  isFinished: false,
};

const DUNE = {
  book: aBook(),
  chapterId: "00000000-0000-4000-8000-0000000000c1",
  chapterTitle: "Chapter 1",
  pageNumber: null,
  pageCount: null,
  fraction: 0.42,
  isFinished: false,
  updatedAt: "2026-09-23T10:00:00.000Z",
};

beforeEach(() => {
  jest.clearAllMocks();
  installPlatform(aFakePlatform());
  jest.mocked(fetchHistory).mockResolvedValue([ARRIVAL]);
  jest.mocked(fetchReading).mockResolvedValue([DUNE]);
});

describe("TheHistory", () => {
  it("lists what was watched and read together, newest first", async () => {
    const drawn = await render(<TheHistory onWatch={jest.fn()} onRead={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText("Dune")).toBeTruthy();
    expect(drawn.getByText("Arrival")).toBeTruthy();
    expect(drawn.getByText(/42% read/u)).toBeTruthy();
  });

  it("plays what was watched from its card", async () => {
    const onWatch = jest.fn();
    const drawn = await render(<TheHistory onWatch={onWatch} onRead={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(await drawn.findByText("Play"));

    expect(onWatch).toHaveBeenCalledWith("arrival", 0);
  });

  it("opens a book to carry on reading it", async () => {
    const onRead = jest.fn();
    const drawn = await render(<TheHistory onWatch={jest.fn()} onRead={onRead} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(await drawn.findByText("Continue reading"));

    expect(onRead).toHaveBeenCalledWith(aBook().id);
  });

  it("lists a film watched twice once", async () => {
    jest
      .mocked(fetchHistory)
      .mockResolvedValue([
        ARRIVAL,
        { ...ARRIVAL, id: "v0", lastWatchedAt: "2026-09-20T12:00:00.000Z" },
      ]);

    const drawn = await render(<TheHistory onWatch={jest.fn()} onRead={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findAllByText("Arrival")).toHaveLength(1);
  });

  it("asks to continue a book part read", async () => {
    jest.mocked(fetchReading).mockResolvedValue([DUNE]);

    const drawn = await render(<TheHistory onWatch={jest.fn()} onRead={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText("Continue reading")).toBeTruthy();
  });

  it("forgets one book once asked", async () => {
    const asking = jest.spyOn(Alert, "alert");
    const drawn = await render(<TheHistory onWatch={jest.fn()} onRead={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(await drawn.findByRole("button", { name: "Remove Dune" }));

    expect(forgetReading).not.toHaveBeenCalled();

    await act(() => {
      asking.mock.calls
        .at(-1)?.[2]
        ?.find((button) => button.style === "destructive")
        ?.onPress?.();
    });

    expect(forgetReading).toHaveBeenCalledWith(aBook().id);
  });

  it("forgets everything watched and read once asked", async () => {
    const asking = jest.spyOn(Alert, "alert");
    const drawn = await render(<TheHistory onWatch={jest.fn()} onRead={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(await drawn.findByText("Clear all history"));
    await act(() => {
      asking.mock.calls
        .at(-1)?.[2]
        ?.find((button) => button.style === "destructive")
        ?.onPress?.();
    });

    expect(forgetHistory).toHaveBeenCalled();
    expect(forgetReading).toHaveBeenCalledWith();
  });
});
