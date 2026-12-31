import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { NOT_BUNDLED } from "@ValenceDesktop/build/NOT_BUNDLED";

const ManifestSchema = z.object({ dependencies: z.record(z.string(), z.string()) });

describe("what the packaged app carries beside its bundle", () => {
  it("is exactly what the main bundle leaves out, apart from Electron itself", async () => {
    const { dependencies } = ManifestSchema.parse(
      JSON.parse(await readFile("package.json", "utf8")),
    );

    expect(Object.keys(dependencies).toSorted()).toEqual(
      NOT_BUNDLED.filter((name) => name !== "electron").toSorted(),
    );
  });
});
