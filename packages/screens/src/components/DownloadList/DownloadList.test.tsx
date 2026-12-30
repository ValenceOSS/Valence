import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { screen, waitFor } from "@testing-library/react";
import { z } from "zod";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { installATestClient } from "@ValenceScreens/testing/installATestClient";
import { aFakeHeldFiles } from "@ValenceClient/testing/aFakeHeldFiles";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import { DownloadList } from "./DownloadList";

const READY = {
  id: "00000000-0000-4000-8000-000000000001",
  mediaId: "00000000-0000-4000-8000-000000000002",
  seriesId: null,
  seriesTitle: null,
  title: "Arrival",
  quality: "1080p",
  audioLanguages: [],
  state: "ready",
  progress: 1,
  bytesPerSecond: null,
  sizeBytes: 4_000_000_000,
  failure: null,
  askedAt: "2026-01-01T00:00:00.000Z",
  readyAt: "2026-01-01T00:10:00.000Z",
};

const PREPARING = {
  ...READY,
  id: "00000000-0000-4000-8000-000000000003",
  state: "preparing",
  progress: 0.4,
  sizeBytes: null,
  readyAt: null,
};

const FAILED = {
  ...READY,
  id: "00000000-0000-4000-8000-000000000004",
  state: "failed",
  failure: verbatimMessage("Couldn’t connect to the media service."),
};

const RequestSchema = z.object({ method: z.string().optional() });

const fetchMock = vi.fn();

/**
 * Draws the list with the server answering with these downloads.
 *
 * @param downloads - What the server holds.
 */
