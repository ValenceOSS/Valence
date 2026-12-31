import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendCorrection } from "@ValenceClient/admin/sendCorrection";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

type Answer = { ok: boolean; status: number; json: () => Promise<JsonValue> };

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Answer>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendCorrection", () => {
  it("sends what is chosen and says nothing where it was taken", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });

    await expect(sendCorrection("/api/thing", "POST", { chosen: 1 })).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("/api/thing", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: '{"chosen":1}',
    });
  });

  it("says why it was refused, in the server’s words", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
      json: () => Promise.resolve({ error: "There is no such artist.", code: null, values: {} }),
    });

    await expect(sendCorrection("/api/thing", "DELETE")).resolves.toBe("There is no such artist.");
  });

  it("says the server could not be reached", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(sendCorrection("/api/thing", "DELETE")).resolves.toBe(
      "Couldn’t reach the server.",
    );
  });
});
