import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { createAnswerKeeper } from "@ValenceServer/sources/createAnswerKeeper";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";

const counting = (answer: () => Promise<string | null>) => {
  let asked = 0;

  return {
    read: () => {
      asked += 1;

      return answer();
    },
    asked: () => asked,
  };
};

const aDisk = (held: Record<string, JsonValue> = {}) => {
  const written: string[] = [];

  return {
    answers: {
      read: (key: string) => Promise.resolve(held[key]),
      write: (key: string, value: JsonValue) => {
        written.push(key);
        held[key] = value;

        return Promise.resolve();
      },
      sweep: () => Promise.resolve(0),
    },
    written,
  };
};

const settled = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

describe("createAnswerKeeper", () => {
  it("asks once for an answer and keeps it", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(() => Promise.resolve("an answer"));

    await keeper.keep("one", read);
    await expect(keeper.keep("one", read)).resolves.toBe("an answer");
    expect(asked()).toBe(1);
  });

  it("says whether it holds an answer, without asking for one", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(() => Promise.resolve("an answer"));

    expect(keeper.holds("one")).toBe(false);
    await keeper.keep("one", read);
    expect(keeper.holds("one")).toBe(true);
    expect(keeper.holds("two")).toBe(false);
    expect(asked()).toBe(1);
  });

  it("keeps a site saying it has nothing, since asking again would say the same", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(() => Promise.resolve(null));

    await keeper.keep("one", read);
    await keeper.keep("one", read);

    expect(asked()).toBe(1);
  });

  it("keeps an answer given while a site was failing for a minute, saying why, then asks again", async () => {
    let clock = 0;
    const keeper = createAnswerKeeper<string | null>(6 * 60 * 60 * 1000, { now: () => clock });
    let failing = true;
    const { read, asked } = counting(() => {
      if (failing) {
        troubleWatch.report({ source: "TMDB", reason: "rateLimited" });

        return Promise.resolve(null);
      }

      return Promise.resolve("an answer");
    });

    await keeper.keep("one", read);
    failing = false;

    await expect(troubleWatch.during(() => keeper.keep("one", read))).resolves.toEqual({
      value: null,
      trouble: { source: "TMDB", reason: "rateLimited" },
    });
    expect(asked()).toBe(1);

    clock = 60_000;

    await expect(keeper.keep("one", read)).resolves.toBe("an answer");
    expect(asked()).toBe(2);
  });

  it("asks again at once where the key was missing or refused, so a fixed key works straight away", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    let refused = true;
    const { read, asked } = counting(() => {
      if (refused) {
        troubleWatch.report({ source: "TMDB", reason: "keyRefused" });

        return Promise.resolve(null);
      }

      return Promise.resolve("an answer");
    });

    await keeper.keep("one", read);
    refused = false;

    await expect(keeper.keep("one", read)).resolves.toBe("an answer");
    expect(asked()).toBe(2);
  });

  it("forgets a read that threw", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    let throws = true;
    const { read } = counting(() =>
      throws ? Promise.reject(new Error("unreachable")) : Promise.resolve("an answer"),
    );

    await expect(keeper.keep("one", read)).rejects.toThrow("unreachable");
    throws = false;

    await expect(keeper.keep("one", read)).resolves.toBe("an answer");
  });

  it("tells everyone who shared a failing read what went wrong", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(async () => {
      await Promise.resolve();
      troubleWatch.report({ source: "MusicBrainz", reason: "unreachable" });

      return null;
    });

    const [first, second] = await Promise.all([
      troubleWatch.during(() => keeper.keep("one", read)),
      troubleWatch.during(() => keeper.keep("one", read)),
    ]);

    expect(asked()).toBe(1);
    expect(first.trouble).toEqual({ source: "MusicBrainz", reason: "unreachable" });
    expect(second.trouble).toEqual({ source: "MusicBrainz", reason: "unreachable" });
  });

  it("asks again once emptied", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(() => Promise.resolve("an answer"));

    await keeper.keep("one", read);
    keeper.clear();
    await keeper.keep("one", read);

    expect(asked()).toBe(2);
  });

  it("asks again about what it was told to forget, and only that", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(() => Promise.resolve("an answer"));

    await keeper.keep("one", read);
    await keeper.keep("two", read);
    keeper.forgetWhere((key) => key === "one");
    await keeper.keep("one", read);
    await keeper.keep("two", read);

    expect(asked()).toBe(3);
  });

  it("keeps an answer the site gave on disk, and reads it back after a restart", async () => {
    const disk = aDisk();
    const stored = { answers: disk.answers, schema: z.string().nullable(), livesForMs: 1000 };
    const { read, asked } = counting(() => Promise.resolve("an answer"));

    await createAnswerKeeper<string | null>(1000, { stored }).keep("one", read);
    await settled();

    await expect(
      createAnswerKeeper<string | null>(1000, { stored }).keep("one", read),
    ).resolves.toBe("an answer");
    expect(asked()).toBe(1);
  });

  it("never writes back an answer it read from disk, so one asked for often still runs out", async () => {
    const disk = aDisk({ one: "kept" });
    const keeper = createAnswerKeeper<string | null>(1000, {
      stored: { answers: disk.answers, schema: z.string().nullable(), livesForMs: 1000 },
    });

    await expect(keeper.keep("one", () => Promise.resolve("fresh"))).resolves.toBe("kept");
    await settled();

    expect(disk.written).toEqual([]);
  });

  it("refreshes an answer while handing out the one it kept, and keeps the new one", async () => {
    const disk = aDisk();
    const keeper = createAnswerKeeper<string | null>(1000, {
      stored: { answers: disk.answers, schema: z.string().nullable(), livesForMs: 1000 },
    });
    let answer = "old";
    const { read, asked } = counting(() => Promise.resolve(answer));

    await keeper.keep("one", read);
    answer = "new";

    const refreshing = keeper.refresh("one", read);

    await expect(keeper.keep("one", read)).resolves.toBe("old");
    await refreshing;
    await expect(keeper.keep("one", read)).resolves.toBe("new");
    expect(asked()).toBe(2);
    expect(disk.written).toEqual(["one", "one"]);
  });

  it("keeps its answer for as long again where a refresh fails, rather than letting it run out", async () => {
    let clock = 0;
    const keeper = createAnswerKeeper<string | null>(1000, { now: () => clock });
    const { read, asked } = counting(() => Promise.resolve("asked"));

    await keeper.keep("one", () => Promise.resolve("kept"));
    clock = 900;
    await keeper.refresh("one", () => Promise.reject(new Error("down")));
    clock = 1800;

    await expect(keeper.keep("one", read)).resolves.toBe("kept");
    expect(asked()).toBe(0);
  });

  it("keeps its answer where a refresh throws or meets trouble", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);

    await keeper.keep("one", () => Promise.resolve("kept"));
    await keeper.refresh("one", () => Promise.reject(new Error("down")));
    await keeper.refresh("one", () => {
      troubleWatch.report({ source: "TMDB", reason: "rateLimited" });

      return Promise.resolve(null);
    });

    await expect(keeper.keep("one", () => Promise.resolve("asked"))).resolves.toBe("kept");
  });
});

