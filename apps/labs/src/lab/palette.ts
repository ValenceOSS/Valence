type Swatch = { name: string; note?: string | undefined };
type Family = { title: string; note: string; swatches: readonly Swatch[] };
type Role = { name: string; light: string; dark: string; use: string };

const FAMILIES: readonly Family[] = [
  {
    title: 'Light neutrals',
    note: 'The page, cards, borders and text in light mode.',
    swatches: [
      { name: 'white' },
      { name: 'mist' },
      { name: 'fog' },
      { name: 'stone' },
      { name: 'ink' },
    ],
  },
  {
    title: 'Dark neutrals',
    note: 'The same jobs in dark mode.',
    swatches: [
      { name: 'void' },
      { name: 'carbon' },
      { name: 'graphite' },
      { name: 'ash' },
      { name: 'cloud' },
    ],
  },
  {
    title: 'Blurple',
    note: 'The brand blue. blurple-ink is the slightly deeper shade used for the accent in light mode.',
    swatches: [
      { name: 'blurple' },
      { name: 'blurple-ink' },
      ...['50', '100', '200', '300', '400', '500', '600', '700', '800'].map((s) => ({
        name: `blurple-${s}`,
      })),
    ],
  },
  ...(
    [
      ['mint', 'Success'],
      ['lemon', 'Warning'],
      ['peach', 'Attention'],
      ['coral', 'Error'],
      ['periwinkle', 'Info'],
    ] as const
  ).map(([hue, role]) => ({
    title: hue[0]!.toUpperCase() + hue.slice(1),
    note: `${role}. The fill is for chips, bars and dots; mark for rings, icons and borders; ink for text in light mode; deep for text on the fill.`,
    swatches: [
      { name: hue, note: 'fill' },
      { name: `${hue}-mark`, note: 'mark' },
      { name: `${hue}-ink`, note: 'ink' },
      { name: `${hue}-deep`, note: 'deep' },
    ],
  })),
];

const ROLES: readonly Role[] = [
  { name: 'surface', light: 'mist', dark: 'void', use: 'The page' },
  { name: 'raised', light: 'white', dark: 'carbon', use: 'Cards, popups and menus' },
  { name: 'border', light: 'fog', dark: 'graphite', use: 'Borders and dividers' },
  { name: 'text', light: 'ink', dark: 'cloud', use: 'Body text and icons' },
  { name: 'muted', light: 'stone', dark: 'ash', use: 'Secondary text' },
  { name: 'primary', light: 'ink', dark: 'white', use: 'Primary buttons and selected states' },
  { name: 'on-primary', light: 'white', dark: 'void', use: 'Text on primary' },
  { name: 'accent', light: 'blurple-ink', dark: 'blurple', use: 'Links, focus and brand moments' },
  { name: 'success', light: 'mint', dark: 'mint', use: 'Fills: done, healthy, online' },
  { name: 'success-on', light: 'mint-deep', dark: 'mint-deep', use: 'Text on a success fill' },
  { name: 'success-ink', light: 'mint-ink', dark: 'mint', use: 'Success text' },
  { name: 'warning', light: 'lemon', dark: 'lemon', use: 'Fills: needs a look soon' },
  { name: 'warning-on', light: 'lemon-deep', dark: 'lemon-deep', use: 'Text on a warning fill' },
  { name: 'warning-ink', light: 'lemon-ink', dark: 'lemon', use: 'Warning text' },
  { name: 'attention', light: 'peach', dark: 'peach', use: 'Fills: degraded, waiting' },
  {
    name: 'attention-on',
    light: 'peach-deep',
    dark: 'peach-deep',
    use: 'Text on an attention fill',
  },
  { name: 'attention-ink', light: 'peach-ink', dark: 'peach', use: 'Attention text' },
  { name: 'error', light: 'coral', dark: 'coral', use: 'Fills: failed, destructive' },
  { name: 'error-on', light: 'coral-deep', dark: 'coral-deep', use: 'Text on an error fill' },
  { name: 'error-ink', light: 'coral-ink', dark: 'coral', use: 'Error text' },
  { name: 'info', light: 'periwinkle', dark: 'periwinkle', use: 'Fills: news, in progress' },
  {
    name: 'info-on',
    light: 'periwinkle-deep',
    dark: 'periwinkle-deep',
    use: 'Text on an info fill',
  },
  { name: 'info-ink', light: 'periwinkle-ink', dark: 'periwinkle', use: 'Info text' },
];

export { FAMILIES, ROLES };
export type { Family, Role, Swatch };
