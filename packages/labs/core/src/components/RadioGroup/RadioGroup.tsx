import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useId, useState } from "react";
import { RadioGroupContext } from "@ValenceLabs/core/components/RadioGroup/RadioGroupContext";
import type { RadioGroupProps } from "@ValenceLabs/core/components/RadioGroup/RadioGroup.types";
import { fieldLabelStyles } from "@ValenceLabs/core/components/Field/fieldLabelStyles";
import { fieldNoteStyles } from "@ValenceLabs/core/components/Field/fieldNoteStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { radioGroupStyles } from "@ValenceLabs/core/components/RadioGroup/radioGroupStyles";
import { radioItemsStyles } from "@ValenceLabs/core/components/RadioGroup/radioItemsStyles";

/** One choice of a few, drawn as radio dots, whole rows, tiles side by side or colour swatches, spread across the room it has when asked to fill it. */
const RadioGroup = ({
  label,
  description,
  hideLabel = false,
  look = "plain",
  value: valueProp,
  defaultValue = null,
  onValueChange,
  size = "md",
  fill = false,
  className,
  children,
  ...rest
}: RadioGroupProps) => {
  const [inner, setInner] = useState<string | null>(defaultValue);
  const value = valueProp === undefined ? inner : valueProp;
  const labelId = useId();
  const descId = useId();
  return (
    <RadioGroupContext.Provider value={look}>
      <BaseRadioGroup
        {...rest}
        value={value ?? ""}
        onValueChange={(v) => {
          if (typeof v !== "string") return;
          setInner(v);
          onValueChange?.(v);
        }}
        className={cn(radioGroupStyles({ size }), fill && "min-w-0 flex-1", className)}
        data-look={look}
        data-size={size}
        data-fill={fill || undefined}
        {...(label === undefined ? {} : { "aria-labelledby": labelId })}
        {...(description === undefined ? {} : { "aria-describedby": descId })}
      >
        {label === undefined ? null : (
          <span id={labelId} className={cn(fieldLabelStyles(), hideLabel && "sr-only")}>
            {label}
          </span>
        )}
        {description === undefined ? null : (
          <span id={descId} className={fieldNoteStyles()}>
            {description}
          </span>
        )}
        <span className={cn(radioItemsStyles({ look }), fill && "w-full justify-between")}>
          {children}
        </span>
      </BaseRadioGroup>
    </RadioGroupContext.Provider>
  );
};
RadioGroup.displayName = "RadioGroup";

export { RadioGroup };
