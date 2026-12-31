import type { ComponentProps } from "react";
import { InputGroupContext } from "@ValenceLabs/core/components/InputGroup/InputGroupContext";
import type { InputGroupState } from "@ValenceLabs/core/components/InputGroup/InputGroupContext.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { inputGroupStyles } from "@ValenceLabs/core/components/InputGroup/inputGroupStyles";

type InputGroupProps = Partial<InputGroupState> & {
  shadow?: boolean | undefined;
} & ComponentProps<"div">;

/** Inputs, buttons and text joined edge to edge into one bar, all at the size and shape the group sets. */
const InputGroup = ({
  size = "md",
  shape = "rounded",
  shadow = false,
  className,
  children,
  ...rest
}: InputGroupProps) => (
  <InputGroupContext.Provider value={{ size, shape }}>
    <div
      role="group"
      {...rest}
      className={cn(inputGroupStyles(), className)}
      data-size={size}
      data-shape={shape}
      data-shadow={shadow || undefined}
    >
      {children}
    </div>
  </InputGroupContext.Provider>
);
InputGroup.displayName = "InputGroup";

export { InputGroup };
