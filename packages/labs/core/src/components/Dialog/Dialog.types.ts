import type { ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  size?: "default" | "stage" | "sheet" | "cover" | "full" | undefined;
  closeLabel?: string | undefined;
  edge?: string | undefined;
  holdsOutsideClicks?: boolean | undefined;
  instant?: boolean | undefined;
  focusFirst?: boolean | undefined;
  label?: string | undefined;
  className?: string | undefined;
  container?: HTMLElement | undefined;
};

type DialogHeaderProps = {
  children: ReactNode;
  below?: ReactNode | undefined;
  compact?: boolean | undefined;
  actions?: ReactNode | undefined;
  close?: boolean | undefined;
  closeLabel?: string | undefined;
};

type DialogTitleProps = { children: ReactNode };

type DialogSubtitleProps = { children: ReactNode };

type DialogAction = {
  label: string;
  onChoose?: (() => void) | undefined;
  disabled?: boolean | undefined;
  loading?: boolean | undefined;
};

type DialogFooterProps = {
  confirm?:
    | (DialogAction & { destructive?: boolean | undefined; submit?: boolean | undefined })
    | undefined;
  dismiss?: DialogAction | undefined;
  lead?: ReactNode | undefined;
  note?: string | undefined;
  children?: ReactNode | undefined;
};

type DialogCoverProps = {
  src?: string | undefined;
  alt?: string | undefined;
  tint?: string | undefined;
  children?: ReactNode | undefined;
};

export type {
  DialogCoverProps,
  DialogAction,
  DialogFooterProps,
  DialogHeaderProps,
  DialogProps,
  DialogSubtitleProps,
  DialogTitleProps,
};
