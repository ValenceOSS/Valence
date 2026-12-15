import { WallpaperCard } from '@ValenceLanding/components/BrandPage/components/Wallpapers/components/WallpaperCard/WallpaperCard';
import { WALLPAPER_SET } from '@ValenceLanding/components/BrandPage/components/Wallpapers/WALLPAPER_SET';

/**
 * Valence's wallpapers, each with the mark alone or with the name, for a desktop, a Mac, an
 * ultrawide screen and a phone.
 */
const Wallpapers = () => (
  <ul className="grid gap-4 lg:grid-cols-2">
    {WALLPAPER_SET.map((wallpaper) => (
      <WallpaperCard key={wallpaper.id} wallpaper={wallpaper} />
    ))}
  </ul>
);

Wallpapers.displayName = 'Wallpapers';

export { Wallpapers };
