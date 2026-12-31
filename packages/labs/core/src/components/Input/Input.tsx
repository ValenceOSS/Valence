import { Input as BaseInput } from "@base-ui/react/input";
import { useRowSize } from "@ValenceLabs/core/components/ListRow/useRowSize";
import { useId, useState } from "react";
import { useInputGroup } from "@ValenceLabs/core/components/InputGroup/useInputGroup";
import { useRestrict } from "@ValenceLabs/core/components/Input/useRestrict";
import type { InputProps } from "@ValenceLabs/core/components/Input/Input.types";
import { assignRef } from "@ValenceLabs/core/functions/assignRef";
import { cn } from "@ValenceLabs/core/functions/cn";
import { inputControlStyles } from "@ValenceLabs/core/components/Input/inputControlStyles";
import { inputIconStyles } from "@ValenceLabs/core/components/Input/inputIconStyles";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";
import "@ValenceLabs/core/components/Input/input.css";

/** A single line of text at Button's heights and corners: a box, a bare underline, or nothing at all inside a box drawn by something else. */
const Input = ({
  size: sizeProp,
  shape: shapeProp,
  look = "box",
  shadow = false,
  allow,
  fit = false,
  icon: Icon,
  unit,
  end,
  code = false,
  className,
  ...rest
}: InputProps) => {
  const group = useInputGroup();
  const size = useRowSize(sizeProp ?? group?.size ?? "md");
  const shape = shapeProp ?? group?.shape ?? "rounded";
  const unitId = useId();
  const [control, setControl] = useState<HTMLInputElement | null>(null);
  useRestrict(control, { allow, min: rest.min, max: rest.max });
  const { ref, ...props } = rest;
  return (
    <span
      className={cn(inputStyles(), className)}
      data-size={size}
      data-shape={shape}
      data-look={look}
      data-shadow={shadow || undefined}
      data-fit={fit || undefined}
      data-code={code || undefined}
    >
      {Icon === undefined ? null : <Icon className={inputIconStyles()} aria-hidden="true" />}
      <BaseInput
        {...props}
        ref={(node: HTMLInputElement | null) => {
          setControl(node);
          assignRef(ref, node);
        }}
        className={inputControlStyles()}
        {...(unit === undefined
          ? {}
          : { "aria-describedby": [props["aria-describedby"], unitId].filter(Boolean).join(" ") })}
        spellCheck={code ? false : props.spellCheck}
      />
      {unit === undefined ? null : (
        <span id={unitId} className="flex-none text-muted tabular-nums">
          {unit}
        </span>
      )}
      {end === undefined ? null : (
        <span className="flex flex-none items-center gap-0.5 me-[calc(var(--px)*-0.55)]">
          {end}
        </span>
      )}
    </span>
  );
};
Input.displayName = "Input";

export { Input };
