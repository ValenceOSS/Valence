import { describe, expect, it } from "vitest";
import { ADMIN_ALERTS, HiddenAlertsSchema } from "@ValenceContracts/schemas/AdminAlert";

describe("AdminAlert", () => {
  it("refuses a list longer than there are alerts", () => {
    expect(
      HiddenAlertsSchema.safeParse(Array(ADMIN_ALERTS.length + 1).fill("memory")).success,
    ).toBe(false);
  });
});
