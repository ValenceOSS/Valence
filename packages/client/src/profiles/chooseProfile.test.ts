import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { chooseProfile } from "@ValenceClient/profiles/chooseProfile";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const fetchMock = vi.fn<FetchLike>();

const PROFILE: ViewerProfile = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Kid",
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

const COULD_NOT = "Couldn’t do that. Try again in a moment.";

const refuseWith = (
  status: number,
  body: { error: string; code?: string; needs?: "pin" | "newPin" | "newPinWithPassword" },
) => {
  fetchMock.mockResolvedValue(Response.json(body, { status }));
};

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json(PROFILE));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("chooseProfile", () => {
  it("chooses the profile, sending no proof where none was given", async () => {
    await expect(chooseProfile(PROFILE.id)).resolves.toEqual({ kind: "chosen", profile: PROFILE });
    expect(fetchMock).toHaveBeenCalledWith(`/api/profiles/${PROFILE.id}/choose`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"understands":["pin","newPin","newPinWithPassword"]}',
    });
  });

  it("sends the PIN, a new PIN or the password it was given", async () => {
    await chooseProfile("kid", { pin: "1234" });
    await chooseProfile("kid", { password: "secret", newPin: "4321" });

    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
      '{"pin":"1234","understands":["pin","newPin","newPinWithPassword"]}',
    );
    expect(fetchMock.mock.calls[1]?.[1]?.body).toBe(
      '{"password":"secret","newPin":"4321","understands":["pin","newPin","newPinWithPassword"]}',
    );
  });

  it("asks only to check the choice where it is told to", async () => {
    await chooseProfile("kid", { pin: "1234" }, true);

    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
      '{"pin":"1234","understands":["pin","newPin","newPinWithPassword"],"isOnlyChecking":true}',
    );
  });

  it("keeps a profile’s id from reaching past its own place in the address", async () => {
    await chooseProfile("a/b");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/profiles/a%2Fb/choose");
  });

  it("refuses where the chosen profile does not come back as one", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "not a profile" }));

    await expect(chooseProfile("kid")).resolves.toEqual({ kind: "refused", reason: COULD_NOT });
  });

  it("asks for the PIN without calling it wrong where none was given yet", async () => {
    refuseWith(403, { error: "That PIN isn’t right.", needs: "pin" });

    await expect(chooseProfile("kid")).resolves.toEqual({ kind: "needsPin", reason: null });
  });

  it("asks for the PIN again, saying why, where a wrong one was given", async () => {
    refuseWith(403, { error: "That PIN isn’t right.", needs: "pin" });

    await expect(chooseProfile("kid", { pin: "0000" })).resolves.toEqual({
      kind: "needsPin",
      reason: "That PIN isn’t right.",
    });
  });

  it("asks for the PIN again, saying why, where a wrong password was given", async () => {
    refuseWith(403, { error: "That password isn’t right.", needs: "pin" });

    await expect(chooseProfile("kid", { password: "wrong", newPin: "1234" })).resolves.toEqual({
      kind: "needsPin",
      reason: "That password isn’t right.",
    });
  });

  it("asks the owner to choose a new PIN, saying why", async () => {
    refuseWith(403, { error: "Choose a PIN for this profile.", needs: "newPin" });

    await expect(chooseProfile("kid")).resolves.toEqual({
      kind: "needsNewPin",
      reason: "Choose a PIN for this profile.",
    });
  });

  it("asks for a new PIN where a server that does not say what it needs asks for one in so many words", async () => {
    refuseWith(403, { error: "Choose a new PIN.", code: "error.profiles.chooseANewPin" });

    await expect(chooseProfile("child", { password: "secret" }, true)).resolves.toEqual({
      kind: "needsNewPin",
      reason: "Choose a new PIN.",
    });
  });

  it("asks for a new PIN where a server wants one of four digits", async () => {
    refuseWith(400, {
      error: "Choose a PIN of four digits.",
      code: "error.profiles.chooseAFourDigitPin",
    });

    await expect(chooseProfile("child", { password: "secret", newPin: "123456" })).resolves.toEqual(
      { kind: "needsNewPin", reason: "Choose a PIN of four digits." },
    );
  });

  it("refuses where a refusal names some other code", async () => {
    refuseWith(403, { error: "That password isn’t right.", code: "error.profiles.wrongPassword" });

    await expect(chooseProfile("child", { password: "wrong" }, true)).resolves.toEqual({
      kind: "refused",
      reason: "That password isn’t right.",
    });
  });

  it("asks for the account’s password and a new PIN, saying why, where the profile needs a PIN", async () => {
    refuseWith(403, { error: "This profile needs a PIN.", needs: "newPinWithPassword" });

    await expect(chooseProfile("grown-up")).resolves.toEqual({
      kind: "needsPassword",
      reason: "This profile needs a PIN.",
    });
  });

  it("asks somebody to wait where they tried too often, whatever else the server needs", async () => {
    refuseWith(429, { error: "Too many tries. Wait a minute.", needs: "pin" });

    await expect(chooseProfile("kid", { pin: "0000" })).resolves.toEqual({
      kind: "waiting",
      reason: "Too many tries. Wait a minute.",
    });
  });

  it("asks somebody to wait where the server gives no reason", async () => {
    fetchMock.mockResolvedValue(new Response("slow down", { status: 429 }));

    await expect(chooseProfile("kid")).resolves.toEqual({ kind: "waiting", reason: COULD_NOT });
  });

  it("refuses in the server’s own words where it needs nothing more", async () => {
    refuseWith(404, { error: "There is no such profile." });

    await expect(chooseProfile("kid")).resolves.toEqual({
      kind: "refused",
      reason: "There is no such profile.",
    });
  });

  it("refuses where the refusal gives no reason", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));

    await expect(chooseProfile("kid")).resolves.toEqual({ kind: "refused", reason: COULD_NOT });
  });

  it("refuses where the server cannot be reached, rather than throwing", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(chooseProfile("kid")).resolves.toEqual({
      kind: "refused",
      reason: "Couldn’t reach the Valence server. Check your connection and try again.",
    });
  });
});
