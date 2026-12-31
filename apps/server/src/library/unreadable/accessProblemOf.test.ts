import { chmod, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { accessProblemOf } from "@ValenceServer/library/unreadable/accessProblemOf";

const IS_ROOT = process.getuid?.() === 0;

describe("accessProblemOf", () => {
  it("finds nothing wrong with a file that can be read, so its contents are to blame", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-access-"));
    const path = join(directory, "book.m4b");

    await writeFile(path, "not really a book");

    await expect(accessProblemOf(path)).resolves.toBeNull();
  });

  it("says a file is empty", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-access-"));
    const path = join(directory, "empty.mp3");

    await writeFile(path, "");

    await expect(accessProblemOf(path)).resolves.toMatchObject({
      code: "server.library.unreadable.isEmpty",
    });
  });

  it("says a file has gone", async () => {
    await expect(accessProblemOf("/nowhere/at/all.m4b")).resolves.toMatchObject({
      code: "server.library.unreadable.isGone",
    });
  });

  it.skipIf(IS_ROOT)("says this server may not read a file", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-access-"));
    const path = join(directory, "locked.m4b");

    await writeFile(path, "a book");
    await chmod(path, 0o000);

    await expect(accessProblemOf(path)).resolves.toMatchObject({
      code: "server.library.unreadable.fileNotAllowedAs",
    });
  });

  it.skipIf(IS_ROOT)(
    "says this server may not read a file in a folder it may not open",
    async () => {
      const directory = await mkdtemp(join(tmpdir(), "valence-access-"));
      const path = join(directory, "book.m4b");

      await writeFile(path, "a book");
      await chmod(directory, 0o600);

      const problem = await accessProblemOf(path);

      await chmod(directory, 0o700);

      expect(problem).toMatchObject({ code: "server.library.unreadable.fileNotAllowedAs" });
    },
  );
});
