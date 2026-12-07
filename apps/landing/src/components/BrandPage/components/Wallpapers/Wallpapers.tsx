import { WallpaperCard } from './components/WallpaperCard/WallpaperCard';
import { WALLPAPER_SET } from './WALLPAPER_SET';

/**
 * Valence's wallpapers, each with the mark alone or with the name, for a desktop, a Mac, an
 * ultrawide screen and a phone.
 */
const Wallpapers = () => (
  <ul className="grid gap-1.5 rounded-[1.6rem] border border-[var(--surface-line)] bg-[var(--frame-panel)] p-1.5 lg:grid-cols-2">
    {WALLPAPER_SET.map((wallpaper) => (
      <WallpaperCard key={wallpaper.id} wallpaper={wallpaper} />
    ))}
  </ul>
);

Wallpapers.displayName = 'Wallpapers';

export { Wallpapers };
