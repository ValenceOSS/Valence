import type { ReactNode } from "react";

type RadioLook = "plain" | "rows" | "tiles" | "swatches" | "cards" | "pictures";

type RadioGroupProps = {
  label?: ReactNode | undefined;
  description?: ReactNode | undefined;
  hideLabel?: boolean | undefined;
  look?: RadioLook | undefined;
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  name?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  size?: "sm" | "md" | "lg" | undefined;
  fill?: boolean | undefined;
  className?: string | undefined;
  children?: ReactNode | undefined;
};

type RadioProps = {
  value: string;
  label: string;
  description?: ReactNode | undefined;
  aside?: ReactNode | undefined;
  picture?: ReactNode | undefined;
  colour?: string | undefined;
  disabled?: boolean | undefined;
};

export type { RadioGroupProps, RadioLook, RadioProps };
