import { Suspense, useEffect, useState } from "react";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Rise } from "@ValenceLabs/core/components/Rise/Rise";
import { NAVIGATION } from "@ValenceDocs/content/NAVIGATION";
import { DocsPageFrame } from "@ValenceDocs/components/DocsPageFrame/DocsPageFrame";
import { findNeighbours } from "@ValenceDocs/content/findNeighbours";
import { lazyContent } from "@ValenceDocs/content/lazyContent";
import { DocContent } from "@ValenceDocs/components/DocPageView/components/DocContent/DocContent";
import { OnThisPage } from "@ValenceDocs/components/DocPageView/components/OnThisPage/OnThisPage";
import { PageNeighbours } from "@ValenceDocs/components/DocPageView/components/PageNeighbours/PageNeighbours";
import type { DocPage } from "@ValenceDocs/content/DocPage.types";
import type { PageHeading } from "@ValenceDocs/components/DocPageView/components/DocContent/readHeadings";

type DocPageViewProps = {
  page: DocPage;
};

/**
 * One page of the documentation as a reading column with the list of its sections in a narrow column of its own beside it, both tops level: its section, title and description, its content, and the pages either side of it.
 *
 * @param page - The page to show.
 */
const DocPageView = ({ page }: DocPageViewProps) => {
  const [headings, setHeadings] = useState<readonly PageHeading[]>([]);

  useEffect(() => {
    const description = document.querySelector('meta[name="description"]');
    const before = description?.getAttribute("content") ?? "";

    document.title = `${page.title} | Valence Docs`;
    description?.setAttribute("content", page.description);
    window.scrollTo({ top: 0 });
    setHeadings([]);

    return () => {
      description?.setAttribute("content", before);
    };
  }, [page]);

  return (
    <DocsPageFrame place={{ sectionTitle: page.sectionTitle, title: page.title, headings }}>
      <div className="grid gap-12 xl:grid-cols-[minmax(0,46rem)_13rem] xl:justify-between">
        <article className="min-w-0 max-w-[46rem] text-base">
          <Rise key={`${page.path}-header`}>
            <span className="hidden lg:inline">
              <Badge tone="quiet">{page.sectionTitle}</Badge>
            </span>

            <h1 className="text-balance text-[2rem] sm:text-5xl lg:mt-4 font-semibold leading-[1.05] tracking-[-0.035em] text-text">
              {page.title}
            </h1>

            <p className="mt-3 max-w-2xl text-pretty text-base leading-relaxed sm:mt-4 sm:leading-7 text-text-muted sm:text-lg">
              {page.description}
            </p>
          </Rise>

          <Rise key={`${page.path}-body`} step={1}>
            <Suspense
              fallback={
                <div className="flex justify-center py-24">
                  <Spinner label="Loading the page" />
                </div>
              }
            >
              <DocContent Content={lazyContent(page)} onHeadings={setHeadings} />
            </Suspense>

            <PageNeighbours {...findNeighbours(NAVIGATION, page.path)} />
          </Rise>
        </article>

        <OnThisPage headings={headings} />
      </div>
    </DocsPageFrame>
  );
};

DocPageView.displayName = "DocPageView";

export type { DocPageViewProps };

export { DocPageView };
