import { describe, expect, it } from "vitest";
import { AppearanceSchema } from "@ValenceContracts/schemas/Roundness";

describe("Roundness", () => {
  it("opens with the default level where the server says nothing", () => {
    expect(AppearanceSchema.parse({})).toEqual({
      roundness: "default",
      brand: { name: null, accent: null, description: null, logo: null },
    });
  });
});
