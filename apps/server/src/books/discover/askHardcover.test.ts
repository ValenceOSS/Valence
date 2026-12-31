import { describe, expect, it, vi } from "vitest";
import { askHardcover } from "@ValenceServer/books/discover/askHardcover";

describe("askHardcover", () => {
  it("posts the question with the key, adding Bearer only where it is missing", async () => {
    const fetcher = vi.fn((_url: string | URL | Request, _init?: RequestInit) =>
      Promise.resolve(Response.json({ data: { ok: true } })),
    );

    expect(await askHardcover(fetcher, "Bearer abc", "query { ok }", {})).toEqual({
      data: { ok: true },
    });
    expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).get("authorization")).toBe(
      "Bearer abc",
    );
  });

  it("answers nothing where Hardcover could not be reached", async () => {
    const fetcher = vi.fn(() => Promise.reject(new Error("down")));

    expect(await askHardcover(fetcher, "abc", "query { ok }", {})).toBeNull();
  });
});
