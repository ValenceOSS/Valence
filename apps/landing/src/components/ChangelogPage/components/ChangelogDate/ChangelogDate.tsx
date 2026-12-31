import { describeReleaseDate } from "@ValenceLanding/content/changelog/describeReleaseDate";
import type { ChangelogDateProps } from "@ValenceLanding/components/ChangelogPage/components/ChangelogDate/ChangelogDate.types";

/**
 * When a release shipped and which version it was, set small and quiet without a frame, stacked beside its title on wide screens.
 *
 * @param date - The day it shipped.
 * @param version - Its version, such as v1.1.0.
 */
const ChangelogDate = ({ date, version }: ChangelogDateProps) => (
  <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[0.9375rem] text-text-muted md:flex-col">
    <time dateTime={date} className="whitespace-nowrap">
      {describeReleaseDate(date)}
    </time>
    <span className="font-mono text-xs text-text-muted/80">{version}</span>
  </span>
);

ChangelogDate.displayName = "ChangelogDate";

export { ChangelogDate };
