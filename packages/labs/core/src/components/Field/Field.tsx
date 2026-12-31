import { Field as BaseField } from "@base-ui/react/field";
import type { SchemaOutcome } from "@ValenceLabs/core/components/Form/StandardSchema";
import type { FieldProps, ValidityKey } from "@ValenceLabs/core/components/Field/Field.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { fieldLabelStyles } from "@ValenceLabs/core/components/Field/fieldLabelStyles";
import { fieldNoteStyles } from "@ValenceLabs/core/components/Field/fieldNoteStyles";
import { fieldOptionalStyles } from "@ValenceLabs/core/components/Field/fieldOptionalStyles";

const KEYS: readonly ValidityKey[] = [
  "valueMissing",
  "typeMismatch",
  "patternMismatch",
  "tooShort",
  "tooLong",
  "rangeUnderflow",
  "rangeOverflow",
  "stepMismatch",
  "badInput",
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
  const check: FieldProps["validate"] =
    schema === undefined
      ? validate
      : (value, all) => {
          const outcome = schema["~standard"].validate(value);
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
      className={cn("group/field v-field flex min-w-0 flex-col gap-1.5", className)}
    >
      <div
        className="flex min-h-5 items-center gap-2 data-hidden:absolute data-hidden:size-px data-hidden:overflow-hidden data-hidden:[clip-path:inset(50%)] data-hidden:whitespace-nowrap"
        data-hidden={hideLabel || undefined}
      >
        <BaseField.Label className={fieldLabelStyles()}>
          {label}
          {optional === undefined ? null : (
            <span className={fieldOptionalStyles()}>{optional}</span>
          )}
        </BaseField.Label>
        {aside === undefined ? null : (
          <span className="ms-auto inline-flex items-center gap-1.5 text-[12.5px] text-muted">
            {aside}
          </span>
        )}
      </div>
      {description === undefined ? null : (
        <BaseField.Description className={fieldNoteStyles()}>{description}</BaseField.Description>
      )}
      {children}
      <div className="-mt-1.5 grid grid-rows-[0fr] transition-[grid-template-rows,margin-top] duration-200 ease-(--ease-out) has-[[data-slot=error]:not([data-ending-style])]:mt-0 has-[[data-slot=error]:not([data-ending-style])]:grid-rows-[1fr] *:min-h-0 motion-reduce:[transition:none]">
        <BaseField.Validity>
          {(state) => {
            const own =
              messages === undefined
                ? undefined
                : KEYS.find((k) => messages[k] !== undefined && state.validity[k]);
            const text = error ?? (own === undefined ? undefined : messages?.[own]);
            return (
              <BaseField.Error
                className="flex items-start gap-1.5 overflow-hidden font-sans text-[13px] leading-[1.4] font-medium text-error-ink transition-[opacity,transform] duration-200 ease-(--ease-out) data-ending-style:opacity-0 data-ending-style:[transform:translateY(-4px)] data-starting-style:opacity-0 data-starting-style:[transform:translateY(-4px)] motion-reduce:data-ending-style:[transform:none]! motion-reduce:data-starting-style:[transform:none]! [&_ul]:m-0 [&_ul]:ps-4"
                data-slot="error"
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
Field.displayName = "Field";

export { Field };
