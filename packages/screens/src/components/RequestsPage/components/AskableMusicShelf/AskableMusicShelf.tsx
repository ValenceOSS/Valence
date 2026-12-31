import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { AskableMusicTile } from "@ValenceScreens/components/RequestsPage/components/AskableMusicTile/AskableMusicTile";
import type { AskableMusicShelfProps } from "@ValenceScreens/components/RequestsPage/components/AskableMusicShelf/AskableMusicShelf.types";

/**
 * One shelf of albums or artists to ask for, drawn as covers and faces rather than as posters.
 *
 * @param shelf - What is on the shelf.
 * @param onAsk - Called with the album or artist to open, as its address names it.
 */
const AskableMusicShelf = ({ shelf, onAsk }: AskableMusicShelfProps) => (
  <Rail title={shelf.title} cards="person">
    {shelf.titles.map((title) => (
      <AskableMusicTile key={title.id} title={title} onAsk={onAsk} />
    ))}
  </Rail>
);

AskableMusicShelf.displayName = "AskableMusicShelf";

export { AskableMusicShelf };
