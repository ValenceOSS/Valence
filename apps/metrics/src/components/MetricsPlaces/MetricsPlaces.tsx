'use client';

import { usePathname } from 'next/navigation';
import { Link } from '@ValenceUI/Link';
import { cn } from '@ValenceUI/cn';

const PLACES = [
  { href: '/', name: 'Statistics' },
  { href: '/about', name: 'About this data' },
] as const;

/**
 * The statistics site's own two pages as a small segmented control set over the opening card,
 * the one open now drawn as chosen.
 */
const MetricsPlaces = () => {
  const here = usePathname();

  return (
    <nav
      aria-label="Pages"
      className="flex items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--color-on-scrim)_12%,transparent)] p-1 text-sm backdrop-blur-md"
    >
      {PLACES.map(({ href, name }) => (
        <Link
          key={href}
          href={href}
          look="bare"
          isCurrent={here === href}
          className={cn(
            'rounded-full px-3.5 py-1.5 font-medium no-underline transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)]',
            here === href
              ? 'bg-[color-mix(in_oklab,var(--color-on-scrim)_22%,transparent)] text-text'
              : 'text-text-muted hover-hover:hover:text-text',
          )}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
};

MetricsPlaces.displayName = 'MetricsPlaces';

export { MetricsPlaces };
