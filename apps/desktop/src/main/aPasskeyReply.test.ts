import { describe, expect, it } from "vitest";
import { z } from "zod";
import { aPasskeyReply } from "@ValenceDesktop/main/aPasskeyReply";

const ReplySchema = aPasskeyReply(z.string());

describe("aPasskeyReply", () => {
  it("refuses what came of it in the wrong shape", () => {
    expect(ReplySchema.safeParse({ kind: "done", done: 1 }).success).toBe(false);
  });
});
