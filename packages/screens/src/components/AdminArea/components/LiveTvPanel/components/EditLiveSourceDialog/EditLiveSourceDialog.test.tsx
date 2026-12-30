import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EditLiveSourceDialog } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/EditLiveSourceDialog/EditLiveSourceDialog";
import { XTREAM_USER_AGENTS } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamUserAgentField/XTREAM_USER_AGENTS";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import type { LiveSource } from "@ValenceContracts/schemas/LiveTv";

const changeLiveSource = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/live/changeLiveSource", () => ({ changeLiveSource }));

const SOURCE: LiveSource = {
  id: "6b1f0000-0000-4000-8000-000000000001",
  name: "Aerial",
  kind: "tuner",
  address: "http://192.168.1.20",
  guideUrl: null,
  logoUrl: null,
  hasPicture: false,
  channelCount: 12,
  refreshedAt: null,
  problem: null,
  username: null,
  categoryIds: null,
  account: null,
  userAgent: null,
  streamFormat: null,
};

const PLAYLIST_FILE: LiveSource = { ...SOURCE, kind: "playlistFile", address: null };

const XTREAM: LiveSource = {
  ...SOURCE,
  name: "Provider",
  kind: "xtream",
  address: "http://line.example.com",
  username: "someone",
  categoryIds: ["1"],
  account: { status: "active", expiresAt: null, maxConnections: 2, activeConnections: null },
  streamFormat: "ts",
};

const drawn = (source: LiveSource) => {
  const onClose = vi.fn();
  const onChanged = vi.fn();

  const cache = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });

  cache.setQueryData(aboutQueries.server().queryKey, { version: "1.4.0", features: [] });

  render(
    <QueryClientProvider client={cache}>
      <EditLiveSourceDialog source={source} onClose={onClose} onChanged={onChanged} />
    </QueryClientProvider>,
  );

  return { onClose, onChanged };
};

describe("EditLiveSourceDialog", () => {
  beforeEach(() => {
    changeLiveSource.mockReset();
  });

  it("labels the address by what the source reads", () => {
    drawn(SOURCE);

    expect(screen.getByRole("textbox", { name: "Tuner address" })).toHaveValue(
      "http://192.168.1.20",
    );
  });

  it("sends only the name when only the name changes", async () => {
    changeLiveSource.mockResolvedValue({
      value: { ...SOURCE, name: "Loft aerial" },
      refusal: null,
    });
    const { onChanged, onClose } = drawn(SOURCE);

    await userEvent.clear(screen.getByRole("textbox", { name: "Name" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Loft aerial", {
      delay: null,
    });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalled();
    });
    expect(changeLiveSource).toHaveBeenCalledWith(SOURCE.id, { name: "Loft aerial" });
    expect(onClose).toHaveBeenCalled();
  });

  it("closes without sending when nothing changed", async () => {
    const { onClose } = drawn(SOURCE);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(changeLiveSource).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("asks for an address rather than clearing it", async () => {
    drawn(SOURCE);

    await userEvent.clear(screen.getByRole("textbox", { name: "Tuner address" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Give it an address.");
    expect(changeLiveSource).not.toHaveBeenCalled();
  });

  it("says why the server refused", async () => {
    changeLiveSource.mockResolvedValue({ value: null, refusal: { message: "No such tuner." } });
    const { onChanged } = drawn(SOURCE);

    await userEvent.type(screen.getByRole("textbox", { name: "Tuner address" }), "0", {
      delay: null,
    });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No such tuner.");
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("offers a new file instead of an address for an uploaded playlist", () => {
    drawn(PLAYLIST_FILE);

    expect(screen.queryByRole("textbox", { name: /address/ })).not.toBeInTheDocument();
    expect(screen.getByText("Its channels are read again from the new file.")).toBeInTheDocument();
  });

  it("shows an Xtream source’s username, never its password, and keeps the password left empty", async () => {
    changeLiveSource.mockResolvedValue({ value: XTREAM, refusal: null });
    drawn(XTREAM);

    expect(screen.getByRole("textbox", { name: "Username" })).toHaveValue("someone");
    expect(screen.getByLabelText("Password")).toHaveValue("");

    await userEvent.clear(screen.getByRole("textbox", { name: "Username" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Username" }), "another", {
      delay: null,
    });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changeLiveSource).toHaveBeenCalledWith(XTREAM.id, { username: "another" });
    });
  });

  it("sends a new password once one is typed", async () => {
    changeLiveSource.mockResolvedValue({ value: XTREAM, refusal: null });
    drawn(XTREAM);

    await userEvent.type(screen.getByLabelText("Password"), "new secret", { delay: null });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changeLiveSource).toHaveBeenCalledWith(XTREAM.id, { password: "new secret" });
    });
  });

  it("sends VLC’s user agent and the other stream format once they are chosen", async () => {
    changeLiveSource.mockResolvedValue({ value: XTREAM, refusal: null });
    drawn(XTREAM);

    expect(screen.getByRole("combobox", { name: "User agent" })).toHaveTextContent("Valence/1.4.0");

    await userEvent.click(screen.getByRole("combobox", { name: "User agent" }));
    expect(await screen.findByText(XTREAM_USER_AGENTS.vlc)).toBeInTheDocument();

    await userEvent.click(
      await screen.findByRole("option", { name: "VLC VLC/3.0.24 LibVLC/3.0.24" }),
    );

    expect(screen.getByRole("combobox", { name: "User agent" })).toHaveTextContent(
      XTREAM_USER_AGENTS.vlc,
    );

    await userEvent.click(screen.getByRole("button", { name: "HLS" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changeLiveSource).toHaveBeenCalledWith(XTREAM.id, {
        userAgent: XTREAM_USER_AGENTS.vlc,
        streamFormat: "hls",
      });
    });
  });

  it("sends a user agent typed in once Custom is chosen", async () => {
    changeLiveSource.mockResolvedValue({ value: XTREAM, refusal: null });
    drawn(XTREAM);

    expect(screen.queryByLabelText("User agent to send")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("combobox", { name: "User agent" }));
    await userEvent.click(await screen.findByRole("option", { name: "Custom" }));
    await userEvent.type(screen.getByLabelText("User agent to send"), "SomePlayer/1.0", {
      delay: null,
    });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changeLiveSource).toHaveBeenCalledWith(XTREAM.id, { userAgent: "SomePlayer/1.0" });
    });
  });

  it("shows a user agent of the source’s own as Custom, and goes back to Valence’s", async () => {
    changeLiveSource.mockResolvedValue({ value: XTREAM, refusal: null });
    drawn({ ...XTREAM, userAgent: "SomePlayer/1.0" });

    expect(screen.getByLabelText("User agent to send")).toHaveValue("SomePlayer/1.0");

    await userEvent.click(screen.getByRole("combobox", { name: "User agent" }));
    await userEvent.click(await screen.findByRole("option", { name: "Valence Valence/1.4.0" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changeLiveSource).toHaveBeenCalledWith(XTREAM.id, { userAgent: null });
    });
  });

  it("offers no user agent or stream format for a source that is not Xtream", () => {
    drawn(SOURCE);

    expect(screen.queryByLabelText("User agent")).not.toBeInTheDocument();
  });
});
