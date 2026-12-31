import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { checkThePassword } from "@ValenceClient/profiles/checkThePassword";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const fetchMock = vi.fn<FetchLike>();

const PROFILE: ViewerProfile = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Sam",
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
  isOwner: false,
  hasPin: true,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json(PROFILE));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("checkThePassword", () => {
  it("only checks the password, choosing nobody", async () => {
    await checkThePassword(PROFILE.id, "secret");

    expect(fetchMock).toHaveBeenCalledWith(`/api/profiles/${PROFILE.id}/choose`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"password":"secret","understands":["pin","newPin","newPinWithPassword"],"isOnlyChecking":true}',
    });
  });

  it("says nothing where the password is right", async () => {
    await expect(checkThePassword(PROFILE.id, "secret")).resolves.toBeNull();
  });

  it("says nothing where the server asks for the new PIN to go with the password", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "Choose a new PIN.", needs: "newPin" }, { status: 403 }),
    );

    await expect(checkThePassword(PROFILE.id, "secret")).resolves.toBeNull();
  });

  it("says nothing where a server too old to check the password alone asks for a new PIN", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { error: "Choose a new PIN.", code: "error.profiles.chooseANewPin" },
        { status: 400 },
      ),
    );

    await expect(checkThePassword(PROFILE.id, "secret")).resolves.toBeNull();
  });

  it("says why where the password is wrong", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "That password isn’t right.", needs: "pin" }, { status: 403 }),
    );

    await expect(checkThePassword(PROFILE.id, "wrong")).resolves.toBe("That password isn’t right.");
  });

  it("says why where somebody must wait", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "Too many tries. Wait a minute." }, { status: 429 }),
    );

    await expect(checkThePassword(PROFILE.id, "secret")).resolves.toBe(
      "Too many tries. Wait a minute.",
    );
  });

  it("says why where the server cannot be reached", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(checkThePassword(PROFILE.id, "secret")).resolves.toBe(
      "Couldn’t reach the Valence server. Check your connection and try again.",
    );
  });
});
