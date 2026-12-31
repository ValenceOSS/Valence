import { describe, expect, it } from "vitest";
import { TestAnswerSchema } from "@ValenceSDK/downloadClients/TestAnswerSchema";

describe("TestAnswerSchema", () => {
  it("reads a version and a note, either of which may be left out", () => {
    expect(TestAnswerSchema.parse({ version: "0.26.2" })).toEqual({
      version: "0.26.2",
      note: null,
    });
  });

  it("reads a refusal as a refusal, never as a test that passed", () => {
    expect(TestAnswerSchema.parse({ refused: { reason: "unavailable", message: null } })).toEqual({
      refused: { reason: "unavailable", message: null },
    });
  });
});
