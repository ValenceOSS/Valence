import { cn } from "@ValenceUI/cn";
import { NAVIGATION } from "@ValenceDocs/content/NAVIGATION";
import { DocsNav } from "@ValenceDocs/components/DocsNav/DocsNav";
import type { DocsPageFrameProps } from "@ValenceDocs/components/DocsPageFrame/DocsPageFrame.types";

/**
 * What a page of the documentation sits on: one centred grid below the bar with the page edges the home page uses, and on a wide screen the list of every page in a column of its own beside it, its top level with the page's and staying in view as the page scrolls.
 *
 * @param isWide - Whether the page takes the whole card, as the API reference does, with no list.
 * @param children - The page.
 */
const DocsPageFrame = ({ isWide = false, children }: DocsPageFrameProps) => (
  <div className="pt-[clamp(6.5rem,8vw,7.5rem)]">
    <div
      className={cn(
        "mx-auto grid w-full gap-12 px-6 pb-16 sm:px-8",
        isWide ? "" : "max-w-7xl lg:grid-cols-[15rem_minmax(0,1fr)]",
      )}
    >
      {isWide ? null : (
        <aside className="sticky top-24 hidden max-h-[calc(100svh-7rem)] self-start overflow-y-auto lg:block">
          <DocsNav sections={NAVIGATION} />
        </aside>
      )}

      <div className="min-w-0">{children}</div>
    </div>
  </div>
);

DocsPageFrame.displayName = "DocsPageFrame";

export { DocsPageFrame };
