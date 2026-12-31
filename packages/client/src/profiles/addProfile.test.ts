import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { addProfile } from "@ValenceClient/profiles/addProfile";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const fetchMock = vi.fn<FetchLike>();

const MADE = aViewerProfile({
  id: "00000000-0000-4000-8000-000000000009",
  name: "Mum",
  colour: "#3ac47d",
  isOwner: false,
});

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json(MADE, { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("addProfile", () => {
  it("adds the profile to the account’s own, as json, and answers with what was made", async () => {
    await expect(addProfile({ name: "Mum", colour: "#3ac47d" })).resolves.toEqual({
      added: MADE,
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/profiles", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"name":"Mum","colour":"#3ac47d"}',
    });
  });

  it("adds it to another account through the admin area", async () => {
    await addProfile({ name: "Mum", colour: "#3ac47d", accountId: "acc-1" });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/accounts/acc-1/profiles");
  });

  it("says why the server refused, in its own words", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "An account can hold 6 profiles." }, { status: 409 }),
    );

    await expect(addProfile({ name: "Mum", colour: "#3ac47d" })).resolves.toEqual({
      refused: "An account can hold 6 profiles.",
    });
  });

  it("says Valence could not be reached where nothing answered", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));

    await expect(addProfile({ name: "Mum", colour: "#3ac47d" })).resolves.toEqual({
      refused: "Couldn’t reach the Valence server. Check your connection and try again.",
    });
  });

  it("says it could not be done where the answer is not a profile", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "nope" }, { status: 201 }));

    await expect(addProfile({ name: "Mum", colour: "#3ac47d" })).resolves.toEqual({
      refused: "Couldn’t do that. Try again in a moment.",
    });
  });
});
