import { cva } from 'class-variance-authority';

const dropdownCardStyles = cva(
  'flex flex-col rounded-[calc(var(--item-r)+4px)] bg-[color-mix(in_oklab,var(--color-surface)_30%,transparent)] p-1 [&>.dd-item]:min-h-10 [&>.dd-item>svg]:text-text [&>.dd-item[data-tone=error]>svg]:text-text [&>.dd-item+.dd-item]:before:pointer-events-none [&>.dd-item+.dd-item]:before:absolute [&>.dd-item+.dd-item]:before:start-9 [&>.dd-item+.dd-item]:before:end-2.5 [&>.dd-item+.dd-item]:before:top-0 [&>.dd-item+.dd-item]:before:h-px [&>.dd-item+.dd-item]:before:bg-line [&>.dd-item+.dd-item]:before:transition-opacity [&>.dd-item+.dd-item]:before:duration-150 [&>.dd-item+.dd-item[data-highlighted]]:before:opacity-0 [&>.dd-item[data-highlighted]+.dd-item]:before:opacity-0',
);

export { dropdownCardStyles };
