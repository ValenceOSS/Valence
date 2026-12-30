import { useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Menu as MenuIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceUI/Button";
import { Drawer } from "@ValenceUI/Drawer";
import { Icon } from "@ValenceUI/Icon";
import { SiteNav } from "@ValenceUI/SiteNav";
import { DOC_PAGES } from "@ValenceDocs/content/DOC_PAGES";
import { DOC_SOURCES } from "@ValenceDocs/content/DOC_SOURCES";
import { NAVIGATION } from "@ValenceDocs/content/NAVIGATION";
import { DocsLink } from "@ValenceDocs/components/DocsLink/DocsLink";
import { DocsNav } from "@ValenceDocs/components/DocsNav/DocsNav";
import { DocsSearch } from "@ValenceDocs/components/DocsSearch/DocsSearch";

/**
 * The bar every Valence site carries, as the documentation draws it: through the docs' own links,
 * with search at its far end, and on a narrow screen a button opening the list of pages.
 */
const DocsTopBar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <SiteNav
      here="docs"
      pathname={pathname}
      InSiteLink={DocsLink}
      starCount={null}
      isOverHero={pathname === "/"}
      tools={
        <>
          <DocsSearch pages={DOC_PAGES} sources={DOC_SOURCES} />
          <Button
            variant="ghost"
            size="lg"
            isIconOnly
            label="Open the list of pages"
            className="text-text lg:hidden"
            onClick={() => {
              setIsMenuOpen(true);
            }}
          >
            <Icon of={MenuIcon} size={18} />
          </Button>
          <Drawer
            label="Documentation pages"
            isOpen={isMenuOpen}
            onClose={() => {
              setIsMenuOpen(false);
            }}
          >
            <DocsNav
              sections={NAVIGATION}
              onNavigate={() => {
                setIsMenuOpen(false);
              }}
            />
          </Drawer>
        </>
      }
    />
  );
};

DocsTopBar.displayName = "DocsTopBar";

export { DocsTopBar };
