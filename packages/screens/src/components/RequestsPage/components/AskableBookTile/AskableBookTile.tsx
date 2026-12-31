import { CatalogueTile } from "@ValenceScreens/components/RequestsPage/components/CatalogueTile/CatalogueTile";
import type { AskableBookTileProps } from "@ValenceScreens/components/RequestsPage/components/AskableBookTile/AskableBookTile.types";

/**
 * One book that can be asked for, drawn as a poster card: who wrote it and when, where it stands with
 * this server — in the library already, asked for, or there to be asked for — and pressing it opens
 * the page for asking.
 *
 * @param title - The book.
 * @param onAsk - Told what was chosen, in the form the address knows it by.
 */
const AskableBookTile = ({ title, onAsk }: AskableBookTileProps) => (
  <CatalogueTile
    title={title}
    subtitle={[title.subtitle, title.year?.toString() ?? null]
      .filter((part) => part !== null)
      .join(" · ")}
    onAsk={onAsk}
  />
);

AskableBookTile.displayName = "AskableBookTile";

export { AskableBookTile };
