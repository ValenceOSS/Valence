import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSetupCodeNotice } from "@ValenceServer/setup/createSetupCodeNotice";

const CODE = "K7QD-3MXP-9RTA-WZ4H";

const FIVE_MINUTES_MS = 5 * 60 * 1000;

let folder = "";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  folder = await mkdtemp(join(tmpdir(), "valence-setup-notice-"));
});

afterEach(async () => {
  vi.useRealTimers();
  await rm(folder, { recursive: true });
});

/**
 * A notice for a server, and what it told.
 *
 * @param path - Where it keeps the code.
 * @param countUsers - How it counts accounts.
 * @returns The notice, and what was written to the console and the log.
 */
const aNotice = (path: string, countUsers: () => Promise<number>) => {
  const toConsole = vi.fn<(text: string) => void>();
  const warn = vi.fn();

  return {
    notice: createSetupCodeNotice({ code: CODE, path, countUsers, toConsole, log: { warn } }),
    toConsole,
    warn,
  };
};

describe("createSetupCodeNotice", () => {
  it("shows the code and keeps it in a file only its owner can read, over an older one", async () => {
    const path = join(folder, "config", "setup-code");
    const older = aNotice(path, () => Promise.resolve(0));

    await older.notice.start();
    await writeFile(path, "AAAA-AAAA-AAAA-AAAA\n", { mode: 0o644 });

    const { notice, toConsole, warn } = aNotice(path, () => Promise.resolve(0));

    await notice.prepare();

    expect(await readFile(path, "utf8")).toBe(`${CODE}\n`);
    expect(toConsole).not.toHaveBeenCalled();

    await notice.start();

    expect(toConsole).toHaveBeenCalledOnce();
    expect(toConsole.mock.calls[0]?.[0]).toContain(CODE);
    expect(await readFile(path, "utf8")).toBe(`${CODE}\n`);
    expect((await stat(path)).mode & 0o777).toBe(0o600);
    expect(warn).not.toHaveBeenCalled();
  });

  it("shows it again every few minutes until there is an account, then removes the file", async () => {
    const path = join(folder, "setup-code");
    const state = { users: 0 };
    const { notice, toConsole } = aNotice(path, () => Promise.resolve(state.users));

    await notice.start();
    await vi.advanceTimersByTimeAsync(FIVE_MINUTES_MS);

    expect(toConsole).toHaveBeenCalledTimes(2);

    state.users = 1;
    await vi.advanceTimersByTimeAsync(FIVE_MINUTES_MS);
    await vi.waitFor(async () => {
      await expect(stat(path)).rejects.toThrow("ENOENT");
    });
    await vi.advanceTimersByTimeAsync(FIVE_MINUTES_MS);

    expect(toConsole).toHaveBeenCalledTimes(2);
  });

  it("stops and removes the file as soon as it is told setup is done", async () => {
    const path = join(folder, "setup-code");
    const { notice, toConsole } = aNotice(path, () => Promise.resolve(0));

    await notice.start();
    await notice.finish();
    await vi.advanceTimersByTimeAsync(FIVE_MINUTES_MS);

    await expect(stat(path)).rejects.toThrow("ENOENT");
    expect(toConsole).toHaveBeenCalledOnce();
  });

  it("says nothing on a server with an account, and removes a code left behind", async () => {
    const path = join(folder, "setup-code");

    await writeFile(path, `${CODE}\n`);

    const { notice, toConsole } = aNotice(path, () => Promise.resolve(1));

    await notice.start();

    await expect(stat(path)).rejects.toThrow("ENOENT");
    expect(toConsole).not.toHaveBeenCalled();
  });

  it("leaves nothing behind where setup is done while it is starting", async () => {
    const path = join(folder, "setup-code");
    const { notice, toConsole } = aNotice(path, () => Promise.resolve(0));

    await Promise.all([notice.start(), notice.finish()]);

    await expect(stat(path)).rejects.toThrow("ENOENT");
    expect(toConsole).not.toHaveBeenCalled();
  });

  it("still shows the code where the file cannot be kept, and says so without the code", async () => {
    const blocker = join(folder, "blocker");

    await writeFile(blocker, "");

    const { notice, toConsole, warn } = aNotice(join(blocker, "setup-code"), () =>
      Promise.resolve(0),
    );

    await notice.start();

    expect(toConsole).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
    expect(JSON.stringify(warn.mock.calls)).not.toContain(CODE);

    await notice.finish();
  });

  it("removes an older code and soon tries again where accounts cannot be counted at first", async () => {
    const path = join(folder, "setup-code");
    const countUsers = vi
      .fn<() => Promise<number>>()
      .mockResolvedValue(0)
      .mockRejectedValueOnce(new Error("the database is away"))
      .mockRejectedValueOnce(new Error("the database is away"));
    const { notice, toConsole } = aNotice(path, countUsers);

    await writeFile(path, "AAAA-AAAA-AAAA-AAAA\n");
    await notice.prepare();

    await expect(stat(path)).rejects.toThrow("ENOENT");

    await notice.start();

    expect(toConsole).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => {
      expect(toConsole).toHaveBeenCalledOnce();
    });

    expect(await readFile(path, "utf8")).toBe(`${CODE}\n`);
    await notice.finish();
  });

  it("keeps the code once the folder can be written to, having warned only once", async () => {
    const config = join(folder, "config");
    const path = join(config, "setup-code");

    await writeFile(config, "");

    const { notice, toConsole, warn } = aNotice(path, () => Promise.resolve(0));
    const warningsOfKeeping = () =>
      warn.mock.calls.filter((call) => JSON.stringify(call).includes("could not be kept"));

    await notice.prepare();
    await notice.start();

    expect(warningsOfKeeping()).toHaveLength(1);

    await rm(config);
    await mkdir(config);
    await vi.advanceTimersByTimeAsync(FIVE_MINUTES_MS);
    await vi.waitFor(() => {
      expect(toConsole).toHaveBeenCalledTimes(2);
    });

    expect(await readFile(path, "utf8")).toBe(`${CODE}\n`);
    await notice.finish();
  });

  it("has removed the file by the time it is finished, where it was still being written", async () => {
    const path = join(folder, "setup-code");
    let answer: (users: number) => void = () => {};
    const { notice } = aNotice(
      path,
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    const starting = notice.start();

    answer(0);
    await Promise.resolve();
    await Promise.resolve();
    await notice.finish();

    await expect(stat(path)).rejects.toThrow("ENOENT");
    await starting;
    await expect(stat(path)).rejects.toThrow("ENOENT");
  });

  it("keeps going where accounts could not be counted once", async () => {
    const countUsers = vi
      .fn<() => Promise<number>>()
      .mockResolvedValue(0)
      .mockResolvedValueOnce(0)
      .mockRejectedValueOnce(new Error("the database is away"));
    const { notice, toConsole, warn } = aNotice(join(folder, "setup-code"), countUsers);

    await notice.start();
    await vi.advanceTimersByTimeAsync(FIVE_MINUTES_MS);

    expect(warn).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(FIVE_MINUTES_MS);

    expect(toConsole).toHaveBeenCalledTimes(2);
  });
});
