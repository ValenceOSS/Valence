import { Outlet } from '@tanstack/react-router';
import { SiteFooter } from '@ValenceUI/SiteFooter';
import { SiteStart } from '@ValenceUI/SiteStart';
import { DocsLink } from '@ValenceDocs/components/DocsLink/DocsLink';
import { DocsTopBar } from '@ValenceDocs/components/DocsTopBar/DocsTopBar';

/**
 * The frame every page sits in: the bar every Valence site carries across the top, the page
 * beneath it, and the call to get started and the footer every Valence site closes on.
 */
const DocsShell = () => (
  <div className="flex min-h-dvh flex-col overflow-x-clip bg-[var(--home-back)] text-text">
    <DocsTopBar />

    <main className="flex-1">
      <Outlet />
    </main>

    <SiteStart here="docs" InSiteLink={DocsLink} />
    <SiteFooter here="docs" InSiteLink={DocsLink} />
  </div>
);

DocsShell.displayName = 'DocsShell';

export { DocsShell };
