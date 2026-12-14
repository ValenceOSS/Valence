import type { FooterLink } from '@ValenceUI/SiteFooter.types';

const HOME_NAV_LINKS: readonly FooterLink[] = [
  { site: 'landing', path: '/features', label: 'ui.siteNav.features' },
  { site: 'landing', path: '/plugins', label: 'common.plugins' },
  { site: 'docs', path: '/', label: 'ui.siteFooter.docs' },
  { site: 'landing', path: '/changelog', label: 'ui.siteFooter.changelog' },
];

export { HOME_NAV_LINKS };
