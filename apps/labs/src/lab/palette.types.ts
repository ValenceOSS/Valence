type Family = { title: string; note: string; swatches: readonly Swatch[] };

type Role = { name: string; light: string; dark: string; use: string };

type Swatch = { name: string; note?: string | undefined };

export type { Family, Role, Swatch };
