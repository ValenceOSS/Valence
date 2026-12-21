import { cva } from 'class-variance-authority';

const albumCardStyles = cva(
  'group/album flex h-auto w-full min-w-0 flex-col items-stretch justify-start gap-0 text-start whitespace-normal [&>.v-btn-text]:contents focus-visible:outline-offset-4 active:not-data-disabled:not-data-[variant=link]:[transform:scale(0.98)]',
);

export { albumCardStyles };
