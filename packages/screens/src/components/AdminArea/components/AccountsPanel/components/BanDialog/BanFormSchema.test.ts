import { describe, expect, it } from "vitest";
import { BanFormSchema } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/BanDialog/BanFormSchema";

describe("BanFormSchema", () => {
  it("takes a reason, trimmed", () => {
    expect(BanFormSchema.parse({ reason: "  Shared their login " })).toEqual({
      reason: "Shared their login",
    });
  });

  it("keeps it short enough to read at the sign-in screen", () => {
    expect(BanFormSchema.safeParse({ reason: "a".repeat(201) }).error?.issues[0]?.message).toBe(
      "Keep it to 200 characters.",
    );
  });
});
