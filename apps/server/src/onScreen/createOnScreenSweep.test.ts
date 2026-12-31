import { describe, expect, it, vi } from "vitest";
import { TranscoderError } from "@ValenceServer/transcoder/TranscoderClient";
import { createOnScreenSweep } from "@ValenceServer/onScreen/createOnScreenSweep";

const aTitle = (overrides = {}) => ({
  path: "/films/one.mkv",
  foundIn: "5",
  title: "One",
  cast: [],
  hasFaces: false,
  hasSongs: false,
  ...overrides,
});

const aSweep = (overrides: Partial<Parameters<typeof createOnScreenSweep>[0]> = {}) => {
  const store = {
    waiting: vi.fn(() => Promise.resolve(["a", "b", "c", "d", "e"])),
    find: vi.fn(() => Promise.resolve(aTitle())),
    read: vi.fn(() => Promise.resolve(null)),
    keepFaces: vi.fn(() => Promise.resolve()),
    keepSongs: vi.fn(() => Promise.resolve()),
    putOff: vi.fn(() => Promise.resolve()),
  };
  const options = {
    store,
    wants: () => Promise.resolve({ faces: true, songs: true }),
    findFaces: vi.fn(() => Promise.resolve([])),
    findSongs: vi.fn(() => Promise.resolve([])),
    isThere: () => Promise.resolve(true),
    onProblem: vi.fn(),
    ...overrides,
  };
  const round = { correlationId: "job", onProgress: vi.fn(), isCancelled: () => false };

  return { ...options, store, round, sweep: createOnScreenSweep(options) };
};

describe("createOnScreenSweep", () => {
  it("does nothing while both are off", async () => {
    const { sweep, round, store } = aSweep({
      wants: () => Promise.resolve({ faces: false, songs: false }),
    });

    await expect(sweep.run(round)).resolves.toBe(0);
    expect(store.waiting).not.toHaveBeenCalled();
  });

  it("looks for only what is turned on", async () => {
    const { sweep, round, findFaces, store } = aSweep({
      wants: () => Promise.resolve({ faces: false, songs: true }),
    });

    await expect(sweep.run(round)).resolves.toBe(5);
    expect(findFaces).not.toHaveBeenCalled();
    expect(store.keepSongs).toHaveBeenCalledWith("a", "5", []);
  });

  it("passes over what has been done, and a title that has gone", async () => {
    const { sweep, round, store, findFaces, findSongs } = aSweep();
    store.find.mockResolvedValue(aTitle({ hasFaces: true, hasSongs: true }));

    await expect(sweep.run(round)).resolves.toBe(0);
    expect(findFaces).not.toHaveBeenCalled();
    expect(findSongs).not.toHaveBeenCalled();
  });

  it("keeps nothing for a title whose cast cannot be looked for yet", async () => {
    const { sweep, round, store } = aSweep({ findFaces: () => Promise.resolve(null) });

    await sweep.run(round);
    expect(store.keepFaces).not.toHaveBeenCalled();
  });

  it("does not try a file that cannot be read again, and goes on to the rest", async () => {
    const { sweep, round, store, findSongs } = aSweep({
      findFaces: () => Promise.reject(new TranscoderError("unreadable", 415)),
    });

    await sweep.run(round);
    expect(store.keepFaces).toHaveBeenCalledTimes(5);
    expect(findSongs).toHaveBeenCalledTimes(5);
  });

  it("leaves a file the media service failed on for later, and goes on to the rest", async () => {
    const findFaces = vi.fn(() => Promise.reject(new TranscoderError("outside", 403)));
    const { sweep, round, store } = aSweep({ findFaces });

    await sweep.run(round);
    expect(findFaces).toHaveBeenCalledTimes(5);
    expect(store.putOff).toHaveBeenCalledWith("a", "5", "faces");
    expect(store.keepFaces).not.toHaveBeenCalled();
  });

  it("says nothing of a title whose drive is away", async () => {
    const { sweep, round, store, findFaces, findSongs } = aSweep({
      isThere: () => Promise.resolve(false),
    });

    await expect(sweep.run(round)).resolves.toBe(0);
    expect(findFaces).not.toHaveBeenCalled();
    expect(findSongs).not.toHaveBeenCalled();
    expect(store.putOff).not.toHaveBeenCalled();
  });

  it("ends early where the media service is not able to look at all", async () => {
    const findFaces = vi.fn(() => Promise.reject(new TranscoderError("no models", 503)));
    const { sweep, round, store } = aSweep({ findFaces });

    await sweep.run(round);
    expect(findFaces).toHaveBeenCalledTimes(3);
    expect(store.putOff).not.toHaveBeenCalled();
  });

  it("keeps nothing of a title it was stopped part way through", async () => {
    let isStopped = false;
    const { sweep, round, store, onProblem } = aSweep({
      findSongs: () => {
        isStopped = true;

        return Promise.reject(new TranscoderError("stopped", 409));
      },
    });

    await sweep.run({ ...round, isCancelled: () => isStopped });
    expect(onProblem).not.toHaveBeenCalled();
    expect(store.putOff).not.toHaveBeenCalled();
    expect(store.keepSongs).not.toHaveBeenCalled();
  });

  it("gives up on one after three failures running, and carries on with the other", async () => {
    const findFaces = vi.fn(() => Promise.reject(new Error("no models")));
    const { sweep, round, store, findSongs, onProblem } = aSweep({ findFaces });

    await sweep.run(round);
    expect(findFaces).toHaveBeenCalledTimes(3);
    expect(onProblem).toHaveBeenCalledTimes(3);
    expect(findSongs).toHaveBeenCalledTimes(5);
    expect(store.keepFaces).not.toHaveBeenCalled();
  });

  it("stops where it is cancelled, or once a round has lasted long enough", async () => {
    const cancelled = aSweep();
    await cancelled.sweep.run({ ...cancelled.round, isCancelled: () => true });
    expect(cancelled.findSongs).not.toHaveBeenCalled();

    let hours = 0;
    const long = aSweep({ now: () => 2 * 60 * 60 * 1000 * hours++ });
    await long.sweep.run(long.round);
    expect(long.findSongs).toHaveBeenCalledTimes(2);
  });
});
