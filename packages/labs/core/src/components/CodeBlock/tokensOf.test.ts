import { describe, expect, it } from "vitest";
import { tokensOf } from "@ValenceLabs/core/components/CodeBlock/tokensOf";

describe("tokensOf", () => {
  it("names each piece of a line of TSX", () => {
    expect(tokensOf("const a = <Button size='sm'>{1}</Button>; // done")).toEqual([
      { kind: "keyword", text: "const" },
      { kind: "plain", text: " a = " },
      { kind: "tag", text: "<Button" },
      { kind: "plain", text: " " },
      { kind: "attr", text: "size" },
      { kind: "plain", text: "=" },
      { kind: "string", text: "'sm'" },
      { kind: "tag", text: ">" },
      { kind: "brace", text: "{" },
      { kind: "number", text: "1" },
      { kind: "brace", text: "}" },
      { kind: "tag", text: "</Button" },
      { kind: "tag", text: ">" },
      { kind: "plain", text: "; " },
      { kind: "comment", text: "// done" },
    ]);
  });

  it("gives nothing for no code", () => {
    expect(tokensOf("")).toEqual([]);
  });
});
