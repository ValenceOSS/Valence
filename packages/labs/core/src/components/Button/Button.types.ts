import type { ComponentProps, ReactNode } from "react";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import type { Hold } from "@ValenceLabs/core/components/Button/useHoldToConfirm";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "secondary-danger"
  | "outline"
  | "dashed"
  | "ghost"
  | "subtle"
  | "link"
  | "plain"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "glass";

type ButtonLook = {
  variant?: ButtonVariant | undefined;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  shape?: "rounded" | "pill" | undefined;
  shadow?: boolean | undefined;
  loading?: boolean | undefined;
  disabled?: boolean | undefined;
};

type ButtonProps = ButtonLook & {
  icon?: Glyph | undefined;
  label?: string | undefined;
  pressed?: boolean | undefined;
  morph?: boolean | undefined;
  tooltip?: boolean | undefined;
  shortcut?: string | readonly string[] | undefined;
  progress?: number | undefined;
  progressLabel?: string | undefined;
  avatar?: { name: string; src?: string | null | undefined };
  count?: number | undefined;
  countMax?: number | undefined;
  countLabel?: string | undefined;
  swap?: ReactNode | undefined;
  hold?: Hold & { done?: ReactNode | undefined; hint?: string | undefined };
  children?: ReactNode | undefined;
} & Omit<ComponentProps<"button">, "children" | "disabled">;

export type { ButtonLook, ButtonProps, ButtonVariant };
