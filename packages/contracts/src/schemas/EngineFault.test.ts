import { describe, expect, it } from "vitest";
import { EngineFaultSchema } from "@ValenceContracts/schemas/EngineFault";

describe("EngineFaultSchema", () => {
  it("refuses a detail longer than a log line should carry", () => {
    expect(
      EngineFaultSchema.safeParse({ stage: "decoding", detail: "x".repeat(301) }).success,
    ).toBe(false);
  });
});
