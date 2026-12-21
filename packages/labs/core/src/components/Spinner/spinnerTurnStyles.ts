import { cva } from 'class-variance-authority';

const spinnerTurnStyles = cva('origin-[12px_12px] [transform:rotate(-90deg)]', {
  variants: {
    motion: {
      spinning:
        'animate-[v-spinner-turn_1.1s_linear_infinite] motion-reduce:animate-[v-spinner-turn_3s_linear_infinite]',
      pending: 'animate-[v-spinner-turn_6s_linear_infinite]',
      still:
        'animate-[v-spinner-turn_1.1s_linear_infinite_paused] motion-reduce:animate-[v-spinner-turn_3s_linear_infinite_paused]',
      known: 'animate-none',
    },
  },
});

export { spinnerTurnStyles };
