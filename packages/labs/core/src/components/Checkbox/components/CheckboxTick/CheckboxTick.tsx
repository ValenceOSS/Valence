/** The tick and the dash a checkbox draws, each stroked on when its state turns on. */
const CheckboxTick = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path className="v-check-tick" d="M3.6 8.4 6.6 11.3 12.4 4.9" pathLength={1} />
    <path className="v-check-dash" d="M4.2 8h7.6" pathLength={1} />
  </svg>
);
CheckboxTick.displayName = 'CheckboxTick';

export { CheckboxTick };
