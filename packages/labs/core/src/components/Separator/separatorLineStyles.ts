import { cva } from 'class-variance-authority';

const separatorLineStyles = cva('h-px flex-1 bg-(--sep)', {
  variants: {
    look: {
      line: '',
      dashed:
        'bg-transparent bg-[repeating-linear-gradient(to_right,var(--sep)_0_4px,transparent_4px_8px)]',
      fade: 'first:bg-transparent last:bg-transparent first:bg-[linear-gradient(to_right,transparent,var(--sep))] last:bg-[linear-gradient(to_left,transparent,var(--sep))]',
    },
  },
});

export { separatorLineStyles };
