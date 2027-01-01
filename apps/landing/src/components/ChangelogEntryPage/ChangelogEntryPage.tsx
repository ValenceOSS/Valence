import { Link } from "@tanstack/react-router";
import { ArrowLeft as ArrowLeftIcon, ArrowRight as ArrowRightIcon } from "@keyline-icons/react";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ChangelogPicture } from "@ValenceLanding/components/ChangelogPage/components/ChangelogPicture/ChangelogPicture";
import { LandingPageHero } from "@ValenceLanding/components/LandingPageHero/LandingPageHero";
import { PageBody } from "@ValenceLanding/components/PageBody/PageBody";
import { describeReleaseDate } from "@ValenceLanding/content/changelog/describeReleaseDate";
import { usePagePathname } from "@ValenceLanding/components/LandingShell/usePagePathname";
import { PageProblem } from "@ValenceLanding/components/PageProblem/PageProblem";
import { CHANGELOG } from "@ValenceLanding/content/changelog/CHANGELOG";

const PREFIX = "/changelog/";

/**
 * One release on a page of its own: its version, when it shipped, what it is called and what it
 * brings on the opening card, then beneath it a picture of it, what is new section by section with
 * pictures between them, the smaller improvements and fixes as hairline-ruled rows, and the
 * releases either side of it on soft borderless cards at the foot.
 */
const ChangelogEntryPage = () => {
  const pathname = usePagePathname();
  const slug = pathname.slice(PREFIX.length).replace(/\/+$/u, "");
  const at = CHANGELOG.findIndex((entry) => entry.slug === slug);
  const entry = CHANGELOG[at];

  if (entry === undefined) {
    return <PageProblem />;
  }

  const newer = CHANGELOG[at - 1];
  const older = CHANGELOG[at + 1];

  return (
    <>
      <LandingPageHero
        eyebrow={
          <>
            {entry.version} &middot;{" "}
            <time dateTime={entry.date}>{describeReleaseDate(entry.date)}</time>
          </>
        }
        lead={entry.title}
        description={<p className="max-sm:text-base max-sm:leading-normal">{entry.summary}</p>}
        actions={
          <Link
            to="/changelog"
            className="inline-flex items-center gap-1.5 text-sm text-text/75 max-sm:-my-3 max-sm:min-h-11 transition-colors hover:text-text"
          >
            <Icon of={ArrowLeftIcon} size={14} />
            Every release
          </Link>
        }
      />

      <PageBody>
        <article className="mx-auto flex max-w-3xl flex-col gap-9 sm:gap-12">
          {entry.picture === undefined ? null : (
            <ChangelogPicture picture={entry.picture} isEager />
          )}

          {entry.sections.map((section) => (
            <section key={section.title} className="flex flex-col gap-3">
              <h2 className="text-balance text-2xl font-semibold leading-[1.1] tracking-[-0.02em] text-text sm:text-3xl">
                {section.title}
              </h2>
              <p className="text-[0.9375rem] leading-relaxed text-muted sm:text-base">
                {section.body}
              </p>
              {section.picture === undefined ? null : (
                <ChangelogPicture picture={section.picture} />
              )}
            </section>
          ))}

          {entry.lists.map((list) => (
            <section key={list.title} className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold tracking-[-0.01em] text-text">{list.title}</h2>
              <ul className="flex list-disc flex-col gap-2 ps-5 text-[0.9375rem] leading-relaxed text-muted marker:text-muted/60">
                {list.items.map((item) => (
                  <li key={item} className="ps-1">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <nav aria-label="Other releases" className="grid gap-3 sm:grid-cols-2">
            {newer === undefined ? (
              <span className="max-sm:hidden" />
            ) : (
              <Link
                to="/changelog/$slug"
                params={{ slug: newer.slug }}
                className="flex flex-col gap-1 rounded-panel bg-raised px-5 py-4 no-underline transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-wash-hover focus-visible:[outline:var(--focus-ring)]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Icon of={ArrowLeftIcon} size={12} />
                  Newer · {newer.version}
                </span>
                <span className="text-balance text-base font-medium text-text">{newer.title}</span>
              </Link>
            )}

            {older === undefined ? null : (
              <Link
                to="/changelog/$slug"
                params={{ slug: older.slug }}
                className="flex flex-col items-end gap-1 rounded-panel bg-raised px-5 py-4 text-right no-underline transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-wash-hover focus-visible:[outline:var(--focus-ring)]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  Older · {older.version}
                  <Icon of={ArrowRightIcon} size={12} />
                </span>
                <span className="text-balance text-base font-medium text-text">{older.title}</span>
              </Link>
            )}
          </nav>
        </article>
      </PageBody>
    </>
  );
};

ChangelogEntryPage.displayName = "ChangelogEntryPage";

export { ChangelogEntryPage };
