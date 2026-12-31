import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { CoverLanding } from "@ValenceScreens/components/CoverLanding/CoverLanding";
import type { CoverWaitingProps } from "@ValenceScreens/components/CoverWaiting/CoverWaiting.types";

/**
 * A page being read, drawn as its cover in the middle with a spinner under it: a cover flying in
 * from the card pressed waits here until the page is drawn.
 *
 * @param names - The names the cover is taken under here.
 * @param label - What is being read, for anybody not looking.
 * @param cover - The cover, where it is known before the page is read.
 */
const CoverWaiting = ({ names, label, cover }: CoverWaitingProps) => (
  <div aria-busy className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
    <CoverLanding names={names} className="aspect-square w-56">
      {cover}
    </CoverLanding>
    <Spinner size="lg" label={label} className="text-muted" />
  </div>
);

CoverWaiting.displayName = "CoverWaiting";

export { CoverWaiting };
