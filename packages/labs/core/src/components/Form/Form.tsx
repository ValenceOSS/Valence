import { Form as BaseForm } from "@base-ui/react/form";
import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { issueKey } from "@ValenceLabs/core/components/Form/issueKey";
import type {
  SchemaOutcome,
  StandardSchema,
} from "@ValenceLabs/core/components/Form/StandardSchema";
import { cn } from "@ValenceLabs/core/functions/cn";

type BaseFormProps = ComponentProps<typeof BaseForm>;

type FormValues = Parameters<NonNullable<BaseFormProps["onFormSubmit"]>>[0];

type FormProps = Omit<BaseFormProps, "className"> & {
  schema?: StandardSchema<FormValues> | undefined;
  className?: string | undefined;
};

const SHAKE = ["animate-[v-shake_0.32s_var(--ease-out)]", "motion-reduce:animate-none"];

const shake = (form: HTMLFormElement | null) =>
  window.setTimeout(() => {
    if (form === null) return;
    form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    form
      .querySelectorAll<HTMLElement>(".v-input:has([data-invalid]), .v-otp:has([data-invalid])")
      .forEach((box) => {
        box.classList.remove(...SHAKE);
        void box.offsetWidth;
        box.classList.add(...SHAKE);
        box.addEventListener("animationend", () => box.classList.remove(...SHAKE), {
          once: true,
        });
      });
  }, 60);

const errorsOf = (outcome: SchemaOutcome) => {
  const out: Record<string, string[]> = {};
  outcome.issues?.forEach((issue) => {
    const key = issueKey(issue);
    out[key] = [...(out[key] ?? []), issue.message];
  });
  return out;
};

/** A column of fields that checks every answer on submit, against the browser's rules and an optional schema, then puts the cursor on the first wrong one. */
const Form = ({ className, onSubmit, onFormSubmit, schema, errors, ...rest }: FormProps) => {
  const ref = useRef<HTMLFormElement | null>(null);
  const [found, setFound] = useState<Record<string, string[]>>({});
  useEffect(() => {
    const form = ref.current;
    if (form === null) return undefined;
    const onAny = () => shake(form);
    form.addEventListener("submit", onAny, true);
    return () => form.removeEventListener("submit", onAny, true);
  }, []);
  const merged = useMemo(() => ({ ...found, ...errors }), [found, errors]);
  const finish = (
    outcome: SchemaOutcome,
    values: FormValues,
    details: Parameters<NonNullable<BaseFormProps["onFormSubmit"]>>[1],
  ) => {
    const next = errorsOf(outcome);
    setFound(next);
    if (Object.keys(next).length > 0) {
      shake(ref.current);
      return;
    }
    onFormSubmit?.(values, details);
  };
  return (
    <BaseForm
      {...rest}
      ref={ref}
      errors={merged}
      className={cn("grid max-w-[420px] gap-[18px]", className)}
      {...(onSubmit === undefined ? {} : { onSubmit })}
      onFormSubmit={(values, details) => {
        if (schema === undefined) {
          onFormSubmit?.(values, details);
          return;
        }
        const outcome = schema["~standard"].validate(values);
        if (outcome instanceof Promise) void outcome.then((o) => finish(o, values, details));
        else finish(outcome, values, details);
      }}
    />
  );
};
Form.displayName = "Form";

export { Form };
