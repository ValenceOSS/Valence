import { LandingPageHero } from "@ValenceLanding/components/LandingPageHero/LandingPageHero";
import { PageBody } from "@ValenceLanding/components/PageBody/PageBody";
import type { ProsePageProps } from "@ValenceLanding/components/ProsePage/ProsePage.types";

/**
 * A page that is mostly reading, such as the privacy notice or the terms: its name on the opening
 * card with a small line above it, and the text itself in one narrow, left-aligned column on the home
 * page's dark ground, its sections split by hairlines.
 *
 * @param eyebrow - The small line above the name, such as when it was last updated.
 * @param title - The page's name.
 * @param children - The text, section by section.
 */
const ProsePage = ({ eyebrow, title, children }: ProsePageProps) => (
  <>
    <LandingPageHero eyebrow={eyebrow} lead={title} />

    <PageBody>
      <div className="mx-auto flex max-w-3xl flex-col divide-y divide-border/50 text-[0.9375rem] leading-relaxed text-text-muted [&>section]:py-8 [&>section:first-child]:pt-0 [&>section:last-child]:pb-0">
        {children}
      </div>
    </PageBody>
  </>
);

ProsePage.displayName = "ProsePage";

export { ProsePage };
