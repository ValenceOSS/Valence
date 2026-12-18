import { Field as BaseField } from '@base-ui/react/field';
import type { SchemaOutcome } from '@ValenceLabs/core/components/Form/StandardSchema';
import type { FieldProps, ValidityKey } from './Field.types';
import './field.css';

const KEYS: readonly ValidityKey[] = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooShort',
  'tooLong',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
];

const messagesOf = (outcome: SchemaOutcome) =>
  outcome.issues === undefined || outcome.issues.length === 0
    ? null
    : outcome.issues.map((i) => i.message);

/** One question in a form: its label, what it means, the control that answers it, and what is wrong with the answer. */
const Field = ({
  label,
  optional,
  description,
  error,
  schema,
  messages,
  validate,
  aside,
  hideLabel = false,
  className,
  children,
  invalid,
  ...rest
}: FieldProps) => {
  const check: FieldProps['validate'] =
    schema === undefined
      ? validate
      : (value, all) => {
          const outcome = schema['~standard'].validate(value);
          const rest = () => (validate === undefined ? null : validate(value, all));
          return outcome instanceof Promise
            ? outcome.then((o) => messagesOf(o) ?? rest())
            : (messagesOf(outcome) ?? rest());
        };
  return (
    <BaseField.Root
      {...rest}
      {...(check === undefined ? {} : { validate: check })}
      invalid={invalid ?? (error === undefined ? undefined : true)}
      className={['v-field', className].filter(Boolean).join(' ')}
    >
      <div className="v-field-head" data-hidden={hideLabel || undefined}>
        <BaseField.Label className="v-field-label">
          {label}
          {optional === undefined ? null : <span className="v-label-optional">{optional}</span>}
        </BaseField.Label>
        {aside === undefined ? null : <span className="v-field-aside">{aside}</span>}
      </div>
      {description === undefined ? null : (
        <BaseField.Description className="v-field-note">{description}</BaseField.Description>
      )}
      {children}
      <div className="v-field-error-wrap">
        <BaseField.Validity>
          {(state) => {
            const own =
              messages === undefined
                ? undefined
                : KEYS.find((k) => messages[k] !== undefined && state.validity[k]);
            const text = error ?? (own === undefined ? undefined : messages?.[own]);
            return (
              <BaseField.Error
                className="v-field-error"
                aria-live="polite"
                {...(error === undefined ? {} : { match: true })}
                {...(text === undefined ? {} : { children: text })}
              />
            );
          }}
        </BaseField.Validity>
      </div>
    </BaseField.Root>
  );
};
Field.displayName = 'Field';

export { Field };
