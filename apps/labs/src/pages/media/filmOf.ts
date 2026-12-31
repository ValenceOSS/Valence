import { FILMS } from "@ValenceLabsSite/pages/media/FILMS";
import type { Film } from "@ValenceLabs/screens/media/Film.types";

/** The film with the id given, or the first film where there is none. */
const filmOf = (id: string): Film => FILMS.find((f) => f.id === id) ?? FILMS[0]!;

export { filmOf };
