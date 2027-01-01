import { useRouterState } from "@tanstack/react-router";
import { SiteNav } from "@ValenceLabs/screens/site/SiteNav";
import { DOC_PAGES } from "@ValenceDocs/content/DOC_PAGES";
import { DOC_SOURCES } from "@ValenceDocs/content/DOC_SOURCES";
import { DocsLink } from "@ValenceDocs/components/DocsLink/DocsLink";
import { DocsSearch } from "@ValenceDocs/components/DocsSearch/DocsSearch";

/**
 * The bar every Valence site carries, as the documentation draws it: through the docs' own links,
 * with search at its far end.
 */
const DocsTopBar = () => {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const isReading =
    pathname === "/api" || DOC_PAGES.some((page) => page.path === pathname.replace(/\/$/u, ""));

  return (
    <SiteNav
      here="docs"
      pathname={pathname}
      InSiteLink={DocsLink}
      starCount={null}
      isOverHero={!isReading}
      tools={<DocsSearch pages={DOC_PAGES} sources={DOC_SOURCES} />}
    />
  );
};

DocsTopBar.displayName = "DocsTopBar";

export { DocsTopBar };
