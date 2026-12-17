import type { ReactNode } from 'react';

const RULES: readonly (readonly [string, RegExp])[] = [
  ['comment', /\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|\/\/[^\n]*/y],
  ['string', /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/y],
  ['tag', /<\/?[A-Za-z][\w.]*|\/?>/y],
  ['attr', /[A-Za-z_$][\w$-]*(?==)/y],
  ['keyword', /\b(?:const|let|return|true|false|null|undefined|new|typeof)\b|=>/y],
  ['number', /\b\d[\d_.]*\b/y],
  ['brace', /[{}[\]()]/y],
  ['name', /[A-Za-z_$][\w$]*/y],
];

/** Splits TSX source into spans named by what each piece is, for the lab's code blocks to colour. */
const highlight = (code: string): ReactNode[] => {
  const out: ReactNode[] = [];
  let plain = '';
  let i = 0;
  while (i < code.length) {
    let hit: [string, string] | null = null;
    for (const [kind, rule] of RULES) {
      rule.lastIndex = i;
      const m = rule.exec(code);
      if (m !== null && m[0] !== '') { hit = [kind, m[0]]; break; }
    }
    if (hit === null || hit[0] === 'name') {
      plain += hit === null ? code[i] : hit[1];
      i += hit === null ? 1 : hit[1].length;
      continue;
    }
    if (plain !== '') { out.push(plain); plain = ''; }
    out.push(<span key={i} className={`hl-${hit[0]}`}>{hit[1]}</span>);
    i += hit[1].length;
  }
  if (plain !== '') out.push(plain);
  return out;
};

export { highlight };
