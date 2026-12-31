import type { CodeToken } from "@ValenceLabs/core/components/CodeBlock/CodeBlock.types";

/** Breaks coloured pieces of code into lines, splitting any piece, such as a long string, that runs over a line's end. */
const linesOf = (tokens: readonly CodeToken[]): CodeToken[][] => {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    token.text.split("\n").forEach((part, at) => {
      if (at > 0) lines.push([]);
      if (part !== "") lines[lines.length - 1]?.push({ kind: token.kind, text: part });
    });
  }
  return lines;
};

export { linesOf };
