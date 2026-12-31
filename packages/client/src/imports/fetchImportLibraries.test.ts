import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchImportLibraries } from "@ValenceClient/imports/fetchImportLibraries";

afterEach(() => {
  vi.unstubAllGlobals();
});

const ANSWER = { mappings: [{ from: "/data", to: "/media" }], libraries: [] };

describe("fetchImportLibraries", () => {
  it("asks the server and reads its answer", async () => {
    const fetchMock = vi
      .fn<
        (
          path: string,
          init: { method: string; body?: string },
        ) => Promise<{ ok: boolean; json: () => Promise<object> }>
      >()
      .mockResolvedValue({ ok: true, json: () => Promise.resolve(ANSWER) });

    vi.stubGlobal("fetch", fetchMock);

    expect(await fetchImportLibraries("source")).toEqual({ kind: "answered", value: ANSWER });

    const [path, init] = fetchMock.mock.calls[0] ?? ["", { method: "" }];

    expect(path).toBe("/api/admin/imports/source/libraries");
    expect(init).toMatchObject({ method: "GET", credentials: "same-origin" });
  });
});
