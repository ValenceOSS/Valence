import type { ReactNode } from "react";

type DocCalloutTone = "quiet" | "warning" | "danger";

type DocCalloutProps = {
  title: string;
  children?: ReactNode;
  tone?: DocCalloutTone;
};

export type { DocCalloutProps, DocCalloutTone };
