import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { runToolFrom } from "@ValenceServer/db/runToolFrom";

const aFolder = (): Promise<string> => mkdtemp(join(tmpdir(), "valence-from-"));

describe("runToolFrom", () => {
  it("unpacks the file into what the tool reads", async () => {
    const folder = await aFolder();
    const file = join(folder, "in.gz");
    const out = join(folder, "out");

    await writeFile(file, gzipSync("restored"));

    await expect(
      runToolFrom({ command: "sh", args: ["-c", 'cat > "$OUT"'], env: { OUT: out }, file }),
    ).resolves.toBe("ran");

    expect(await readFile(out, "utf8")).toBe("restored");
  });
});
