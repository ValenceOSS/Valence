import type { ReactNode } from "react";

type AFloatingCardProps = {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

export type { AFloatingCardProps };
