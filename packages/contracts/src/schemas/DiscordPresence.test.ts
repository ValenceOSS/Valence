import { describe, expect, it } from "vitest";
import {
  DEFAULT_DISCORD_PRESENCE,
  DiscordPresenceSchema,
} from "@ValenceContracts/schemas/DiscordPresence";

describe("DiscordPresenceSchema", () => {
  it("fills in whatever a stored set leaves out, so settings added later need nothing moved", () => {
    expect(DiscordPresenceSchema.parse({ logo: "dark" })).toEqual({
      ...DEFAULT_DISCORD_PRESENCE,
      logo: "dark",
    });
  });

  it("only hides libraries named by their id", () => {
    expect(DiscordPresenceSchema.safeParse({ hiddenLibraryIds: ["Films"] }).success).toBe(false);
  });
});
