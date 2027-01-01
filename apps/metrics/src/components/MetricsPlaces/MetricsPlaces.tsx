"use client";

import NextLink from "next/link";
import { motion, useReducedMotionConfig } from "motion/react";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { MetricsPlacesProps } from "@ValenceMetrics/components/MetricsPlaces/MetricsPlaces.types";

const PLACES = [
  { href: "/", name: "Statistics" },
  { href: "/about", name: "About this data" },
] as const;

const SLIDE = { duration: 0.36, ease: [0.32, 0.72, 0, 1] } as const;

/**
 * The statistics site's own two pages as a small segmented control set over the opening card, with
 * a highlight that slides to the one chosen. Choosing the other opens it without reloading the site.
 *
 * @param place - The page to draw as chosen.
 * @param onLeave - Told which page is on its way in, as soon as it is chosen.
 */
const MetricsPlaces = ({ place, onLeave }: MetricsPlacesProps) => {
  const isStill = useReducedMotionConfig() === true;

  return (
    <nav
      aria-label="Pages"
      className="flex items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--color-on-scrim)_12%,transparent)] p-1 text-sm backdrop-blur-md"
    >
      {PLACES.map(({ href, name }) => (
        <NextLink
          key={href}
          href={href}
          scroll={false}
          aria-current={place === href ? "page" : undefined}
          onNavigate={() => {
            onLeave(href);
          }}
          className={cn(
            "relative rounded-full px-3.5 py-1.5 font-medium no-underline outline-none transition-colors duration-300 ease-[var(--ease-out)] focus-visible:focus-ring max-sm:py-2.5",
            place === href ? "text-text" : "text-text-muted hover-hover:hover:text-text",
          )}
        >
          {place === href ? (
            <motion.span
              aria-hidden
              layoutId="metrics-place"
              transition={isStill ? { duration: 0 } : SLIDE}
              className="absolute inset-0 rounded-full bg-[color-mix(in_oklab,var(--color-on-scrim)_22%,transparent)]"
            />
          ) : null}
          <span className="relative">{name}</span>
        </NextLink>
      ))}
    </nav>
  );
};

MetricsPlaces.displayName = "MetricsPlaces";

export { MetricsPlaces };
