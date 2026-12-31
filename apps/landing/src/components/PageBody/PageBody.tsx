import type { PageBodyProps } from "@ValenceLanding/components/PageBody/PageBody.types";

/**
 * A run of a getvalence.app page beneath its opening card, set across the full width on the home
 * page's ground with the same edges as every section of the home page.
 *
 * @param children - What the run holds.
 */
const PageBody = ({ children }: PageBodyProps) => (
  <section className="bg-[var(--home-back)] p-6 sm:p-8">{children}</section>
);

PageBody.displayName = "PageBody";

export { PageBody };
