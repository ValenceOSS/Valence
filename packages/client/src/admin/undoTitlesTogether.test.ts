import { afterEach, describe, expect, it, vi } from "vitest";
import { undoTitlesTogether } from "@ValenceClient/admin/undoTitlesTogether";

const TARGET = { mediaId: "00000000-0000-4000-8000-000000000001", scope: "title" as const };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("undoTitlesTogether", () => {
  it("posts to the server and reads back its answer", async () => {
    const fetching = vi.fn((_path: string) =>
      Promise.resolve(new Response(JSON.stringify({ changeSetId: "undo", undone: 1 }))),
    );

    vi.stubGlobal("fetch", fetching);

    await expect(
      undoTitlesTogether({
        changeSetId: "00000000-0000-4000-8000-000000000009",
        targets: [TARGET],
      }),
    ).resolves.toEqual({ changeSetId: "undo", undone: 1 });
    expect(fetching.mock.calls[0]?.[0]).toBe("/api/admin/titles/bulk/undo");
  });
});
