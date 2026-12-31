import { cva } from 'class-variance-authority';

const segmentStyles = cva(
  'v-segment relative z-1 inline-flex h-(--h) shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[calc(var(--h)*var(--round))] [.v-toggle-group[data-shape=pill]>&]:rounded-full [padding:0_var(--px)] [border:0] [background:none] [font:600_var(--fs)/1_var(--font-sans)] whitespace-nowrap text-muted [outline:none] [transition:color_0.15s_ease,scale_0.12s_ease] [&_.v-ic]:size-[calc(var(--fs)+1px)] hover:text-text [&&[data-pressed]]:text-[var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] [&:active:not([data-disabled])]:[scale:0.96] motion-reduce:active:[scale:1] focus-visible:[box-shadow:0_0_0_2px_var(--color-ring)] data-disabled:cursor-not-allowed data-disabled:opacity-45 data-icon-only:w-(--h) data-icon-only:p-0 [&[data-icon-only]_.v-ic]:size-[calc(var(--fs)+4px)] [.v-toggle-group[data-tone=card]>&]:[font-weight:500] [.v-toggle-group[data-tone=card]>&[data-pressed]]:text-text [.v-toggle-group[data-fill]>&]:flex-1 [.v-toggle-group[data-fill]>&]:justify-center',
);

export { segmentStyles };
