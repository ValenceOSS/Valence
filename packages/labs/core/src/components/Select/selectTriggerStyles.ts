import { cva } from 'class-variance-authority';

const selectTriggerStyles = cva(
  'v-select cursor-pointer bg-field [--edge:color-mix(in_oklab,var(--color-text)_6%,transparent)] text-start select-none [-webkit-tap-highlight-color:transparent] transition-[box-shadow,background-color,outline-color,transform] duration-[0.15s,0.15s,0.15s,var(--bounce-dur)] ease-[ease,ease,ease,var(--bounce-ease)] active:not-data-disabled:[transform:scale(0.97)] active:not-data-disabled:[transition-duration:0.15s,0.15s,0.15s,0.1s] [&&[data-readonly]:active]:[transform:none] focus-visible:[outline:var(--focus-ring)] data-invalid:focus-visible:outline-(--color-error-mark) [&:where([data-popup-open]):not([data-invalid],[data-disabled],[data-readonly])]:[--edge:color-mix(in_srgb,var(--color-text)_40%,transparent)] [&:where([data-invalid]):not([data-disabled],[data-readonly])]:[--edge:var(--color-error-mark)] [&:where([data-disabled]):not([data-readonly])]:bg-wash [&:where([data-disabled]):not([data-readonly])]:[--edge:transparent] [&:where([data-disabled]):not([data-readonly])]:text-muted [&:where([data-disabled]):not([data-readonly])]:cursor-not-allowed data-readonly:bg-field data-readonly:[--edge:transparent] data-readonly:cursor-default data-readonly:select-none pointer-fine:hover:[&&[data-readonly]]:[--edge:transparent] data-anchor:z-60',
);

export { selectTriggerStyles };
