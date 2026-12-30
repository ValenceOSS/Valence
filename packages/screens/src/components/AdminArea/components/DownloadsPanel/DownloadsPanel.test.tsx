import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GIVE_UP_DEFAULTS } from "@ValenceContracts/schemas/GiveUpRules";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { DownloadsPanel } from "./DownloadsPanel";
import type { DownloadClient } from "@ValenceContracts/schemas/DownloadClient";
import type { DownloadQueue, QueuedDownload } from "@ValenceContracts/schemas/DownloadQueue";
import type { Library } from "@ValenceContracts/schemas/Library";
import type * as Clients from "@ValenceClient/requests/fetchDownloadClients";
import type * as Queue from "@ValenceClient/requests/fetchDownloadQueue";
import type * as Apps from "@ValenceClient/requests/fetchArrApps";

const fetchDownloadClients = vi.fn<typeof Clients.fetchDownloadClients>();
const changeDownloadClient = vi.fn<typeof Clients.changeDownloadClient>();
const removeDownloadClient = vi.fn<typeof Clients.removeDownloadClient>();
const testDownloadClient = vi.fn<typeof Clients.testDownloadClient>();

const fetchDownloadQueue = vi.fn<typeof Queue.fetchDownloadQueue>();
const pauseQueuedDownload = vi.fn<typeof Queue.pauseQueuedDownload>();
const resumeQueuedDownload = vi.fn<typeof Queue.resumeQueuedDownload>();
const removeQueuedDownload = vi.fn<typeof Queue.removeQueuedDownload>();
const fileQueuedDownload = vi.fn<typeof Queue.fileQueuedDownload>();
const fetchLibraries = vi.fn<() => Promise<Library[]>>();
const fetchArrApps = vi.fn<typeof Apps.fetchArrApps>();
const fetchArrQueue = vi.fn<typeof Apps.fetchArrQueue>();

vi.mock("@ValenceClient/requests/fetchArrApps", () => ({
  fetchArrApps: () => fetchArrApps(),
  fetchArrQueue: () => fetchArrQueue(),
  fetchArrAppChoices: vi.fn(),
}));

vi.mock("@ValenceClient/library/fetchLibrary", async (actual) => ({
  ...(await actual<object>()),
  fetchLibraries: () => fetchLibraries(),
}));
const stopWatching = vi.fn();
const heard: { onQueue: ((queue: DownloadQueue) => void) | null } = { onQueue: null };

vi.mock("@ValenceClient/requests/fetchDownloadClients", () => ({
  fetchDownloadClients: () => fetchDownloadClients(),
  changeDownloadClient: (...given: Parameters<typeof Clients.changeDownloadClient>) =>
    changeDownloadClient(...given),
  removeDownloadClient: (id: string) => removeDownloadClient(id),
  testDownloadClient: (id: string) => testDownloadClient(id),
  addDownloadClient: vi.fn(),
  tryDownloadClient: vi.fn(),
}));

vi.mock("@ValenceClient/requests/fetchGiveUpRules", () => ({
  fetchGiveUpRules: () => Promise.resolve(GIVE_UP_DEFAULTS),
  changeGiveUpRules: vi.fn(),
}));

vi.mock("@ValenceClient/requests/fetchDownloadQueue", () => ({
  fetchDownloadQueue: () => fetchDownloadQueue(),
  pauseQueuedDownload: (id: string) => pauseQueuedDownload(id),
  resumeQueuedDownload: (id: string) => resumeQueuedDownload(id),
  removeQueuedDownload: (id: string, deleteData: boolean) => removeQueuedDownload(id, deleteData),
  fileQueuedDownload: (id: string, libraryId: string) => fileQueuedDownload(id, libraryId),
  watchDownloadQueue: (onQueue: (queue: DownloadQueue) => void) => {
    heard.onQueue = onQueue;

    return stopWatching;
  },
}));

const CLIENT: DownloadClient = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  name: "qBittorrent",
  kind: "qbittorrent",
  plugin: null,
  url: "http://qbittorrent:8080",
  username: "admin",
  hasPassword: true,
  hasApiKey: false,
  remotePath: "",
  localPath: "",
  categories: {
    movies: "valence-films",
    shows: "valence-series",
    music: "valence-music",
    books: "valence-books",
  },
  priority: 25,
  isEnabled: true,
  giveUpRules: {},
  createdAt: "2026-09-19T00:00:00.000Z",
  updatedAt: "2026-09-19T00:00:00.000Z",
};

