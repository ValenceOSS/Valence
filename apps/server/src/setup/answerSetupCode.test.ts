import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { answerSetupCode } from "@ValenceServer/setup/answerSetupCode";

let folder = "";

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "valence-setup-code-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true });
});

describe("answerSetupCode", () => {
  it("prints the code the server kept, and nothing else", async () => {
    const path = join(folder, "setup-code");

    await writeFile(path, "K7QD-3MXP-9RTA-WZ4H\n");

    expect(await answerSetupCode(path)).toEqual({
      text: "K7QD-3MXP-9RTA-WZ4H\n",
      isProblem: false,
    });
  });

  it("says why there may be no code", async () => {
    const answer = await answerSetupCode(join(folder, "setup-code"));

    expect(answer.isProblem).toBe(true);
    expect(answer.text).toContain("There is no setup code");
  });

  it("says what went wrong where the file is there and cannot be read", async () => {
    const answer = await answerSetupCode(folder);

    expect(answer.isProblem).toBe(true);
    expect(answer.text).toContain("could not be read");
  });
});
