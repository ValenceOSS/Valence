import { describe, expect, it } from "vitest";
import { ProblemCodeFieldSchema } from "@ValenceContracts/schemas/ProblemCode";

describe("ProblemCodeSchema", () => {
  it("reads a code it does not know, or none at all, as no code, so a newer service never breaks an older one", () => {
    expect(ProblemCodeFieldSchema.parse("VpnDown")).toBe("VpnDown");
    expect(ProblemCodeFieldSchema.parse("SomethingNewer")).toBeNull();
    expect(ProblemCodeFieldSchema.parse(undefined)).toBeNull();
    expect(ProblemCodeFieldSchema.parse(null)).toBeNull();
  });
});
