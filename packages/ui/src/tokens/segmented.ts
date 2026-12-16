const SEGMENTED = {
  track:
    'valence-rail relative isolate flex w-fit max-w-full shrink-0 items-center overflow-x-auto rounded-md',
  trackSizes: {
    xs: '',
    sm: '',
    md: '',
  },
  item: [
    'relative flex shrink-0 cursor-pointer items-center rounded-md outline-none',
    'transition-colors duration-[var(--duration-instant)] ease-[var(--ease-out)]',
    'motion-reduce:transition-none',
    'text-text-muted hover:text-text focus-visible:text-text',
    'focus-visible:focus-ring-inset',
  ].join(' '),
  itemSizes: {
    xs: 'h-5 px-2.5 text-xs font-medium',
    sm: 'h-[26px] px-3 text-[0.8125rem] font-medium',
    md: 'h-9 px-4 text-sm',
  },
  tones: {
    inverted: {
      track: 'border border-[var(--surface-line)] bg-[var(--surface-track)]',
      mark: 'rounded-md border border-[var(--surface-line)] bg-[var(--surface-active)]',
      chosen: 'text-text hover:text-text focus-visible:text-text',
      words: '',
    },
    accent: {
      track: 'border border-[var(--surface-line)] bg-[var(--surface-track)]',
      mark: 'rounded-md border border-[var(--surface-line)] bg-[var(--surface-active)]',
      chosen: 'text-text hover:text-text focus-visible:text-text',
      words: '',
    },
    card: {
      track:
        'rounded-2xl border border-[var(--card-face-line)] bg-[var(--card-face)] p-1 [&>*]:h-9 [&>*]:rounded-xl [&>*]:text-sm',
      mark: 'rounded-xl bg-[var(--surface-active)]',
      chosen: 'text-text hover:text-text focus-visible:text-text',
      words: 'block [text-box:trim-both_cap_alphabetic]',
    },
  },
} as const;

export { SEGMENTED };
