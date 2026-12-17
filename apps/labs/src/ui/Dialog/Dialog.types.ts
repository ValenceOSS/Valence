import type { ReactNode } from 'react';

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  size?: 'default' | 'stage' | 'cover';
  edge?: string;
  holdsOutsideClicks?: boolean;
  instant?: boolean;
  focusFirst?: boolean;
  label?: string;
  className?: string;
  container?: HTMLElement;
};

type DialogHeaderProps = {
  children: ReactNode;
  below?: ReactNode;
  compact?: boolean;
  actions?: ReactNode;
  close?: boolean;
  closeLabel?: string;
};

type DialogTitleProps = { children: ReactNode };

type DialogSubtitleProps = { children: ReactNode };

type DialogAction = {
  label: string;
  onChoose?: () => void;
  disabled?: boolean;
  loading?: boolean;
};

type DialogFooterProps = {
  confirm?: DialogAction & { destructive?: boolean; submit?: boolean };
  dismiss?: DialogAction;
  lead?: ReactNode;
  note?: string;
  children?: ReactNode;
};

type DialogCoverProps = { src?: string; alt?: string; tint?: string; children?: ReactNode };

export type { DialogCoverProps, DialogAction, DialogFooterProps, DialogHeaderProps, DialogProps, DialogSubtitleProps, DialogTitleProps };
