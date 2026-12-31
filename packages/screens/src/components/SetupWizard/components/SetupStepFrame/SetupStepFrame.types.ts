import type { ReactNode } from "react";

type SetupStepFrameProps = {
  title: string;
  lead?: ReactNode;
  children?: ReactNode;
  onBack?: (() => void) | undefined;
  isBackDisabled?: boolean | undefined;
  actions?: ReactNode;
};

export type { SetupStepFrameProps };
