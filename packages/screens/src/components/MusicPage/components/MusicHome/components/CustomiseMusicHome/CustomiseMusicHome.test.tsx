import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { CustomiseMusicHome } from "@ValenceScreens/components/MusicPage/components/MusicHome/components/CustomiseMusicHome/CustomiseMusicHome";

const CHOSEN = {
  country: null,
  homeCountry: "GB",
  order: [],
  hidden: ["recents"],
  hero: null,
  heroLeavesOutRequests: true,
  blockedArtists: [],
  blockedGenres: [],
};

const opened = () => {
  const answer = answerMusicRequests({ "/api/music/preferences": CHOSEN });
  const requests = vi.fn((input: string | URL | Request, _init?: RequestInit) => answer(input));

  vi.stubGlobal("fetch", requests);
  renderInAnAddress(<CustomiseMusicHome isOpen onClose={vi.fn()} />);

  return requests;
};

const patched = (requests: ReturnType<typeof opened>) =>
  requests.mock.calls.flatMap(([, init]) =>
    init?.method === "PATCH" && typeof init.body === "string" ? [init.body] : [],
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CustomiseMusicHome", () => {
  it("lists the sections shown, and sets those hidden apart", async () => {
    opened();

    const hidden = await screen.findByRole("table", { name: "Hidden" });

    expect(within(hidden).getByText("Recents")).toBeInTheDocument();
    expect(
      within(screen.getByRole("table", { name: "Sections" })).getByText("Quick picks"),
    ).toBeInTheDocument();
  });

  it("hides a section, keeping the order as it stands", async () => {
    const requests = opened();

    await screen.findByRole("table", { name: "Hidden" });
    await userEvent.click(screen.getByRole("switch", { name: "Show Quick picks" }));

    expect(patched(requests)[0]).toContain('"hidden":["recents","quickPicks"]');
  });

  it("lets every section shown be moved into its place, and no hidden one", async () => {
    opened();

    const shown = await screen.findByRole("table", { name: "Sections" });
    const hidden = await screen.findByRole("table", { name: "Hidden" });

    expect(within(shown).getAllByRole("button", { name: /Move / }).length).toBeGreaterThan(1);
    expect(within(hidden).queryByRole("button", { name: /Move / })).not.toBeInTheDocument();
  });

  it("puts everything back as it was at first", async () => {
    const requests = opened();

    await userEvent.click(await screen.findByRole("button", { name: "Reset" }));

    expect(patched(requests)[0]).toBe(
      '{"order":[],"hidden":[],"hero":null,"heroLeavesOutRequests":true}',
    );
  });
});
