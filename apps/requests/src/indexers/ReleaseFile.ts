type OneFileOf = { path: string; name: string };

type ReleaseFile =
  | { kind: 'magnet'; url: string }
  | { kind: 'torrent'; bytes: Uint8Array; onlyFile?: OneFileOf }
  | { kind: 'nzb'; bytes: Uint8Array }
  | { kind: 'link'; url: string; name: string; sizeBytes: number }
  | { kind: 'found'; ref: string };

export type { OneFileOf, ReleaseFile };
