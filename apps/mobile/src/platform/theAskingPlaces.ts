type AskingPlaces = {
  stand: (place: string) => () => void;
  read: () => string | null;
  subscribe: (listen: () => void) => () => void;
};

let made: AskingPlaces | null = null;

/**
 * Every layer the phone could draw the asking sheet in, newest last, so the sheet is drawn in the
 * one on top. iOS presents a sheet only from the layer on top: one drawn at the root while a card
 * is up as a page sheet is refused, and never rises.
 *
 * @returns The places, shared by every asking sheet.
 */
const theAskingPlaces = (): AskingPlaces => {
  if (made !== null) {
    return made;
  }

  let places: string[] = [];
  const listeners = new Set<() => void>();
  const tell = () => {
    for (const listen of listeners) {
      listen();
    }
  };

  made = {
    stand: (place) => {
      places = [...places.filter((standing) => standing !== place), place];
      tell();

      return () => {
        places = places.filter((standing) => standing !== place);
        tell();
      };
    },
    read: () => places.at(-1) ?? null,
    subscribe: (listen) => {
      listeners.add(listen);

      return () => {
        listeners.delete(listen);
      };
    },
  };

  return made;
};

export { theAskingPlaces };
