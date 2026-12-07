const WALLPAPER_SET = [
  { id: 'tide-dark', name: 'Tide', look: 'Dark', file: 'tide-dark' },
  { id: 'dots-rise-light', name: 'Dots, rising', look: 'Light', file: 'dots-rise-light' },
  { id: 'dots-rise-dark', name: 'Dots, rising', look: 'Dark', file: 'dots-rise-dark' },
  { id: 'dots-field-light', name: 'Dots, field', look: 'Light', file: 'dots-field-light' },
  { id: 'dots-field-dark', name: 'Dots, field', look: 'Dark', file: 'dots-field-dark' },
] as const;

const WALLPAPER_SIZES = [
  { id: '16x9', label: '16:9' },
  { id: 'mac', label: 'Mac' },
  { id: '21x9', label: '21:9' },
  { id: '9x16', label: 'Phone' },
] as const;

export { WALLPAPER_SET, WALLPAPER_SIZES };
