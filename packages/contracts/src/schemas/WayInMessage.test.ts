import { describe, expect, it } from "vitest";
import { WayInMessageSchema } from "@ValenceContracts/schemas/WayInMessage";

describe("WayInMessageSchema", () => {
  it("takes the theme’s own colour where none is given", () => {
    expect(WayInMessageSchema.parse({ text: "Welcome home" }).colour).toBeNull();
  });

  it("refuses a colour that is not a six digit hex code", () => {
    expect(WayInMessageSchema.safeParse({ text: "Hi", colour: "red" }).success).toBe(false);
    expect(WayInMessageSchema.safeParse({ text: "Hi", colour: "#f80" }).success).toBe(false);
  });
});
