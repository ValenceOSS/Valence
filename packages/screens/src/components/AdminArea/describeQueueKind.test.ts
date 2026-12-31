import { describe, expect, it } from "vitest";
import { describeQueueKind } from "@ValenceScreens/components/AdminArea/describeQueueKind";

describe("naming a piece of work in the queue", () => {
  it("shows an unfamiliar kind rather than hiding it", () => {
    expect(describeQueueKind("something-new")).toBe("something-new");
  });
});
