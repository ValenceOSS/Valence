import { cva } from "class-variance-authority";

const checkBoxStyles = cva(
  "v-check-box relative m-0 box-border grid size-(--b) min-w-auto flex-none place-items-center border-0 bg-raised p-0 [font:inherit] text-[var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] [corner-shape:round] [box-shadow:inset_0_0_0_1px_var(--edge,color-mix(in_srgb,var(--color-text)_22%,transparent))] transition-[background-color,box-shadow,transform] duration-[0.15s,0.15s,var(--bounce-dur)] ease-[ease,ease,var(--bounce-ease)] after:absolute after:-inset-2 after:content-[''] data-checked:bg-[var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] data-checked:[--edge:transparent] data-indeterminate:bg-[var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] data-indeterminate:not-data-invalid:[--edge:transparent] data-invalid:not-data-checked:[--edge:var(--color-error-mark)] data-checked:animate-[v-check-pop_0.35s_var(--bounce-ease)] data-indeterminate:animate-[v-check-pop_0.35s_var(--bounce-ease)] motion-reduce:animate-none! pointer-fine:group-not-data-disabled/check:group-hover/check:not-data-checked:not-data-indeterminate:[--edge:color-mix(in_srgb,var(--color-text)_40%,transparent)] group-not-data-disabled/check:group-active/check:not-data-readonly:[transform:scale(0.88)] group-not-data-disabled/check:group-active/check:[transition-duration:0.15s,0.15s,0.1s] focus-visible:outline-offset-(--focus-offset) focus-visible:[outline:var(--focus-ring)] group-data-[look=card]/check:focus-visible:[outline:none]!",
  {
    variants: {
      shape: {
        box: "rounded-[calc(var(--b)*var(--round)*0.6)]",
        round: "rounded-[50%]",
      },
      described: {
        true: "mt-[calc((var(--fs)*1.35-var(--b))/2)]",
        false: "mt-0",
      },
    },
  },
);

export { checkBoxStyles };
