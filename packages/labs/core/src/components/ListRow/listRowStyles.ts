import { cva } from 'class-variance-authority';

const listRowStyles = cva(
  'group/row v-list-row m-0 flex min-h-14 min-w-0 items-center gap-x-4 gap-y-3 [border:0] px-0 py-3',
  {
    variants: {
      inline: {
        true: '',
        false:
          '[@container(max-width:520px)]:has-[>[role=group]_:not(.v-switch,.v-switch_*)]:flex-wrap',
      },
    },
    defaultVariants: { inline: false },
  },
);

export { listRowStyles };
