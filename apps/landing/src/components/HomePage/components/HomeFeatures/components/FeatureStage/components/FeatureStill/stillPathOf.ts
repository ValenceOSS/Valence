import type { HomeFeature } from "@ValenceLanding/components/HomePage/components/HomeFeatures/HomeFeature";

/**
 * Where the picture of the app open on a kind of thing Valence does is served from.
 *
 * @param id - The kind.
 * @param theme - Whether the app is light or dark in it.
 * @param width - How many pixels wide.
 * @param format - Which kind of picture file, AVIF unless it is the WebP kept for an older browser.
 * @returns Its address on the site.
 */
const stillPathOf = (
  id: HomeFeature["id"],
  theme: "light" | "dark",
  width: number,
  format: "avif" | "webp" = "avif",
): string => `/features/${id}-${theme}-${width.toString()}.${format}`;

export { stillPathOf };
