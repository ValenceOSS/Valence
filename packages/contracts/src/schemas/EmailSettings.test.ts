import { describe, expect, it } from "vitest";
import { EmailSettingsSchema } from "@ValenceContracts/schemas/EmailSettings";

describe("EmailSettingsSchema", () => {
  it("refuses a port no server listens on", () => {
    expect(EmailSettingsSchema.safeParse({ port: 70_000 }).success).toBe(false);
  });
});
