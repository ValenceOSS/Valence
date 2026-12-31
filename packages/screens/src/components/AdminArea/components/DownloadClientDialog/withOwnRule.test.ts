import { describe, expect, it } from "vitest";
import { withOwnRule } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/withOwnRule";

describe("withOwnRule", () => {
  it("sets one rule, keeping the rest the client said", () => {
    expect(withOwnRule({ slowMinutes: 3 }, "stalledMinutes", 24)).toEqual({
      slowMinutes: 3,
      stalledMinutes: 24,
    });
  });

  it("keeps never as the client’s own", () => {
    expect(withOwnRule({}, "slowMinutes", null)).toEqual({ slowMinutes: null });
  });

  it("hands a rule back to the default", () => {
    expect(withOwnRule({ slowMinutes: 3, stalledMinutes: 24 }, "slowMinutes", undefined)).toEqual({
      stalledMinutes: 24,
    });
  });
});
