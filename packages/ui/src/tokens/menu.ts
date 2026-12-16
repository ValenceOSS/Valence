const MENU = {
  content: [
    'z-50 valence-menu min-w-52 overflow-hidden rounded-[calc((var(--radius-lg)+0.5rem)*min(var(--radius-scale),1))] p-2 text-sm text-text outline-none',
    'coarse:min-w-72 coarse:p-2.5 coarse:text-base',
  ].join(' '),
  group: 'relative z-10 flex flex-col',
  groupAfterFirst: 'mt-2 border-t border-[var(--surface-line)] pt-2',
  label: 'px-3 pb-1 pt-2 text-[0.8125rem] font-medium text-text-muted',
  cardLabel:
    'px-3 pb-1.5 pt-1 text-[0.6875rem] font-medium tracking-wider text-text-muted uppercase',
  card: 'flex flex-col rounded-2xl border border-[var(--card-face-line)] bg-[var(--card-face)] p-1',
  cardItem: [
    'relative isolate flex h-10 cursor-default items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none',
    'transition-colors duration-[var(--duration-fast)] data-[highlighted]:bg-[var(--surface-hover)]',
    'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40',
  ].join(' '),
  cardItemAfterFirst:
    'before:pointer-events-none before:absolute before:end-3 before:start-10 before:top-0 before:h-px before:bg-[var(--card-face-line)] data-[highlighted]:before:opacity-0 [[data-highlighted]+&]:before:opacity-0',
  stickyLabel: [
    'sticky top-0 z-30 px-3 pb-1 pt-2',
    'bg-[var(--menu-surface)] text-[0.8125rem] font-medium text-text-muted',
  ].join(' '),
  item: [
    'flex min-h-9 cursor-default items-center gap-3 rounded-lg px-3 py-1.5 outline-none',
    'coarse:gap-4 coarse:px-4 coarse:py-3.5',
    'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40',
  ].join(' '),
  nested: [
    'ps-7 text-text-muted coarse:ps-8',
    'data-[state=checked]:text-text data-[highlighted]:text-text',
  ].join(' '),
  separator: 'mx-3 my-1 h-px bg-[var(--surface-line)]',
  itemDestructive: 'text-danger',
  itemPlain: 'text-text',
  marker: 'flex w-3.5 shrink-0 items-center justify-center text-text',
  dot: 'size-1.5 rounded-full bg-current',
  icon: 'flex size-4 shrink-0 items-center justify-center text-text coarse:size-5',
  itemLabel: 'flex-1 truncate text-start',
  detail: 'shrink-0 ps-4 text-[0.8125rem] text-text-muted',
  hint: 'flex shrink-0 items-center text-text-muted',
} as const;

export { MENU };
