/** The tick and the dash a checkbox draws, each stroked on when its state turns on. */
const CheckboxTick = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path
      className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[0.1s] ease-[ease-out] group-data-checked/ind:group-not-data-indeterminate/ind:[stroke-dashoffset:0] group-data-checked/ind:group-not-data-indeterminate/ind:duration-[0.22s] group-data-checked/ind:group-not-data-indeterminate/ind:ease-[cubic-bezier(0.23,1,0.32,1)] group-data-checked/ind:group-not-data-indeterminate/ind:delay-[0.05s] motion-reduce:[transition:none]!"
      d="M3.6 8.4 6.6 11.3 12.4 4.9"
      pathLength={1}
    />
    <path
      className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[0.1s] ease-[ease-out] group-data-indeterminate/ind:[stroke-dashoffset:0] group-data-indeterminate/ind:duration-[0.18s] group-data-indeterminate/ind:ease-[cubic-bezier(0.23,1,0.32,1)] group-data-indeterminate/ind:delay-[0.04s] motion-reduce:[transition:none]!"
      d="M4.2 8h7.6"
      pathLength={1}
    />
  </svg>
);
CheckboxTick.displayName = 'CheckboxTick';

export { CheckboxTick };
