import type { ReactNode } from "react";
import type { DocsPageBarProps } from "@ValenceDocs/components/DocsPageBar/DocsPageBar.types";

type DocsPageFrameProps = {
  isWide?: boolean;
  place: DocsPageBarProps;
  children: ReactNode;
};

export type { DocsPageFrameProps };
