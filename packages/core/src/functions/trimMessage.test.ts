import { describe, expect, it } from "vitest";
import { trimMessage } from "@ValenceCore/functions/trimMessage";

describe("trimMessage", () => {
  it("drops empty lines, list items and quotes at either end", () => {
    expect(trimMessage("\n> \nBack soon\n- Films\n- \n\n")).toBe("Back soon\n- Films");
  });

  it("keeps blank lines between words", () => {
    expect(trimMessage("a\n\n- \nb")).toBe("a\n\n- \nb");
  });

  it("keeps every character of a line with words, so nothing new reads as a quote", () => {
    expect(trimMessage("  > not a quote  ")).toBe("  > not a quote  ");
  });

  it("counts a line of formatting around nothing but spaces as blank", () => {
    expect(trimMessage("** **\nhi")).toBe("hi");
  });

  it("leaves nothing where every line is blank", () => {
    expect(trimMessage("- \n> \n ")).toBe("");
  });
});
