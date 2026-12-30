import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { FaceEditor } from "./FaceEditor";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const PROFILE: ViewerProfile = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Marques",
  colour: "#3a8ee8",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const START = { avatar: PROFILE.avatar, photo: null, colour: PROFILE.colour };

const PHOTO_PROFILE: ViewerProfile = {
  ...PROFILE,
  avatar: {
    kind: "photo",
    isVideo: false,
    frame: { zoom: 1, x: 0, y: 0 },
    hasFramedPicture: false,
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FaceEditor", () => {
  it("opens on where the picture comes from, with nothing to use yet", () => {
    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={vi.fn()} />,
    );

    expect(screen.getByRole("heading", { name: "Select an image" })).toBeInTheDocument();
    expect(screen.getByLabelText("Upload image")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Draw an avatar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Use a letter" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit current picture" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use this picture" })).not.toBeInTheDocument();
  });

  it("offers GIFs only once the server says they are on", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json({ isOn: true, categories: [] }))),
    );

    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={vi.fn()} />,
    );

    expect(await screen.findByRole("button", { name: "Choose GIF" })).toBeInTheDocument();
  });

  it("offers framing the picture they have again", () => {
    renderInAnAddress(
      <FaceEditor
        isOpen
        onClose={vi.fn()}
        profile={PHOTO_PROFILE}
        start={{ ...START, avatar: PHOTO_PROFILE.avatar }}
        onUse={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Edit current picture" })).toBeInTheDocument();
  });

  it("hands over the letter face it was changed to", async () => {
    const onUse = vi.fn();

    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={onUse} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Use a letter" }));

    expect(await screen.findByRole("radio", { name: "Plus Jakarta Sans" })).toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "Manrope" }));
    await userEvent.click(screen.getByRole("button", { name: "Use this picture" }));

    await waitFor(() => {
      expect(onUse).toHaveBeenCalledWith({
        avatar: { kind: "initial", font: "manrope" },
        photo: null,
        colour: PROFILE.colour,
      });
    });
  });

  it("forgets what was done to it when it was put away without using it", async () => {
    const editor = (isOpen: boolean) => (
      <FaceEditor
        isOpen={isOpen}
        onClose={vi.fn()}
        profile={PROFILE}
        start={START}
        onUse={vi.fn()}
      />
    );
    const drawn = renderInAnAddress(editor(true));

    await userEvent.click(screen.getByRole("button", { name: "Use a letter" }));
    await userEvent.click(await screen.findByRole("radio", { name: "Manrope" }));
    drawn.rerender(editor(false));
    drawn.rerender(editor(true));

    expect(await screen.findByRole("heading", { name: "Select an image" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Use a letter" }));

    expect(await screen.findByRole("radio", { name: "Plus Jakarta Sans" })).toBeChecked();
  });

  it("goes back to where the picture comes from", async () => {
    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Draw an avatar" }));
    await userEvent.click(await screen.findByRole("button", { name: "Back" }));

    expect(await screen.findByRole("heading", { name: "Select an image" })).toBeInTheDocument();
  });

  it("offers a surprise for a drawn or letter face", async () => {
    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Use a letter" }));
    await userEvent.click(await screen.findByRole("button", { name: "Surprise me" }));

    expect(screen.getAllByRole("radio", { checked: true }).length).toBeGreaterThan(0);
  });

  it("is put away without using anything", async () => {
    const onClose = vi.fn();
    const onUse = vi.fn();

    renderInAnAddress(
      <FaceEditor isOpen onClose={onClose} profile={PROFILE} start={START} onUse={onUse} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
    expect(onUse).not.toHaveBeenCalled();
  });
});