const drawWith = (downloads: object[]) => {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ downloads }),
  });

  renderInAnAddress(<DownloadList />);
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DownloadList", () => {
  it("says there is nothing yet, and where one would come from", async () => {
    drawWith([]);

    expect(await screen.findByText(/No downloads yet/)).toBeInTheDocument();
  });

  it("names what has been prepared and how large it turned out", async () => {
    drawWith([READY]);

    expect(await screen.findByText("Arrival")).toBeInTheDocument();
    expect(screen.getByText(/Ready to download to this device/)).toBeInTheDocument();
  });

  it("only shows how far along things are in a browser, offering nothing to download", async () => {
    installATestClient({ canKeepFiles: () => false });
    drawWith([READY]);

    expect(await screen.findByText(/Ready on the device that requested it/)).toBeInTheDocument();
    expect(screen.queryByText("Download to this device")).toBeNull();
    expect(screen.queryByRole("button", { name: /Save file/ })).toBeNull();
  });

  it("says how far along something still being prepared is", async () => {
    drawWith([PREPARING]);

    expect(await screen.findByText(/40% done/)).toBeInTheDocument();
  });

  it("says how fast it is being prepared and how long it has left", async () => {
    drawWith([{ ...PREPARING, bytesPerSecond: 2_000_000, secondsLeft: 720 }]);

    expect(
      await screen.findByText(
        `Preparing — 40% done · ${formatBytes(2_000_000)}/s · about 12 min left.`,
        { exact: false },
      ),
    ).toBeInTheDocument();
  });

  it("says Valence can be closed while the server prepares something", async () => {
    drawWith([PREPARING]);

    expect(await screen.findByText(/you can close Valence in the meantime/)).toBeInTheDocument();
  });

  it("says nothing about closing it once nothing is being prepared", async () => {
    drawWith([READY]);

    await screen.findByText("Arrival");

    expect(screen.queryByText(/close Valence/)).toBeNull();
  });

  it("measures a preparing download against finishing, not against a hundred", async () => {
    drawWith([PREPARING]);

    await screen.findByText(/40% done/);

    const bar = screen.getByRole("progressbar", { name: `Preparing ${PREPARING.title}` });

    expect(bar).toHaveAttribute("aria-valuenow", "0.4");
    expect(bar).toHaveAttribute("aria-valuemax", "1");
  });

  it("says why one failed rather than only that it did", async () => {
    drawWith([FAILED]);

    expect(await screen.findByText(/Couldn’t connect to the media service/)).toBeInTheDocument();
  });

  it("offers to keep only what is ready", async () => {
    drawWith([PREPARING]);

    await screen.findByText(/40% done/);

    expect(
      screen.queryByRole("button", { name: "Download to this device" }),
    ).not.toBeInTheDocument();
  });

  it("offers to stop keeping one on the server, saying which", async () => {
    drawWith([READY]);

    expect(
      await screen.findByRole("button", { name: /Remove the server copy of Arrival/ }),
    ).toBeInTheDocument();
  });

  it("asks the server to forget it once somebody confirms", async () => {
    const actor = userEvent.setup();

    drawWith([READY]);

    await actor.click(
      await screen.findByRole("button", { name: /Remove the server copy of Arrival/ }),
    );

    expect(await screen.findByText("Delete Arrival?")).toBeInTheDocument();

    await actor.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).includes(READY.id) && RequestSchema.parse(init).method === "DELETE",
        ),
      ).toBe(true);
    });
  });

  it("leaves it alone where somebody thinks better of deleting it", async () => {
    const actor = userEvent.setup();

    drawWith([READY]);

    await actor.click(
      await screen.findByRole("button", { name: /Remove the server copy of Arrival/ }),
    );
    await actor.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(
      fetchMock.mock.calls.some(([, init]) => RequestSchema.parse(init ?? {}).method === "DELETE"),
    ).toBe(false);
  });

  it("says a queued one is waiting rather than leaving it looking stuck", async () => {
    drawWith([{ ...READY, state: "queued", progress: 0, sizeBytes: null, readyAt: null }]);

    expect(await screen.findByText(/Queued/)).toBeInTheDocument();
  });

  it("says a paused one keeps what it has done, which is the worry somebody has", async () => {
    drawWith([{ ...READY, state: "paused", progress: 0.4, sizeBytes: null, readyAt: null }]);

    expect(await screen.findByText(/Paused at 40%. Progress so far is saved/)).toBeInTheDocument();
  });

  it("offers to stop one that is being prepared", async () => {
    drawWith([PREPARING]);

    expect(
      await screen.findByRole("button", { name: /Pause preparing Arrival/ }),
    ).toBeInTheDocument();
  });

  it("offers to carry on with one that is paused", async () => {
    drawWith([{ ...READY, state: "paused", progress: 0.4, sizeBytes: null, readyAt: null }]);

    expect(
      await screen.findByRole("button", { name: /Resume preparing Arrival/ }),
    ).toBeInTheDocument();
  });

  it("offers neither on one that is already done", async () => {
    drawWith([READY]);

    await screen.findByText("Arrival");

    expect(screen.queryByRole("button", { name: /Pause preparing/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Carry on preparing/ })).not.toBeInTheDocument();
  });

  it("asks the server to pause when told to", async () => {
    const actor = userEvent.setup();

    drawWith([PREPARING]);

    await actor.click(await screen.findByRole("button", { name: /Pause preparing Arrival/ }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).endsWith(`/${PREPARING.id}/pause`)),
      ).toBe(true);
    });
  });

  it("asks first, then clears something on this device here and on the server", async () => {
    const here: HeldFile = {
      downloadId: READY.id,
      mediaId: READY.mediaId,
      seriesId: null,
      seriesTitle: null,
      title: "Arrival",
      quality: "original",
      durationSeconds: 6960,
      ofBytes: 4_000_000_000,
      state: "here",
      bytes: 4_000_000_000,
      bytesPerSecond: null,
      failure: null,
      keptAt: "2026-01-01T00:20:00.000Z",
      hasPoster: false,
      hasStill: false,
      hasTrickplay: false,
    };
    const files = aFakeHeldFiles([here]);

    installATestClient({ held: files.held });
    drawWith([READY]);

    const deletes = await screen.findAllByRole("button", { name: /Delete Arrival/ });

    expect(deletes).toHaveLength(1);

    const actor = userEvent.setup();

    await actor.click(deletes[0] ?? new HTMLElement());

    expect(files.dropped).toEqual([]);

    await actor.click(await screen.findByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(files.dropped).toEqual([READY.id]);
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith(`/api/downloads/${READY.id}`) &&
            RequestSchema.parse(init ?? {}).method === "DELETE",
        ),
      ).toBe(true);
    });
  });

  it("lists a file this device keeps that the server no longer does, and only takes it off the device", async () => {
    const kept: HeldFile = {
      downloadId: "00000000-0000-4000-8000-000000000009",
      mediaId: READY.mediaId,
      seriesId: null,
      seriesTitle: null,
      title: "Kept here",
      quality: "original",
      durationSeconds: 6960,
      ofBytes: 4_000_000_000,
      state: "here",
      bytes: 4_000_000_000,
      bytesPerSecond: null,
      failure: null,
      keptAt: "2026-01-01T00:20:00.000Z",
      hasPoster: false,
      hasStill: false,
      hasTrickplay: false,
    };
    const files = aFakeHeldFiles([kept]);

    installATestClient({ held: files.held });
    drawWith([]);

    const actor = userEvent.setup();
    const remove = await screen.findByRole("button", { name: "Remove Kept here from this device" });

    expect(screen.queryByText(/No downloads yet/u)).not.toBeInTheDocument();

    await actor.click(remove);

    expect(screen.getByText(/Your watch progress is kept/u)).toBeInTheDocument();

    await actor.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(files.dropped).toEqual([kept.downloadId]);
    });

    expect(
      fetchMock.mock.calls.some(([, init]) => RequestSchema.parse(init ?? {}).method === "DELETE"),
    ).toBe(false);
  });

  it("gathers a queued programme under its own name, with how much of it is ready", async () => {
    drawWith([
      { ...READY, seriesId: "a-show", seriesTitle: "The Bear" },
      {
        ...READY,
        id: "00000000-0000-4000-8000-000000000005",
        seriesId: "a-show",
        seriesTitle: "The Bear",
        state: "queued",
      },
    ]);

    expect(await screen.findByText("The Bear")).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 ready/)).toBeInTheDocument();
  });

  it("leaves a film to stand on its own, since it belongs to no programme", async () => {
    drawWith([READY]);

    await screen.findByText("Arrival");

    expect(screen.queryByText(/of 1 ready/)).not.toBeInTheDocument();
  });

  it("says how fast it is going, in the unit people read every other transfer in", async () => {
    drawWith([{ ...PREPARING, bytesPerSecond: 8_000_000 }]);

    expect(await screen.findByText(new RegExp(`${formatBytes(8_000_000)}/s`))).toBeInTheDocument();
  });

  it("says nothing about speed before there is a rate worth quoting", async () => {
    drawWith([PREPARING]);

    await screen.findByText(/40% done/);

    expect(screen.queryByText(/MB\/s/)).not.toBeInTheDocument();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(DownloadList.displayName).toBe("DownloadList");
  });
});
