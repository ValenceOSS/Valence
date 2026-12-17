declare module 'node:fs' {
  type Entry = { name: string; isDirectory: () => boolean };
  function existsSync(path: string): boolean;
  function readFileSync(path: string, encoding: 'utf8'): string;
  function readdirSync(path: string): string[];
  function readdirSync(path: string, options: { withFileTypes: true }): Entry[];
  export { existsSync, readdirSync, readFileSync };
}
declare module 'node:path' {
  function join(...parts: string[]): string;
  export { join };
}
declare const process: { cwd: () => string };
