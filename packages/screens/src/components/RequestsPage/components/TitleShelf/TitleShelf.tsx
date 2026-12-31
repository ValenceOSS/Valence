import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { CatalogueTile } from "@ValenceScreens/components/RequestsPage/components/CatalogueTile/CatalogueTile";
import { SeeAllButton } from "@ValenceScreens/components/RequestsPage/components/SeeAllButton/SeeAllButton";
import type { TitleShelfProps } from "@ValenceScreens/components/RequestsPage/components/TitleShelf/TitleShelf.types";

/**
 * One shelf of films or series to ask for, with a way to see the whole list it was taken from
 * beside its title where there is one.
 *
 * @param shelf - What is on the shelf, and what it was taken from.
 * @param onAsk - Called with the title to open, as its address names it.
 * @param onBrowse - Called with the whole list to show.
 */
const TitleShelf = ({ shelf, onAsk, onBrowse }: TitleShelfProps) => {
  const { browse } = shelf;

  return (
    <Rail
      title={shelf.title}
      cards="poster"
      action={
        browse === null ? undefined : (
          <SeeAllButton
            of={shelf.title}
            onOpen={() => {
              onBrowse(browse);
            }}
          />
        )
      }
    >
      {shelf.titles.map((title) => (
        <CatalogueTile key={title.id} title={title} onAsk={onAsk} />
      ))}
    </Rail>
  );
};

TitleShelf.displayName = "TitleShelf";

export { TitleShelf };
