import type { NavSection } from "@ValenceDocs/content/DocPage.types";

type DocsNavProps = {
  sections: readonly NavSection[];
  isFolded?: boolean;
  onNavigate?: () => void;
};

export type { DocsNavProps };
