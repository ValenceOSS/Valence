import { mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createDiskAnswers } from "@ValenceServer/sources/createDiskAnswers";

describe("createDiskAnswers", () => {
  it("keeps an answer on the disk and reads it back while it is fresh", async () => {
    const folder = await mkdtemp(join(tmpdir(), "valence-answers-"));
    let now = 1_000;
    const answers = createDiskAnswers(join(folder, "kept"), () => now);

    await answers.write("https://example.test/a", { shows: [1, 2] });

    await expect(answers.read("https://example.test/a", 500)).resolves.toEqual({ shows: [1, 2] });

    now = 2_000;

    await expect(answers.read("https://example.test/a", 500)).resolves.toBeUndefined();
    await expect(answers.read("https://example.test/b", 500)).resolves.toBeUndefined();
  });

  it("reads nothing from a file it cannot understand, and keeps nothing where it cannot write", async () => {
    const folder = await mkdtemp(join(tmpdir(), "valence-answers-"));
    const answers = createDiskAnswers(folder);

    await answers.write("key", "value");

    const [file] = await readdir(folder);

    await writeFile(join(folder, file ?? ""), "not json");

    await expect(answers.read("key", 60_000)).resolves.toBeUndefined();

    const blocked = join(folder, "a-file");

    await writeFile(blocked, "");
    await expect(
      createDiskAnswers(join(blocked, "inside")).write("key", 1),
    ).resolves.toBeUndefined();
  });
});

describe("createDiskAnswers sweeping", () => {
  it("removes answers written longer ago than any answer may live, and keeps the rest", async () => {
    const folder = await mkdtemp(join(tmpdir(), "valence-answers-"));
    let now = Date.now();
    const answers = createDiskAnswers(folder, () => now);

    await answers.write("old", 1);
    now += 10_000;
    await answers.write("new", 2);
    now += 10_000;

    await expect(answers.sweep(15_000)).resolves.toBe(1);
    await expect(answers.read("old", Number.POSITIVE_INFINITY)).resolves.toBeUndefined();
    await expect(answers.read("new", Number.POSITIVE_INFINITY)).resolves.toBe(2);
  });

  it("sweeps nothing from a folder that is not there", async () => {
    const answers = createDiskAnswers(join(tmpdir(), "valence-answers-never-made"));

    await expect(answers.sweep(0)).resolves.toBe(0);
  });
});
