import type { ReactNode } from "react";
import type { ProgressTone } from "@ValenceLabs/core/components/Progress/Progress.types";

type DownloadProgressProps = {
  title: string;
  label?: string;
  progress: number;
  tone?: ProgressTone;
  isMeasuring?: boolean;
  hasBar?: boolean;
  children?: ReactNode;
};

export type { DownloadProgressProps };
