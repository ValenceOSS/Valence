import type { HomeScreenProps } from "@ValenceLabs/screens/media/HomeScreen.types";
import { FILMS } from "@ValenceLabsSite/pages/media/FILMS";
import { filmOf } from "@ValenceLabsSite/pages/media/filmOf";
import { PROFILE } from "@ValenceLabsSite/pages/media/PROFILE";

const HOME = {
  featured: [filmOf("dune-part-two"), filmOf("interstellar"), filmOf("blade-runner-2049")],
  watching: FILMS.filter((f) => f.watched !== undefined),
  added: [
    "oppenheimer",
    "arrival",
    "interstellar",
    "parasite",
    "the-dark-knight",
    "fight-club",
    "inception",
    "dune-part-two",
    "blade-runner-2049",
  ].map(filmOf),
  director: {
    name: "Denis Villeneuve",
    films: ["dune-part-two", "blade-runner-2049", "arrival", "dune-part-two"].map(filmOf),
  },
  profile: PROFILE,
  href: "#/screen-home",
  downloading: 2,
  unread: 14,
} satisfies HomeScreenProps;

export { HOME };
