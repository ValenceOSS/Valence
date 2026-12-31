import { describe, expect, it, vi } from "vitest";
import { createPacedFetch } from "@ValenceServer/books/discover/createPacedFetch";

/**
 * A clock that moves only when something waits on it.
 *
 * @returns The clock, how to wait on it, and what was waited.
 */
const aClock = () => {
  let at = 0;
  const waited: number[] = [];

  return {
    now: () => at,
    wait: (ms: number) => {
      waited.push(ms);
      at += ms;

      return Promise.resolve();
    },
    waited,
  };
};

describe("createPacedFetch", () => {
  it("lets a burst through at once, then one each gap, in the order asked", async () => {
    const clock = aClock();
    const asked: string[] = [];
    const inner = vi.fn((input: string | URL | Request) => {
      asked.push(input instanceof Request ? input.url : input.toString());

      return Promise.resolve(new Response("ok"));
    });
    const paced = createPacedFetch(inner, { burst: 2, everyMs: 1000, ...clock });

    await Promise.all(["a", "b", "c", "d"].map((one) => paced(`https://example.test/${one}`)));

    expect(asked).toEqual([
      "https://example.test/a",
      "https://example.test/b",
      "https://example.test/c",
      "https://example.test/d",
    ]);
    expect(clock.waited).toEqual([1000, 1000]);
  });

  it("lets a burst through again once it has been quiet long enough", async () => {
    const clock = aClock();
    const paced = createPacedFetch(() => Promise.resolve(new Response("ok")), {
      burst: 2,
      everyMs: 1000,
      ...clock,
    });

    await paced("https://example.test/a");
    await paced("https://example.test/b");
    await clock.wait(5000);
    clock.waited.length = 0;
    await paced("https://example.test/c");
    await paced("https://example.test/d");

    expect(clock.waited).toEqual([]);
  });

  it("carries on pacing after a request fails", async () => {
    const clock = aClock();
    const inner = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValue(new Response("ok"));
    const paced = createPacedFetch(inner, { burst: 1, everyMs: 1000, ...clock });

    await expect(paced("https://example.test/a")).rejects.toThrow("offline");
    await expect(paced("https://example.test/b")).resolves.toBeInstanceOf(Response);
    expect(clock.waited).toEqual([1000]);
  });
});
