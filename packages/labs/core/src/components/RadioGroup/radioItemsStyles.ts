import { cva } from 'class-variance-authority';

const radioItemsStyles = cva('v-radio-items relative', {
  variants: {
    look: {
      plain: 'grid gap-2.5',
      rows: 'grid gap-0.5',
      tiles: 'grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2',
      swatches: 'flex flex-wrap gap-2.5',
      cards: 'grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2',
      pictures: 'grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-x-2 gap-y-4',
    },
  },
});

export { radioItemsStyles };
