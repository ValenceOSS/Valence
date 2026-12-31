import { FIELD_TEXT } from "@ValenceUI/tokens/FIELD_TEXT";
import { ChevronsUpDown as ChevronsUpDownIcon } from "@keyline-icons/react/fill";
import { useId } from "react";
import { Icon } from "@ValenceUI/Icon";
import { OptionMenu } from "@ValenceUI/OptionMenu";
import { cn } from "@ValenceUI/cn";
import type { SelectFieldProps } from "@ValenceUI/SelectField.types";

/**
 * One choice in a form, made from a list rather than typed: labelled, described and refused the way
 * a text field is, at the same height as one, so a form of both reads as one column of questions.
 *
 * @param label - What is being chosen.
 * @param options - What can be chosen.
 * @param value - The one chosen.
 * @param onSelect - Told which was chosen.
 * @param placeholder - What the field says before anything is chosen.
 * @param description - What choosing it does, beneath the label.
 * @param error - Why the choice will not do, beneath the field.
 * @param size - How tall the field stands, to sit level with what is beside it.
 * @param isLabelHidden - Whether the label is only read out, for a field whose purpose is plain.
 * @param isDisabled - Whether the choice cannot be changed, such as where it is locked.
 * @param showsDetail - Whether the field shows what the menu says beside the one taken, after its
 *   name and quieter, cut short where there is no room, for a choice whose detail is what it is.
 * @param className - Extra classes for the caller's own layout.
 */
const SelectField = ({
  label,
  options,
  value,
  onSelect,
  placeholder = "",
  description,
  error,
  size = "md",
  isLabelHidden = false,
  isDisabled = false,
  showsDetail = false,
  className,
}: SelectFieldProps) => {
  const labelId = useId();
  const taken = options.find((option) => option.id === value);

  return (
    <div data-slot="field" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <span id={labelId} className={cn(FIELD_TEXT.label, isLabelHidden ? "sr-only" : "")}>
        {label}
      </span>

      {description === undefined ? null : <p className={FIELD_TEXT.note}>{description}</p>}

      <OptionMenu
        label={label}
        size={size}
        groups={[{ name: label, selectedId: value, onSelect, options }]}
        trigger={
          <>
            <span className="flex min-w-0 flex-1 items-baseline gap-3">
              <span className="truncate">{taken?.label ?? placeholder}</span>
              {showsDetail && taken?.detail !== undefined ? (
                <span className="min-w-0 flex-1 truncate text-end text-[0.8125rem] text-text-muted">
                  {taken.detail}
                </span>
              ) : null}
            </span>
            <Icon of={ChevronsUpDownIcon} size={15} tone="muted" className="shrink-0" />
          </>
        }
        triggerShape="field"
        align="start"
        isDisabled={isDisabled}
        {...(error === undefined ? {} : { className: "border-destructive" })}
      />

      {error === undefined ? null : (
        <p role="alert" className={FIELD_TEXT.error}>
          {error}
        </p>
      )}
    </div>
  );
};

SelectField.displayName = "SelectField";

export { SelectField };
