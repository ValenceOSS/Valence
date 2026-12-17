const LIMIT = 44;
const OPEN = '({[<';
const CLOSE = ')}]>';

const topLevel = (text: string, at: (i: number) => boolean) => {
  const cuts: number[] = [];
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (OPEN.includes(text[i] ?? '') && text[i - 1] !== '=') depth += 1;
    else if (CLOSE.includes(text[i] ?? '') && text[i - 1] !== '=') depth -= 1;
    else if (depth === 0 && at(i)) cuts.push(i);
  }
  return cuts;
};

const closing = (text: string, open: number) => {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (OPEN.includes(text[i] ?? '') && text[i - 1] !== '=') depth += 1;
    else if (CLOSE.includes(text[i] ?? '') && text[i - 1] !== '=') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
};

/** Lays a long TypeScript type out across lines the way a code formatter would: a union one member a line, and a long bracket one item a line, indented. */
const formatType = (text: string, pad = ''): string => {
  const whole = text.trim();
  const type =
    pad === '' && whole.startsWith('(') && closing(whole, 0) === whole.length - 1
      ? whole.slice(1, -1).trim()
      : whole;
  if (type.length <= LIMIT) return type;
  const bars = topLevel(type, (i) => type.startsWith(' | ', i));
  if (bars.length > 0) {
    const parts = [0, ...bars].map((cut, n) =>
      type.slice(n === 0 ? 0 : cut + 3, bars[n] ?? type.length),
    );
    return parts
      .map((part, n) => (n === 0 ? '' : `\n${pad}  | `) + formatType(part, `${pad}    `))
      .join('');
  }
  const open = [...type].findIndex((c, i) => OPEN.includes(c) && type[i - 1] !== '=');
  const shut = open === -1 ? -1 : closing(type, open);
  if (shut === -1) return type;
  const inner = type.slice(open + 1, shut);
  const items = [0, ...topLevel(inner, (i) => inner[i] === ',' || inner[i] === ';')]
    .map((cut, n, all) => inner.slice(n === 0 ? 0 : cut + 1, all[n + 1] ?? inner.length).trim())
    .filter((item) => item !== '');
  const sep = inner.includes(';') ? ';' : ',';
  const body = items.map((item) => `${pad}  ${formatType(item, `${pad}  `)}`).join(`${sep}\n`);
  return `${type.slice(0, open + 1)}\n${body}\n${pad}${type[shut]}${type.slice(shut + 1).startsWith(' ') ? ' ' : ''}${formatType(type.slice(shut + 1), pad)}`;
};

export { formatType };
