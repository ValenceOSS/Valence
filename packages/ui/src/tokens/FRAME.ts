const FRAME = {
  shell:
    'border border-[var(--card-line)] bg-[var(--frame-card)] p-1 shadow-[var(--shadow-overlay)]',
  face: 'relative isolate flex min-h-0 flex-1 flex-col overflow-hidden rounded-none bg-[var(--card-face)] shadow-[inset_0_0_0_1px_var(--surface-card-line)] [--card-shell:var(--frame-card)] sm:rounded-xl',
  risingShell: 'rounded-t-2xl rounded-b-none border-b-0 pb-0 sm:rounded-b-none',
  risingFace: 'rounded-t-xl rounded-b-none sm:rounded-b-none',
} as const;

export { FRAME };
