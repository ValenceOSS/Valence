import { WallpaperCard } from "@ValenceLanding/components/BrandPage/components/Wallpapers/components/WallpaperCard/WallpaperCard";
import { WALLPAPER_SET } from "@ValenceLanding/components/BrandPage/components/Wallpapers/WALLPAPER_SET";

/**
 * Valence's wallpapers, each with the mark alone or with the name, for a desktop, a Mac, an
 * ultrawide screen and a phone. A phone sets them in a row that is swiped along, the next one always
 * showing at the edge.
 */
const Wallpapers = () => (
  <ul className="grid gap-4 max-sm:-mx-6 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-6 max-sm:gap-3 max-sm:overflow-x-auto max-sm:px-6 max-sm:[scrollbar-width:none] lg:grid-cols-2">
    {WALLPAPER_SET.map((wallpaper) => (
      <WallpaperCard key={wallpaper.id} wallpaper={wallpaper} />
    ))}
  </ul>
);

Wallpapers.displayName = "Wallpapers";

export { Wallpapers };
