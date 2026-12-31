import { cva } from 'class-variance-authority';

const radioDotStyles = cva(
  "v-radio-dot [corner-shape:round] relative grid size-(--b) flex-none place-items-center rounded-[50%] bg-raised m-0 box-border min-w-auto border-0 p-0 [font:inherit] text-inherit [box-shadow:inset_0_0_0_1px_var(--edge,color-mix(in_srgb,var(--color-text)_22%,transparent))] transition-[background-color,box-shadow,transform] duration-[0.15s,0.15s,var(--bounce-dur)] ease-[ease,ease,var(--bounce-ease)] after:absolute after:-inset-2 after:content-[''] data-invalid:[--edge:var(--color-error-mark)] data-checked:bg-[var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] data-checked:not-data-invalid:[--edge:transparent] pointer-fine:group-not-data-disabled/radio:group-hover/radio:not-data-checked:[--edge:color-mix(in_srgb,var(--color-text)_40%,transparent)] group-not-data-disabled/radio:group-active/radio:[transform:scale(0.88)] group-not-data-disabled/radio:group-active/radio:[transition-duration:0.15s,0.15s,0.1s] focus-visible:outline-offset-(--focus-offset) focus-visible:[outline:var(--focus-ring)]",
  {
    variants: {
      described: {
        true: 'mt-[calc((var(--fs)*1.35-var(--b))/2)]',
        false: 'mt-0',
      },
    },
  },
);

export { radioDotStyles };
