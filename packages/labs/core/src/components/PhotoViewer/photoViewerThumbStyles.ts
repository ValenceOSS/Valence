import { cva } from 'class-variance-authority';

const photoViewerThumbStyles = cva(
  'relative size-11 flex-none overflow-hidden rounded-[calc(24px*var(--round))] opacity-60 [transition:opacity_0.15s_ease,scale_var(--bounce-dur)_var(--bounce-ease),box-shadow_0.15s_ease] pointer-fine:hover:opacity-90 data-current:opacity-100 data-current:[scale:1.08] data-current:[box-shadow:0_0_0_2px_var(--color-accent)] focus-visible:outline-offset-2 motion-reduce:data-current:[scale:1]',
);

export { photoViewerThumbStyles };
