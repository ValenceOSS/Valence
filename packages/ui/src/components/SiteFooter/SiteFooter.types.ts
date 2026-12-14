import type { ComponentType, FocusEvent, ReactNode } from 'react';
import type { ValenceSite } from '@ValenceCore/project/ValenceSite';
import type { say } from '@ValenceI18n/say';

type InSiteLinkProps = {
  to: string;
  className: string;
  children: ReactNode;
  onClick?: () => void;
  onFocus?: (event: FocusEvent<HTMLAnchorElement>) => void;
  onPointerEnter?: () => void;
};

type SiteFooterProps = {
  here: ValenceSite;
  InSiteLink: ComponentType<InSiteLinkProps>;
  logoSrc?: string;
};

type FooterString = Parameters<typeof say>[0];

type FooterLink = { label: FooterString } & ({ site: ValenceSite; path: string } | { href: string });

type FooterGroup = { title: FooterString; links: readonly FooterLink[] };

export type { FooterGroup, FooterLink, InSiteLinkProps, SiteFooterProps };
