import { cva } from 'class-variance-authority';

const photoViewerThumbStyles = cva(
  'h-14 w-11 flex-none overflow-hidden rounded-[calc(14px*var(--round))] opacity-55 [transition:opacity_0.15s_ease,box-shadow_0.15s_ease] pointer-fine:hover:opacity-90 data-current:opacity-100 data-current:[box-shadow:0_0_0_2px_var(--photo-thumb-ring)] focus-visible:outline-offset-2',
);

export { photoViewerThumbStyles };
