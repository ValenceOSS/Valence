import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAccountList } from "@ValenceClient/admin/fetchAccountList";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchAccountList", () => {
  it("reads the accounts, whether their links can be emailed and which are out of reach", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ accounts: [], canEmailSetupLinks: true, outOfReach: ["usr_1"] }),
    );

    await expect(fetchAccountList()).resolves.toEqual({
      accounts: [],
      canEmailSetupLinks: true,
      outOfReach: ["usr_1"],
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/accounts");
  });
});
