import { describe, expect, it } from "vitest";
import { describeTranscodeReuse } from "@ValenceCore/functions/describeTranscodeReuse";

describe("describeTranscodeReuse", () => {
  it("says a part-finished directory was resumed rather than started again", () => {
    expect(describeTranscodeReuse("partial")).toBe(
      "Partly — resumed from where an earlier session stopped",
    );
  });

  it("says the question does not apply where nothing is transcoded", () => {
    expect(describeTranscodeReuse(null)).toBe("n/a — nothing is being transcoded");
  });
});
