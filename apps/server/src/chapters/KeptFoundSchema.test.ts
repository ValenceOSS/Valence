import { describe, expect, it } from "vitest";
import { KeptFoundSchema } from "@ValenceServer/chapters/KeptFoundSchema";

describe("KeptFoundSchema", () => {
  it("reads anything it does not know as nothing kept", () => {
    expect(KeptFoundSchema.parse(null)).toBeNull();
    expect(KeptFoundSchema.parse({ foundBy: "elsewhere" })).toBeNull();
  });
});
