import { describe, expect, it, vi } from "vitest";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { keepCatalogueAnswers } from "@ValenceServer/music/web/keepCatalogueAnswers";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { DiskAnswers } from "@ValenceServer/sources/createDiskAnswers";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const aDisk = (): DiskAnswers => {
  const held = new Map<string, JsonValue>();

  return {
    read: (key) => Promise.resolve(held.get(key)),
    write: (key, value) => {
      held.set(key, value);

      return Promise.resolve();
    },
    sweep: () => Promise.resolve(0),
  };
};

const aWeb = (answer: (url: string) => JsonValue | null = () => ({ found: true })) => {
  const asked = vi.fn((url: string) => Promise.resolve(answer(url)));
  const plain: MusicWeb = {
    json: asked,
    bytes: () => Promise.resolve(null),
    text: () => Promise.resolve(null),
  };

  return { asked, web: { ...plain, urgent: { ...plain } } };
};

const KEEPING = {
  isKept: (url: string) => url.startsWith("https://itunes.apple.com/"),
  livesForMs: 60_000,
  holds: 100,
};

const onDisk = (answers: DiskAnswers) => ({
  ...KEEPING,
  onDisk: { answers, livesForMs: 86_400_000 },
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("keepCatalogueAnswers", () => {
  it("lets somebody joining an answer still being fetched ask the web too, so their wait counts", async () => {
    let release = (): void => undefined;
    const pending = new Promise<JsonValue>((done) => {
      release = () => {
        done({ found: true });
      };
    });
    const asked = vi.fn(async (_url: string) => pending);
    const kept = keepCatalogueAnswers(
      { json: asked, bytes: () => Promise.resolve(null), text: () => Promise.resolve(null) },
      { ...KEEPING, onDisk: null },
    );
    const url = "https://itunes.apple.com/lookup?id=1";

    const first = kept.json(url);

    await settle();

    const second = kept.json(url);

    await settle();
    release();

    await expect(Promise.all([first, second])).resolves.toEqual([{ found: true }, { found: true }]);
    expect(asked).toHaveBeenCalledTimes(2);
    expect(await kept.json(url)).toEqual({ found: true });
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it("answers a lookup asked again from what it kept", async () => {
    const { asked, web } = aWeb();
    const kept = keepCatalogueAnswers(web, onDisk(aDisk()));

    expect(await kept.json("https://itunes.apple.com/lookup?id=1")).toEqual({ found: true });
    expect(await kept.json("https://itunes.apple.com/lookup?id=1")).toEqual({ found: true });
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("asks again every time for a lookup it is not told to keep", async () => {
    const { asked, web } = aWeb();
    const kept = keepCatalogueAnswers(web, onDisk(aDisk()));

    await kept.json("https://musicbrainz.org/ws/2/x");
    await kept.json("https://musicbrainz.org/ws/2/x");

    expect(asked).toHaveBeenCalledTimes(2);
  });

  it("keeps nothing that came back while the site was failing", async () => {
    const { asked, web } = aWeb();
    const failing: MusicWeb = {
      ...web,
      json: (url) => {
        troubleWatch.report({ source: "Apple Music", reason: "rateLimited" });

        return web.json(url);
      },
    };
    const answers = aDisk();

    const { trouble } = await troubleWatch.during(() =>
      keepCatalogueAnswers(failing, onDisk(answers)).json("https://itunes.apple.com/lookup?id=1"),
    );
    await settle();
    await keepCatalogueAnswers(web, onDisk(answers)).json("https://itunes.apple.com/lookup?id=1");

    expect(trouble?.reason).toBe("rateLimited");
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it("counts a failure handed back from the minute it is held as a failure, as asking would", async () => {
    const { web } = aWeb();
    let failed = 0;
    const failing: MusicWeb = {
      ...web,
      json: () => {
        failed += 1;
        troubleWatch.report({ source: "Apple Music", reason: "unreachable" });

        return Promise.resolve(null);
      },
      failures: () => failed,
    };
    const kept = keepCatalogueAnswers(failing, onDisk(aDisk()));

    await kept.json("https://itunes.apple.com/lookup?id=1");
    const before = kept.failures?.() ?? 0;
    const { trouble } = await troubleWatch.during(() =>
      kept.json("https://itunes.apple.com/lookup?id=1"),
    );

    expect(trouble?.reason).toBe("unreachable");
    expect(kept.failures?.()).toBe(before + 1);
  });

  it("lets a page read what a scan found, without waiting on the scan", async () => {
    const { asked, web } = aWeb();
    const kept = keepCatalogueAnswers(web, onDisk(aDisk()));

    await kept.json("https://itunes.apple.com/lookup?id=1");
    await settle();

    expect(await kept.urgent?.json("https://itunes.apple.com/lookup?id=1")).toEqual({
      found: true,
    });
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("keeps answers in memory alone where told to keep none on disk", async () => {
    const answers = aDisk();
    const { asked, web } = aWeb();
    const kept = keepCatalogueAnswers(web, { ...KEEPING, onDisk: null });

    await kept.json("https://itunes.apple.com/lookup?id=1");
    await kept.json("https://itunes.apple.com/lookup?id=1");
    await settle();

    expect(asked).toHaveBeenCalledTimes(1);
    expect(await answers.read("web:https://itunes.apple.com/lookup?id=1", 1)).toBeUndefined();
  });

  it("answers from disk after a restart", async () => {
    const answers = aDisk();
    const first = aWeb();
    const second = aWeb();

    await keepCatalogueAnswers(first.web, onDisk(answers)).json(
      "https://itunes.apple.com/lookup?id=1",
    );
    await settle();

    expect(
      await keepCatalogueAnswers(second.web, onDisk(answers)).json(
        "https://itunes.apple.com/lookup?id=1",
      ),
    ).toEqual({ found: true });
    expect(second.asked).not.toHaveBeenCalled();
  });
});