const NZBGET: DownloadClient = {
  ...CLIENT,
  id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  name: "NZBGet",
  kind: "nzbget",
  url: "http://nzbget:6789",
};

const DOWNLOAD: QueuedDownload = {
  id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  clientId: CLIENT.id,
  clientName: "qBittorrent",
  protocol: "torrent",
  libraryKind: "movies",
  title: "Dune",
  indexerName: "Jackett",
  state: "downloading",
  phase: null,
  sharerQueue: null,
  canPause: true,
  problem: null,
  problemCode: null,
  progress: 0.5,
  sizeBytes: 1000,
  doneBytes: 500,
  downloadBytesPerSecond: 100,
  uploadBytesPerSecond: 5,
  secondsLeft: 30,
  seeds: 9,
  peers: 2,
  sentAt: "2026-09-19T00:00:00.000Z",
  finishedAt: null,
  filedInto: null,
  filingProblem: null,
  filingProblemCode: null,
  isForRequest: false,
  filing: null,
  filingProgress: null,
  wasPaused: false,
};

const QUEUE: DownloadQueue = {
  clients: [
    {
      id: CLIENT.id,
      name: "qBittorrent",
      kind: "qbittorrent",
      isEnabled: true,
      isReachable: true,
      problem: null,
      problemCode: null,
      downloadBytesPerSecond: 2 * 1024 ** 2,
      uploadBytesPerSecond: 1024,
      checkedAt: "2026-09-19T00:00:00.000Z",
    },
    {
      id: NZBGET.id,
      name: "NZBGet",
      kind: "nzbget",
      isEnabled: true,
      isReachable: true,
      problem: null,
      problemCode: null,
      downloadBytesPerSecond: 1024 ** 2,
      uploadBytesPerSecond: null,
      checkedAt: "2026-09-19T00:00:00.000Z",
    },
  ],
  downloads: [DOWNLOAD],
  checkedAt: "2026-09-19T00:00:00.000Z",
};

beforeEach(() => {
  fileQueuedDownload
    .mockReset()
    .mockResolvedValue({ value: null, refusal: { message: "Not yet" } });
  fetchLibraries.mockReset().mockResolvedValue([
    {
      id: "films",
      name: "Films",
      kind: "movies",
      path: "/media/Films",
      itemCount: 0,
      lastScannedAt: null,
      defaultAudioLanguage: null,
      filesAtOnce: null,
      takesRequests: true,
      requestProfileId: null,
      requestPath: null,
      keepsShowsTogether: true,
      higherProfileAsks: "ask",
      coverShape: "square",
    },
  ]);
  heard.onQueue = null;
  fetchArrApps.mockReset().mockResolvedValue([]);
  fetchArrQueue.mockReset().mockResolvedValue({ apps: [], items: [] });
  stopWatching.mockReset();
  fetchDownloadClients.mockReset().mockResolvedValue([CLIENT, NZBGET]);
  fetchDownloadQueue.mockReset().mockResolvedValue(QUEUE);
  changeDownloadClient.mockReset().mockResolvedValue({ value: CLIENT, refusal: null });
  removeDownloadClient.mockReset().mockResolvedValue(null);
  testDownloadClient.mockReset().mockResolvedValue({
    value: { isWorking: true, problem: null, problemCode: null, version: "v5" },
    refusal: null,
  });
  pauseQueuedDownload.mockReset().mockResolvedValue({ value: DOWNLOAD, refusal: null });
  resumeQueuedDownload.mockReset().mockResolvedValue({ value: DOWNLOAD, refusal: null });
  removeQueuedDownload.mockReset().mockResolvedValue(null);
});

/**
 * Chooses an action from a row's menu.
 */
const choose = async (user: ReturnType<typeof userEvent.setup>, row: string, item: RegExp) => {
  await user.click(await screen.findByRole("button", { name: `Actions for ${row}` }));
  await user.click(await screen.findByRole("menuitem", { name: item }));
};

