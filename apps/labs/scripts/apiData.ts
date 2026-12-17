import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { FAMILIES } from './FAMILIES';

type Prop = {
  name: string;
  type: string;
  required: boolean;
  fallback: string;
  about: string;
  ours?: boolean;
};
type Attr = { name: string; about: string };
type Base = { part: string; about: string; docs: string; props: Prop[]; data: Attr[] };
type Part = { name: string; about: string; file: string; props: Prop[]; base: Base[] };

const ID = 'virtual:lab-api';
const LABS = join(process.cwd(), '../../packages/labs');
const BASE = join(process.cwd(), 'node_modules/@base-ui/react');

const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

const closing = (text: string, from: number) => {
  let depth = 0;
  for (let i = from; i < text.length; i += 1) {
    const c = text[i] ?? '';
    if (c === '{' || c === '(' || c === '<' || c === '[') depth += 1;
    else if (c === '}' || c === ')' || c === '>' || c === ']') {
      if (text[i - 1] !== '=') depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
};

const members = (body: string) => {
  const out: { name: string; type: string; required: boolean; doc: string }[] = [];
  let depth = 0;
  let start = 0;
  const parts: string[] = [];
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i] ?? '';
    if (c === '/' && body[i + 1] === '*') {
      const shut = body.indexOf('*/', i + 2);
      i = shut === -1 ? body.length : shut + 1;
      continue;
    }
    if ('{(<['.includes(c)) depth += 1;
    else if ('})>]'.includes(c) && body[i - 1] !== '=') depth -= 1;
    else if (c === ';' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  let doc = '';
  for (const raw of parts) {
    const piece = raw.trim();
    if (piece === '') continue;
    const docs = piece.match(/\/\*\*([\s\S]*?)\*\//g);
    if (docs) doc = docs.join(' ');
    const rest = piece.replace(/\/\*\*[\s\S]*?\*\//g, '').trim();
    const m = rest.match(/^(?:readonly\s+)?['"]?([A-Za-z_$][\w$-]*)['"]?(\?)?\s*:\s*([\s\S]+)$/);
    if (!m) continue;
    out.push({
      name: m[1] ?? '',
      required: m[2] === undefined,
      type: squash(m[3] ?? '').replace(/\s*\|\s*undefined$/, ''),
      doc,
    });
    doc = '';
  }
  return out;
};

const docText = (doc: string) =>
  squash(
    doc
      .replace(/\/\*\*|\*\//g, '')
      .replace(/^\s*\*\s?/gm, ' ')
      .replace(/@\w+[\s\S]*$/, '')
      .replace(/Documentation:[\s\S]*$/, '')
      .replace(/export declare const[\s\S]*$/, ''),
  );
const docDefault = (doc: string) => squash(doc.match(/@default\s+([^\n*]+)/)?.[1] ?? '');

const baseFile = (space: string, part: string, kind: string) => {
  const want = `${space}${part}${kind}.d.ts`;
  const walk = (dir: string): string | null => {
    if (!existsSync(dir)) return null;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const at = join(dir, entry.name);
      if (entry.isDirectory()) {
        const hit = walk(at);
        if (hit) return hit;
      } else if (entry.name === want) return at;
    }
    return null;
  };
  return walk(BASE);
};

const baseOf = (space: string, part: string, passed: Set<string>): Base | null => {
  const file = baseFile(space, part, '');
  if (file === null) return null;
  const text = readFileSync(file, 'utf8');
  const lead = text.match(/\/\*\*([\s\S]*?)\*\/\s*export declare const/)?.[0] ?? '';
  const about = docText(lead);
  const docs = lead.match(/\((https:\/\/base-ui\.com[^)\s]+)\)/)?.[1] ?? '';
  const head = text.search(new RegExp(`export interface ${space}${part}Props\\b[^{]*\\{`));
  const props: Prop[] = [];
  if (head !== -1) {
    const open = text.indexOf('{', head);
    for (const m of members(text.slice(open + 1, closing(text, open)))) {
      props.push({
        name: m.name,
        type: m.type,
        required: m.required,
        fallback: docDefault(m.doc),
        about: docText(m.doc),
        ours: passed.has(m.name),
      });
    }
  }
  const data: Attr[] = [];
  const dataFile = baseFile(space, part, 'DataAttributes');
  if (dataFile !== null) {
    const dt = readFileSync(dataFile, 'utf8');
    for (const m of dt.matchAll(/\/\*\*([\s\S]*?)\*\/\s*export declare const \w+ = "([^"]+)"/g))
      data.push({ name: m[2] ?? '', about: docText(m[1] ?? '') });
    for (const m of dt.matchAll(/\/\*\*([\s\S]*?)\*\/\s*(\w+) = "([^"]+)"/g))
      data.push({ name: m[3] ?? '', about: docText(m[1] ?? '') });
  }
  return { part: `${space}.${part}`, about, docs, props, data };
};

const defaultsOf = (source: string, name: string) => {
  const found: Record<string, string> = {};
  const at = source.search(new RegExp(`const ${name}\\s*=\\s*(?:<[^>]*>)?\\(\\{`));
  if (at === -1) return found;
  const open = source.indexOf('{', at);
  const body = source.slice(open + 1, closing(source, open));
  for (const m of body.matchAll(
    /([A-Za-z_$][\w$]*)(?:\s*:\s*[A-Za-z_$][\w$]*)?\s*=\s*('[^']*'|"[^"]*"|-?[\d.]+|true|false|null|\[\]|[A-Za-z_$][\w$.]*)/g,
  ))
    found[m[1] ?? ''] = m[2] ?? '';
  return found;
};

const typesIn = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.types.ts'))
        .map((f) => readFileSync(join(dir, f), 'utf8'))
        .join('\n')
    : '';

const partsOf = (folder: string): Part[] => {
  const dirs = (FAMILIES[folder] ?? []).map((at) => join(LABS, at));
  const types = dirs.map(typesIn).join('\n');
  return dirs
    .flatMap((dir) => partsIn(dir, types))
    .sort(
      (a, b) => rankOf(folder, a.name) - rankOf(folder, b.name) || a.name.localeCompare(b.name),
    );
};

const rankOf = (folder: string, n: string) => {
  const order = [
    '',
    'Root',
    'Provider',
    'Trigger',
    'Popup',
    'Content',
    'Header',
    'Title',
    'Subtitle',
    'Item',
    'Footer',
  ];
  const i = order.findIndex((o) => n === folder + o);
  return i === -1 ? order.length : i;
};

const partsIn = (dir: string, types: string): Part[] => {
  if (!existsSync(dir)) return [];
  const out: Part[] = [];
  for (const file of readdirSync(dir).filter(
    (f) => /^[A-Z]\w*\.tsx$/.test(f) && !f.endsWith('.test.tsx'),
  )) {
    const name = file.replace('.tsx', '');
    const source = readFileSync(join(dir, file), 'utf8');
    const local = `${source}\n${types}`;
    const decl = local.search(new RegExp(`type ${name}Props(?:<[^=]*>)?\\s*=`));
    const about = docText(
      source.match(
        new RegExp(`/\\*\\*((?:(?!\\*/)[^])*)\\*/\\s*(?:const|function) ${name}\\b`),
      )?.[1] ?? '',
    );
    if (decl === -1 && about === '') continue;
    const fallbacks = defaultsOf(source, name);
    const props: Prop[] = [];
    const objectOf = (at: number) => {
      const open = local.indexOf('{', at);
      const head = local.slice(at, open);
      if (open === -1 || head.includes(';')) return { head, body: '' };
      return { head, body: local.slice(open + 1, closing(local, open)) };
    };
    if (decl !== -1) {
      const { head, body } = objectOf(decl);
      const extra = [...head.replace(/<[^>]*>/g, '').matchAll(/\b([A-Z]\w*)\b/g)]
        .map((m) => m[1] ?? '')
        .filter((t) => t !== `${name}Props`);
      const bodies = [body];
      for (const t of extra) {
        const at = local.search(new RegExp(`type ${t}\\s*=\\s*\\{`));
        if (at !== -1) bodies.push(objectOf(at).body);
      }
      for (const b of bodies)
        for (const m of members(b))
          if (!props.some((x) => x.name === m.name))
            props.push({
              name: m.name,
              type: m.type,
              required: m.required,
              fallback: fallbacks[m.name] ?? '',
              about: '',
            });
    }
    const base: Base[] = [];
    const alias = new Map<string, string>();
    for (const m of local.matchAll(
      /import (?:type )?\{([^}]+)\} from '@base-ui\/react\/[\w-]+'/g,
    )) {
      for (const piece of (m[1] ?? '').split(',')) {
        const [real, as] = piece.trim().split(/\s+as\s+/);
        if (real) alias.set(as ?? real, real);
      }
    }
    const seen = new Set<string>();
    const add = (space: string, part: string, passed: Set<string>) => {
      const real = alias.get(space);
      if (real === undefined || seen.has(`${real}.${part}`)) return;
      seen.add(`${real}.${part}`);
      const found = baseOf(real, part, passed);
      if (found) base.push(found);
    };
    for (const m of source.matchAll(/<([A-Z]\w*)\.([A-Z]\w*)\b([^>]*)/g))
      add(
        m[1] ?? '',
        m[2] ?? '',
        new Set([...(m[3] ?? '').matchAll(/\s([a-zA-Z][\w-]*)=/g)].map((q) => q[1] ?? '')),
      );
    if (decl !== -1)
      for (const m of objectOf(decl).head.matchAll(/typeof ([A-Z]\w*)\.([A-Z]\w*)/g))
        add(m[1] ?? '', m[2] ?? '', new Set());
    for (const p of props) {
      if (p.about !== '') continue;
      const twin = base.flatMap((b) => b.props).find((b) => b.name === p.name);
      if (twin) p.about = twin.about;
    }
    if (props.length || base.length)
      out.push({
        name,
        about,
        file: `${dir.split('/components/').pop() ?? ''}/${file}`,
        props,
        base,
      });
  }
  return out;
};

const apiData = (): Plugin => ({
  name: 'lab-api-data',
  resolveId: (id) => (id === ID ? `\0${ID}` : null),
  load(id) {
    if (id !== `\0${ID}`) return null;
    const all: Record<string, Part[]> = {};
    for (const folder of Object.keys(FAMILIES)) all[folder] = partsOf(folder);
    return `export const API = ${JSON.stringify(all)};`;
  },
  handleHotUpdate({ file, server }) {
    if (!file.includes('/packages/labs/')) return;
    const mod = server.moduleGraph.getModuleById(`\0${ID}`);
    if (mod) server.moduleGraph.invalidateModule(mod);
  },
});

export { apiData };
export type { Attr, Base, Part, Prop };