describe("createAnswerKeeper warming", () => {
  it("reads an answer ahead and keeps it, so asking for it after asks nobody", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(() => Promise.resolve("ahead"));

    expect(await keeper.warm("one", read)).toBe(true);
    expect(await keeper.keep("one", read)).toBe("ahead");
    expect(asked()).toBe(1);
  });

  it("asks nobody for an answer it already holds, in memory or on disk", async () => {
    const disk = aDisk({ two: "kept" });
    const stored = { answers: disk.answers, schema: z.string().nullable(), livesForMs: 1000 };
    const keeper = createAnswerKeeper<string | null>(1000, { stored });
    const { read, asked } = counting(() => Promise.resolve("fresh"));

    await keeper.keep("one", read);

    expect(await keeper.warm("one", read)).toBe(true);
    expect(await keeper.warm("two", read)).toBe(true);
    expect(await keeper.keep("two", read)).toBe("kept");
    expect(asked()).toBe(1);
  });

  it("leaves somebody asking while it warms to ask for themselves, not wait on it", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    let finish: (answer: string) => void = () => {};
    const slow = new Promise<string>((resolve) => {
      finish = resolve;
    });

    const warming = keeper.warm("one", () => slow);

    expect(await keeper.keep("one", () => Promise.resolve("asked"))).toBe("asked");

    finish("ahead");

    expect(await warming).toBe(true);
    expect(await keeper.keep("one", () => Promise.resolve("again"))).toBe("asked");
  });

  it("keeps nothing and says so where the site was failing, without telling whoever started it", async () => {
    const keeper = createAnswerKeeper<string | null>(1000);
    const { read, asked } = counting(() => {
      troubleWatch.report({ source: "MusicBrainz", reason: "rateLimited" });

      return Promise.resolve(null);
    });

    const { value, trouble } = await troubleWatch.during(() => keeper.warm("one", read));

    expect(value).toBe(false);
    expect(trouble).toBeNull();

    await keeper.keep("one", read);

    expect(asked()).toBe(2);
  });
});
