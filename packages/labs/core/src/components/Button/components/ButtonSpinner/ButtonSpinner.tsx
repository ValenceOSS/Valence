import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';

type ButtonSpinnerProps = {
  label: string;
};

/** Covers a busy button with a spinner sized to its text, while the rest of its face is hidden. */
const ButtonSpinner = ({ label }: ButtonSpinnerProps) => (
  <span
    data-slot="busy"
    className="pointer-events-none absolute inset-0 flex items-center justify-center [&_.v-spinner]:[--size:calc(var(--fs)*1.2)]"
    aria-hidden="true"
  >
    <Spinner label={label} />
  </span>
);
ButtonSpinner.displayName = 'ButtonSpinner';

export { ButtonSpinner };
