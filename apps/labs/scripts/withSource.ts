const tagEnd = (code: string, from: number) => {
  let depth = 0;
  let quote = '';
  for (let i = from; i < code.length; i += 1) {
    const c = code[i];
    if (quote !== '') {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    else if (c === '>' && depth === 0) return i;
  }
  return -1;
};

const dedent = (text: string) => {
  const lines = text
    .replace(/^\s*\n/, '')
    .replace(/\n\s*$/, '')
    .split('\n');
  const indent = Math.min(
    ...lines.filter((l) => l.trim() !== '').map((l) => l.match(/^ */)?.[0].length ?? 0),
  );
  return lines.map((l) => l.slice(indent)).join('\n');
};

const WIDTH = 72;

const topLevel = (text: string, at: (i: number) => boolean) => {
  const cuts: number[] = [];
  let depth = 0;
  let quote = '';
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quote !== '') {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
      continue;
    }
    if (depth === 0 && at(i)) cuts.push(i);
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
  }
  return cuts;
};

const splitAt = (text: string, cuts: number[]) => {
  const out: string[] = [];
  let from = 0;
  for (const cut of cuts) {
    out.push(text.slice(from, cut));
    from = cut;
  }
  out.push(text.slice(from));
  return out.map((piece) => piece.trim()).filter((piece) => piece !== '');
};

const isOpening = (piece: string) =>
  /^<[A-Za-z]/.test(piece) && !piece.endsWith('/>') && !/<\/[\w.]*>$/.test(piece);

const breakTag = (indent: string, piece: string) => {
  const name = piece.match(/^<[\w.]+/)?.[0];
  if (name === undefined) return [indent + piece];
  const shut = topLevel(piece, (i) => piece[i] === '>' && piece[i - 1] !== '=')[0];
  if (shut === undefined) return [indent + piece];
  const selfClosing = piece[shut - 1] === '/';
  const inner = piece.slice(name.length, selfClosing ? shut - 1 : shut).trim();
  if (inner === '') return [indent + piece];
  const attrs = splitAt(
    inner,
    topLevel(
      inner,
      (i) =>
        inner[i] === ' ' &&
        inner[i - 1] !== ' ' &&
        inner[i + 1] !== ' ' &&
        inner[i + 1] !== '=' &&
        inner[i - 1] !== '=',
    ).map((i) => i + 1),
  );
  const rest = piece.slice(shut + 1).trim();
  return [
    indent + name,
    ...attrs.map((a) => `${indent}  ${a}`),
    indent + (selfClosing ? '/>' : '>') + rest,
  ];
};

const format = (code: string) =>
  code
    .split('\n')
    .flatMap((line) => {
      if (line.length <= WIDTH) return [line];
      const indent = line.match(/^ */)?.[0] ?? '';
      const body = line.trim();
      const pieces = splitAt(
        body,
        topLevel(
          body,
          (i) =>
            i > 0 &&
            ((body[i] === '<' &&
              (body[i - 1] === '>' || body[i - 1] === '}') &&
              body[i - 2] !== '=') ||
              (body[i] === '{' && body[i - 1] === '>' && body[i - 2] !== '=')),
        ),
      );
      const out: string[] = [];
      let depth = 0;
      for (const piece of pieces) {
        if (piece.startsWith('</')) depth = Math.max(0, depth - 1);
        const pad = indent + '  '.repeat(depth);
        out.push(
          ...((pad + piece).length > WIDTH && piece.startsWith('<')
            ? breakTag(pad, piece)
            : [pad + piece]),
        );
        if (isOpening(piece) && !/<\/[\w.]*>$/.test(piece)) depth += 1;
      }
      return out;
    })
    .join('\n');

const localSource = (code: string, body: string) => {
  const names = [...body.matchAll(/<([A-Z]\w*)\s*\/>/g)]
    .map((m) => m[1])
    .filter((n) => new RegExp(`^const ${n} = `, 'm').test(code));
  const name =
    names.length === 1 && body.replace(/<[^>]*>/g, '').trim() === '' ? names[0] : undefined;
  if (name === undefined) return body;
  const start = code.search(new RegExp(`^const ${name} = `, 'm'));
  if (start === -1) return body;
  const next = code
    .slice(start + 1)
    .search(/\n(?=const |function |export |type |\S+\.displayName)/);
  return code.slice(start, next === -1 ? undefined : start + 1 + next).trim();
};

/** Gives every Demo on a page the source of the example it holds, laid out to read, as its code prop. */
const withSource = (code: string) => {
  let out = '';
  let at = 0;
  const open = /<Demo(?=[\s>])/g;
  for (let m = open.exec(code); m !== null; m = open.exec(code)) {
    const end = tagEnd(code, m.index + 5);
    if (end === -1 || code[end - 1] === '/') continue;
    const close = code.indexOf('</Demo>', end);
    if (close === -1) continue;
    out +=
      code.slice(at, end) +
      ` code={${JSON.stringify(format(localSource(code, dedent(code.slice(end + 1, close)))))}}`;
    at = end;
    open.lastIndex = close;
  }
  return out + code.slice(at);
};

export { withSource };
