import { Field } from "@base-ui/react/field";
import { useState, type ChangeEvent } from "react";
import type { TextAreaProps } from "@ValenceLabs/core/components/TextArea/TextArea.types";
import "@ValenceLabs/core/components/Input/input.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";
import { inputControlStyles } from "@ValenceLabs/core/components/Input/inputControlStyles";

const NEARLY = 0.9;

/** Several lines of text in the same box as an Input: at a fixed number of rows, or a line high and growing as it is written up to a most, with a count of what's left once it nears a limit. */
const TextArea = ({
  size = "md",
  shadow = false,
  code = false,
  grow = false,
  rows = 3,
  most = 12,
  limit,
  limitLabel = (count, max) => `${count} of ${max}`,
  className,
  value,
  defaultValue,
  onChange,
  ...rest
}: TextAreaProps) => {
  const [inner, setInner] = useState(String(defaultValue ?? ""));
  const text = value === undefined ? inner : String(value);
  const count = [...text].length;
  const over = limit !== undefined && count > limit;
  const near = limit !== undefined && count >= limit * NEARLY;
  return (
    <span
      className={cn(
        inputStyles(),
        "v-textarea relative h-auto items-stretch p-0 data-over:border-error",
        className,
      )}
      data-size={size}
      data-shadow={shadow || undefined}
      data-code={code || undefined}
      data-grow={grow || undefined}
      data-over={over || undefined}
      ref={(el) => el?.style.setProperty("--most", String(most))}
    >
      <Field.Control
        render={
          <textarea
            rows={grow ? 1 : rows}
            spellCheck={!code}
            value={value}
            defaultValue={value === undefined ? defaultValue : undefined}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
              setInner(event.target.value);
              onChange?.(event);
            }}
            aria-invalid={over || undefined}
            {...rest}
          />
        }
        className={cn(
          inputControlStyles(),
          "[.v-textarea_&]:block [.v-textarea_&]:h-auto [.v-textarea_&]:p-[calc((var(--h)-var(--fs)*1.45)/2)_var(--px)] [.v-textarea_&]:[line-height:1.45] [.v-textarea_&]:resize-y [.v-textarea_&]:min-h-[calc(var(--h)-2px)] [.v-textarea_&]:whitespace-pre-wrap [.v-textarea_&]:wrap-break-word",
          "[.v-textarea[data-grow]_&]:[field-sizing:content] [.v-textarea[data-grow]_&]:resize-none [.v-textarea[data-grow]_&]:max-h-[calc(var(--most,12)*1lh+var(--h))]",
          "[.v-textarea:has(.v-textarea-count)_&]:pb-[calc(var(--fs)*1.45+10px)]",
        )}
      />
      {limit === undefined ? null : (
        <span
          className="v-textarea-count pointer-events-none absolute end-(--px) bottom-2 text-[12px] leading-none text-muted tabular-nums transition-[color] duration-150 ease-(--ease-out) data-near:text-[color:var(--color-warning-ink,var(--color-warning))] [.v-textarea[data-over]_&]:text-[color:var(--color-error-ink,var(--color-error))]"
          data-near={near || undefined}
          aria-live={near ? "polite" : "off"}
        >
          {limitLabel(count, limit)}
        </span>
      )}
    </span>
  );
};
TextArea.displayName = "TextArea";

export { TextArea };