describe("DownloadsPanel", () => {
  it("shows what the connected apps are downloading, once there are any", async () => {
    const user = userEvent.setup();
    const appId = "3f0e8a52-7b1c-4d2e-9f3a-5b6c7d8e9f01";

    fetchArrApps.mockResolvedValue([
      {
        id: appId,
        name: "Films app",
        kind: "radarr",
        url: "http://radarr:7878",
        hasApiKey: true,
        remotePath: "",
        localPath: "",
        isEnabled: true,
        isWorking: true,
        version: null,
        lastCheckedAt: null,
        lastProblem: null,
        lastProblemCode: null,
        createdAt: "2026-09-30T00:00:00.000Z",
        updatedAt: "2026-09-30T00:00:00.000Z",
      },
    ]);
    fetchArrQueue.mockResolvedValue({
      apps: [{ id: appId, name: "Films app", kind: "radarr", problem: null, problemCode: null }],
      items: [
        {
          id: 5,
          appId,
          title: "Arrival.2016.2160p",
          status: "downloading",
          progress: 0.25,
          sizeBytes: 4000,
          leftBytes: 3000,
          secondsLeft: 60,
          downloadClient: "qBittorrent",
          problem: null,
        },
      ],
    });

    renderInAnAddress(<DownloadsPanel />);

    expect(fetchArrQueue).not.toHaveBeenCalled();

    await user.click(await screen.findByRole("tab", { name: "Connected apps" }));

    expect(await screen.findByText("Arrival.2016.2160p")).toBeInTheDocument();
  });

  it("offers no tab for apps where none fetch anything", async () => {
    renderInAnAddress(<DownloadsPanel />);

    expect(await screen.findByText("Dune")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Connected apps" })).not.toBeInTheDocument();
  });

  it("shows the queue, and how fast everything is going altogether", async () => {
    renderInAnAddress(<DownloadsPanel />);

    expect(await screen.findByText("Dune")).toBeInTheDocument();
    expect(screen.getByText("↓ 3.0 MB/s").parentElement).toHaveTextContent(
      "↓ 3.0 MB/s · ↑ 1.0 KB/s",
    );
  });

  it("follows the queue live, and stops when it is left", async () => {
    const { unmount } = renderInAnAddress(<DownloadsPanel />);

    await screen.findByText("Dune");

    act(() => {
      heard.onQueue?.({ ...QUEUE, downloads: [{ ...DOWNLOAD, title: "Arrival", progress: 0.9 }] });
    });

    expect(await screen.findByText("Arrival")).toBeInTheDocument();
    expect(screen.queryByText("Dune")).not.toBeInTheDocument();

    unmount();

    expect(stopWatching).toHaveBeenCalled();
  });

  it("shows no total while no client answers", async () => {
    fetchDownloadQueue.mockResolvedValue({
      ...QUEUE,
      clients: QUEUE.clients.map((client) => ({ ...client, isReachable: false })),
    });

    renderInAnAddress(<DownloadsPanel />);

    await screen.findByText("Dune");

    expect(screen.queryByText(/MB\/s/)).not.toBeInTheDocument();
  });

  it("files a download into a library, saying why where it could not", async () => {
    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await screen.findByText("Dune");
    await waitFor(() => {
      expect(fetchLibraries).toHaveBeenCalled();
    });
    await choose(user, "Dune", /Import into Films/);

    await waitFor(() => {
      expect(fileQueuedDownload).toHaveBeenCalledWith(DOWNLOAD.id, "films");
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Not yet");
  });

  it("pauses and resumes a download, saying why where it could not", async () => {
    resumeQueuedDownload.mockResolvedValue({
      value: null,
      refusal: { message: "Couldn’t connect to qBittorrent" },
    });

    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await choose(user, "Dune", /Pause/);

    await waitFor(() => {
      expect(pauseQueuedDownload).toHaveBeenCalledWith(DOWNLOAD.id);
    });

    fetchDownloadQueue.mockResolvedValue({
      ...QUEUE,
      downloads: [{ ...DOWNLOAD, state: "paused" }],
    });
    await waitFor(() => {
      expect(fetchDownloadQueue).toHaveBeenCalledTimes(2);
    });
    act(() => {
      heard.onQueue?.({ ...QUEUE, downloads: [{ ...DOWNLOAD, state: "paused" }] });
    });

    await choose(user, "Dune", /Resume/);

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t connect to qBittorrent");
  });

  it("removes a download, deleting what it downloaded where asked", async () => {
    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await choose(user, "Dune", /Remove/);
    await user.click(await screen.findByRole("checkbox", { name: /Also delete downloaded files/ }));
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(removeQueuedDownload).toHaveBeenCalledWith(DOWNLOAD.id, true);
    });
  });

  it("offers no choice of files for a download NZBGet has finished", async () => {
    fetchDownloadQueue.mockResolvedValue({
      ...QUEUE,
      downloads: [{ ...DOWNLOAD, clientId: NZBGET.id, clientName: "NZBGet", state: "done" }],
    });

    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await choose(user, "Dune", /Remove/);

    expect(await screen.findByText(/NZBGet doesn’t delete finished downloads/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(removeQueuedDownload).not.toHaveBeenCalled();
  });

  it("lists the clients on their own tab, and tests one", async () => {
    testDownloadClient.mockResolvedValueOnce({
      value: { isWorking: false, problem: null, problemCode: null, version: null },
      refusal: null,
    });
    testDownloadClient.mockResolvedValueOnce({
      value: {
        isWorking: false,
        problem: verbatimMessage("refused the password"),
        problemCode: null,
        version: null,
      },
      refusal: null,
    });
    testDownloadClient.mockResolvedValueOnce({
      value: null,
      refusal: { message: "Requests are turned off." },
    });

    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await user.click(screen.getByRole("tab", { name: "Clients" }));

    expect(await screen.findByText("http://qbittorrent:8080")).toBeInTheDocument();

    await choose(user, "qBittorrent", /Test/);

    expect(await screen.findByRole("alert")).toHaveTextContent("qBittorrent: no response");

    await choose(user, "qBittorrent", /Test/);

    expect(await screen.findByText("qBittorrent: refused the password")).toBeInTheDocument();

    await choose(user, "qBittorrent", /Test/);

    expect(await screen.findByText("Requests are turned off.")).toBeInTheDocument();
  });

  it("switches a client off, and says why where it could not", async () => {
    changeDownloadClient.mockResolvedValueOnce({ value: null, refusal: { message: "No." } });

    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await user.click(screen.getByRole("tab", { name: "Clients" }));
    await choose(user, "qBittorrent", /Disable/);

    expect(changeDownloadClient).toHaveBeenCalledWith(CLIENT.id, { isEnabled: false });
    expect(await screen.findByRole("alert")).toHaveTextContent("No.");
  });

  it("removes a client once that is confirmed, saying why where it could not", async () => {
    removeDownloadClient.mockResolvedValueOnce({ message: "The service could not be heard." });

    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await user.click(screen.getByRole("tab", { name: "Clients" }));
    await choose(user, "qBittorrent", /Remove/);

    expect(await screen.findByText("Remove qBittorrent?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(removeDownloadClient).toHaveBeenCalledWith(CLIENT.id);
    expect(await screen.findByRole("alert")).toHaveTextContent("The service could not be heard.");
  });

  it("keeps a client its removal was cancelled for", async () => {
    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await user.click(screen.getByRole("tab", { name: "Clients" }));
    await choose(user, "qBittorrent", /Remove/);
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(removeDownloadClient).not.toHaveBeenCalled();
  });

  it("opens the client dialog to add one, or to change one", async () => {
    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await user.click(screen.getByRole("tab", { name: "Clients" }));
    await user.click(screen.getByRole("button", { name: "Add a download client" }));

    expect(
      await screen.findByRole("heading", { name: "Add a download client" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("tab", { name: "Clients" }));
    await choose(user, "qBittorrent", /Change/);

    expect(await screen.findByText("Edit qBittorrent")).toBeInTheDocument();
  });

  it("says it could not read the queue or the clients, and tries again", async () => {
    fetchDownloadQueue.mockRejectedValue(new Error("offline"));
    fetchDownloadClients.mockRejectedValue(new Error("offline"));

    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await user.click(await screen.findByRole("button", { name: /try again/i }));

    expect(fetchDownloadQueue).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole("tab", { name: "Clients" }));
    await user.click(await screen.findByRole("button", { name: /try again/i }));

    expect(fetchDownloadClients).toHaveBeenCalledTimes(2);
  });

  it("says it is reading while nothing has arrived yet", async () => {
    fetchDownloadQueue.mockReturnValue(new Promise(() => undefined));
    fetchDownloadClients.mockReturnValue(new Promise(() => undefined));

    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    expect(screen.getByRole("status", { name: "Loading downloads" })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Clients" }));

    expect(
      await screen.findByRole("status", { name: "Loading download clients" }),
    ).toBeInTheDocument();
  });

  it("says when a download is given up on under its own tab", async () => {
    const user = userEvent.setup();

    renderInAnAddress(<DownloadsPanel />);

    await user.click(screen.getByRole("tab", { name: "Rules" }));

    expect(await screen.findByRole("combobox", { name: /Stalled/ })).toHaveTextContent("Six hours");
  });

  it("sets a display name so devtools can identify it", () => {
    expect(DownloadsPanel.displayName).toBe("DownloadsPanel");
  });
});
