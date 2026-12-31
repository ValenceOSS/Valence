import { cva } from 'class-variance-authority';

const segmentMarkStyles = cva(
  'pointer-events-none absolute top-0 [left:0] z-0 rounded-[calc(var(--h)*var(--round))] bg-[var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] [.v-toggle-group[data-shape=pill]>&]:rounded-full [box-shadow:var(--segment-mark-shadow)] [transition:translate_0.26s_var(--bounce-ease),width_0.26s_var(--bounce-ease),opacity_0.15s_ease] data-still:[transition:none] motion-reduce:[transition:opacity_0.15s_ease] [.v-toggle-group[data-tone=card]>&]:bg-(--color-wash-hover) [.v-toggle-group[data-tone=card]>&]:[box-shadow:none]',
);

export { segmentMarkStyles };
