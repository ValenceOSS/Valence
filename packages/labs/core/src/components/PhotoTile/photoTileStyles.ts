import { cva } from 'class-variance-authority';

const photoTileStyles = cva(
  'group/tile relative isolate size-full overflow-hidden rounded-[calc(var(--tile-r,30px)*var(--round))] bg-wash select-none [-webkit-touch-callout:none] [transition:scale_var(--bounce-dur)_var(--bounce-ease)] after:pointer-events-none after:absolute after:inset-0 after:z-1 after:rounded-[inherit] after:[box-shadow:inset_0_0_0_3px_var(--color-accent)] after:bg-[color-mix(in_oklab,var(--color-accent)_14%,transparent)] after:opacity-0 after:[transition:opacity_0.15s_ease] data-selected:[scale:0.93] data-selected:after:opacity-100 motion-reduce:[transition:none] motion-reduce:data-selected:[scale:1]',
);

export { photoTileStyles };
