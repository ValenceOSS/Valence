import type { CodeToken } from "@ValenceLabs/core/components/CodeBlock/CodeBlock.types";

const RULES: readonly (readonly [CodeToken["kind"] | "name", RegExp])[] = [
  ["comment", /\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|\/\/[^\n]*/y],
  ["string", /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/y],
  ["tag", /<\/?[A-Za-z][\w.]*|\/?>/y],
  ["attr", /[A-Za-z_$][\w$-]*(?==)/y],
  [
    "keyword",
    /\b(?:import|export|from|const|let|function|async|await|return|if|else|true|false|null|undefined|new|typeof|type)\b|=>/y,
  ],
  ["number", /\b\d[\d_.]*\b/y],
  ["brace", /[{}[\]()]/y],
  ["name", /[A-Za-z_$][\w$]*/y],
];

/** Splits TSX source into pieces named by what each is, a string, a tag, a keyword and so on, for a code block to colour. */
const tokensOf = (code: string): CodeToken[] => {
  const out: CodeToken[] = [];
  let plain = "";
  let i = 0;
  while (i < code.length) {
    let hit: readonly [CodeToken["kind"] | "name", string] | null = null;
    for (const [kind, rule] of RULES) {
      rule.lastIndex = i;
      const m = rule.exec(code);
      if (m !== null && m[0] !== "") {
        hit = [kind, m[0]];
        break;
      }
    }
    if (hit === null || hit[0] === "name") {
      plain += hit === null ? code[i] : hit[1];
      i += hit === null ? 1 : hit[1].length;
      continue;
    }
    if (plain !== "") {
      out.push({ kind: "plain", text: plain });
      plain = "";
    }
    out.push({ kind: hit[0], text: hit[1] });
    i += hit[1].length;
  }
  if (plain !== "") out.push({ kind: "plain", text: plain });
  return out;
};

export { tokensOf };
