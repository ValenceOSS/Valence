import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { aRequestItem } from "@ValenceScreens/testing/aRequestItem";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { RequestsList } from "@ValenceScreens/components/RequestsPage/components/RequestsList/RequestsList";
import type * as Requests from "@ValenceClient/requests/fetchMediaRequests";
import type * as Askable from "@ValenceClient/requests/fetchAskable";

const fetchMediaRequests = vi.fn<typeof Requests.fetchMediaRequests>();
const removeMediaRequest = vi.fn<typeof Requests.removeMediaRequest>();
const fetchRequestProgress = vi.fn<typeof Askable.fetchRequestProgress>();

vi.mock("@ValenceClient/requests/fetchMediaRequests", () => ({
  fetchMediaRequests: () => fetchMediaRequests(),
  removeMediaRequest: (...given: Parameters<typeof Requests.removeMediaRequest>) =>
    removeMediaRequest(...given),
}));

vi.mock("@ValenceClient/requests/fetchAskable", () => ({
  fetchRequestProgress: () => fetchRequestProgress(),
}));

vi.mock("@ValenceClient/profiles/fetchProfileList", () => ({
  fetchProfileList: () => Promise.resolve({ profiles: [], chosenProfileId: null }),
}));

vi.mock("@ValenceClient/session/auth", () => ({
  fetchSession: () =>
    Promise.resolve({ id: "me", name: "Ada", email: "ada@valence.test", image: null }),
}));

vi.mock("@ValenceClient/library/fetchLibrary", async (actual) => ({
  ...(await actual<object>()),
  fetchLibraries: () =>
    Promise.resolve([
      { id: "films", name: "Films", kind: "movies", path: "/media/films", itemCount: 0 },
      { id: "shows", name: "Shows", kind: "shows", path: "/media/shows", itemCount: 0 },
    ]),
}));

const MINE = aMediaRequest({ requestedBy: { id: "me", name: "Ada" } });

const THEIRS = aMediaRequest({
  id: "somebody-elses",
  title: "Arrival",
  requestedBy: { id: "sam", name: "Sam" },
});

beforeEach(() => {
  fetchMediaRequests.mockReset().mockResolvedValue([MINE, THEIRS]);
  removeMediaRequest.mockReset().mockResolvedValue(null);
  fetchRequestProgress.mockReset().mockResolvedValue([]);
});

describe("RequestsList", () => {
  it("shows every request the server sent, not only your own", async () => {
    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Dune (2021)")).toBeInTheDocument();
    expect(screen.getByText("Arrival (2021)")).toBeInTheDocument();
  });

  it("leaves out a title only followed, which nobody asked for", async () => {
    fetchMediaRequests.mockResolvedValue([
      MINE,
      aMediaRequest({ id: "followed", title: "Followed Only", origin: "monitored" }),
    ]);

    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Dune (2021)")).toBeInTheDocument();
    expect(screen.queryByText("Followed Only (2021)")).not.toBeInTheDocument();
  });

  it("says who asked, which library it is for, and the quality it is judged at", async () => {
    fetchMediaRequests.mockResolvedValue([{ ...THEIRS, libraryId: "films", profileName: "4K" }]);

    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Requested by Sam · Films · 4K")).toBeInTheDocument();
  });

  it("says a request of your own is yours rather than naming you", async () => {
    fetchMediaRequests.mockResolvedValue([{ ...MINE, libraryId: "films", profileName: null }]);

    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Requested by you · Films")).toBeInTheDocument();
  });

  it("narrows the list to one person’s requests", async () => {
    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    await userEvent.click(await screen.findByRole("button", { name: "Filter the requests" }));
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Sam" }));

    expect(screen.getByText("Arrival (2021)")).toBeInTheDocument();
    expect(screen.queryByText("Dune (2021)")).not.toBeInTheDocument();
  });

  it("narrows the list by what is typed", async () => {
    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    await userEvent.type(
      await screen.findByRole("searchbox", { name: "Search requests" }),
      "arriv",
      { delay: null },
    );

    await waitFor(() => {
      expect(screen.queryByText("Dune (2021)")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Arrival (2021)")).toBeInTheDocument();
  });

  it("says so where nothing matches what was asked of it", async () => {
    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    await userEvent.type(
      await screen.findByRole("searchbox", { name: "Search requests" }),
      "nothing like this",
      { delay: null },
    );

    expect(await screen.findByText("Nothing matches that")).toBeInTheDocument();
  });

  it("offers to cancel only the requests that are yours", async () => {
    fetchMediaRequests.mockResolvedValue([THEIRS]);

    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Arrival (2021)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });

  it("cancels a request once, deleting whatever it had started downloading", async () => {
    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    await userEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel request" }));

    await waitFor(() => {
      expect(removeMediaRequest).toHaveBeenCalledWith(MINE.id, true);
    });
  });

  it("opens what has arrived, and the page of what has not", async () => {
    const handlers = { onAsk: vi.fn(), onOpen: vi.fn() };

    fetchMediaRequests.mockResolvedValue([
      { ...MINE, state: "available", mediaId: "media-1" },
      { ...MINE, id: "still-coming", title: "Arrival" },
    ]);

    renderInAnAddress(<RequestsList {...handlers} />);

    await userEvent.click(await screen.findByRole("button", { name: "Open" }));

    expect(handlers.onOpen).toHaveBeenCalledWith("film", "media-1");

    await userEvent.click(screen.getByRole("button", { name: "Details" }));

    expect(handlers.onAsk).toHaveBeenCalledWith("film:438631");
  });

  it("opens a book’s page by its Open Library number", async () => {
    const handlers = { onAsk: vi.fn(), onOpen: vi.fn() };

    fetchMediaRequests.mockResolvedValue([
      { ...MINE, kind: "book", tmdbId: null, openLibraryId: 27448, title: "A Book" },
    ]);

    renderInAnAddress(<RequestsList {...handlers} />);

    await userEvent.click(await screen.findByRole("button", { name: "Details" }));

    expect(handlers.onAsk).toHaveBeenCalledWith("book:27448");
  });

  it("says so where nothing has been asked for at all", async () => {
    fetchMediaRequests.mockResolvedValue([]);

    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Nothing has been requested yet")).toBeInTheDocument();
  });

  it("says what a request cost once it has arrived", async () => {
    fetchMediaRequests.mockResolvedValue([
      {
        ...MINE,
        state: "available",
        mediaId: "media-1",
        items: [aRequestItem({ downloadedBytes: 1.4 * 1024 ** 3, downloadSeconds: 720 })],
      },
    ]);

    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("1.4 GB in 12 min")).toBeInTheDocument();
  });

  it("says nothing about cost for a request that has brought nothing yet", async () => {
    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Dune (2021)")).toBeInTheDocument();
    expect(screen.queryByText(/GB in/)).not.toBeInTheDocument();
  });

  it("says why a request of yours was refused", async () => {
    fetchMediaRequests.mockResolvedValue([
      {
        ...MINE,
        approval: "refused",
        state: "awaitingApproval",
        refusedBecause: verbatimMessage("There is no room for it"),
      },
    ]);

    renderInAnAddress(<RequestsList onAsk={vi.fn()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Declined: There is no room for it")).toBeInTheDocument();
  });
});
