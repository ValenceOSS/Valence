import { describe, expect, it } from "vitest";
import { toReasonsMessage } from "@ValenceI18n/toReasonsMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";

describe("toReasonsMessage", () => {
  it("gives one reason as it is", () => {
    expect(toReasonsMessage([verbatimMessage("too big")])).toEqual(verbatimMessage("too big"));
  });

  it("runs several reasons together in order", () => {
    expect(
      toReasonsMessage([
        verbatimMessage("too big"),
        verbatimMessage("too old"),
        verbatimMessage("banned"),
      ]).message,
    ).toBe("too big; too old; banned");
  });
});
