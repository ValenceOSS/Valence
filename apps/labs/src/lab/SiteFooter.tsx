import { ArrowUp } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Link } from '@ValenceLabs/core/components/Link/Link';

const REPO = 'https://github.com/ValenceOSS/Valence';
const DISCORD = 'https://discord.gg/uTtcAHMy9N';
const SITE = 'https://getvalence.app';
const DOCS = 'https://docs.getvalence.app';

const GROUPS: readonly { title: string; links: readonly { label: string; href: string }[] }[] = [
  {
    title: 'Navigate',
    links: [
      { label: 'Home', href: SITE },
      { label: 'Docs', href: DOCS },
      { label: 'Changelog', href: `${SITE}/changelog` },
      { label: 'Plugins', href: `${SITE}/plugins` },
      { label: 'UI labs', href: '#/' },
      { label: 'Branding', href: `${SITE}/brand` },
      { label: 'Statistics', href: 'https://metrics.getvalence.app' },
    ],
  },
  {
    title: 'Get started',
    links: [
      { label: 'Quick start', href: `${DOCS}/start/quick-start` },
      { label: 'Deploying it', href: `${DOCS}/install/complete-compose-file` },
      { label: 'Set up with AI', href: `${DOCS}/start/set-up-with-an-ai` },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'GitHub', href: REPO },
      { label: 'Discord', href: DISCORD },
      { label: 'Report a vulnerability', href: `${REPO}/security/advisories/new` },
      { label: 'Privacy', href: `${SITE}/privacy` },
      { label: 'Terms', href: `${SITE}/terms` },
    ],
  },
  {
    title: 'Built with',
    links: [
      { label: 'TypeScript', href: 'https://www.typescriptlang.org' },
      { label: 'React', href: 'https://react.dev' },
      { label: 'Base UI', href: 'https://base-ui.com' },
      { label: 'Vite', href: 'https://vite.dev' },
      { label: 'Keyline icons', href: 'https://keyline.dev' },
    ],
  },
];

const open = (to: string) => () => {
  window.open(to, '_blank', 'noopener,noreferrer');
};

/** The close of every page, as on getvalence.app: what Valence is, its source and Discord, every way on to the sister sites, and the small print with a way back to the top. */
const SiteFooter = () => (
  <footer className="site-footer">
    <div className="site-footer-grid">
      <div className="site-footer-about">
        <p>
          A streaming platform you run on your own server, for every screen in the house. Free and
          open source, MIT licensed.
        </p>
        <div className="site-footer-socials">
          <Button variant="ghost" size="md" label="View the source on GitHub" onClick={open(REPO)}>
            <span className="site-glyph" data-of="github" aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="md" label="Join the Discord" onClick={open(DISCORD)}>
            <span className="site-glyph" data-of="discord" aria-hidden="true" />
          </Button>
        </div>
      </div>
      {GROUPS.map((group) => (
        <nav key={group.title} className="site-footer-group" aria-label={group.title}>
          <p>{group.title}</p>
          <ul>
            {group.links.map((l) => (
              <li key={l.label}>
                <Link look="bare" href={l.href}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
    <span className="site-mark" aria-hidden="true" />
    <div className="site-footer-fine">
      <p>
        © {new Date().getFullYear()} ValenceOSS. All rights reserved.
        <span aria-hidden="true">|</span>
        <Link look="bare" href={`${SITE}/privacy`}>
          Privacy policy
        </Link>
        <span aria-hidden="true">|</span>
        <Link look="bare" href={`${SITE}/terms`}>
          Terms of service
        </Link>
      </p>
      <Button
        variant="secondary"
        size="md"
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'auto'
              : 'smooth',
          })
        }
      >
        Back to top
        <ArrowUp aria-hidden="true" />
      </Button>
    </div>
  </footer>
);
SiteFooter.displayName = 'SiteFooter';

export { SiteFooter };
