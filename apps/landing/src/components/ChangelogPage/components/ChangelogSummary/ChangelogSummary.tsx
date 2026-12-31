import { Link } from "@tanstack/react-router";
import { ArrowRight as ArrowRightIcon } from "@keyline-icons/react";
import { Icon } from "@ValenceUI/Icon";
import { RevealItem } from "@ValenceUI/RevealItem";
import { ChangelogDate } from "@ValenceLanding/components/ChangelogPage/components/ChangelogDate/ChangelogDate";
import { ChangelogPicture } from "@ValenceLanding/components/ChangelogPage/components/ChangelogPicture/ChangelogPicture";
import type { ChangelogSummaryProps } from "@ValenceLanding/components/ChangelogPage/components/ChangelogSummary/ChangelogSummary.types";

/**
 * One release on the changelog's front page: a borderless row under a hairline with when it shipped
 * down the left, and its title, its picture and a paragraph about it on the right, each leading to the release's own page.
 *
 * @param entry - The release.
 * @param index - Where it sits in the list, so it arrives in order.
 */
const ChangelogSummary = ({ entry, index }: ChangelogSummaryProps) => (
  <RevealItem
    index={index}
    className="grid list-none gap-4 border-t border-border/50 py-8 first:border-0 first:pt-0 last:pb-0 sm:py-10 md:grid-cols-[12rem_1fr] md:gap-8"
  >
    <div className="md:sticky md:top-28 md:self-start md:pt-1.5">
      <ChangelogDate date={entry.date} version={entry.version} />
    </div>

    <article className="flex min-w-0 max-w-3xl flex-col gap-5">
      <Link
        to="/changelog/$slug"
        params={{ slug: entry.slug }}
        className="text-balance text-2xl font-semibold leading-[1.1] tracking-[-0.02em] text-text no-underline hover:underline focus-visible:focus-ring sm:text-3xl"
      >
        {entry.title}
      </Link>

      {entry.picture === undefined ? null : (
        <Link
          to="/changelog/$slug"
          params={{ slug: entry.slug }}
          aria-hidden
          tabIndex={-1}
          className="group block focus-visible:focus-ring"
        >
          <ChangelogPicture picture={entry.picture} isEager={index === 0} />
        </Link>
      )}

      <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-text-muted sm:text-base">
        {entry.summary}
      </p>

      <Link
        to="/changelog/$slug"
        params={{ slug: entry.slug }}
        className="inline-flex items-center gap-1.5 self-start text-sm text-text no-underline hover:underline focus-visible:focus-ring"
      >
        Read about {entry.version}
        <Icon of={ArrowRightIcon} size={14} />
      </Link>
    </article>
  </RevealItem>
);

ChangelogSummary.displayName = "ChangelogSummary";

export { ChangelogSummary };
