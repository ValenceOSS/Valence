import type { APage } from "@ValenceMobile/components/SignedIn/SignedIn.types";

const MUSIC_PAGES: ReadonlySet<APage["kind"]> = new Set([
  "album",
  "artist",
  "playlist",
  "liked",
  "mix",
  "podcast",
  "albums",
  "compilations",
  "artists",
]);

export { MUSIC_PAGES };
