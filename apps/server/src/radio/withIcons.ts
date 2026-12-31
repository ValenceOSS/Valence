import type { RadioStation } from "@ValenceContracts/schemas/RadioStation";
import type { RadioIcon } from "@ValenceServer/radio/RadioStore";

/**
 * Where an icon chosen for a station is drawn from: the address pasted for it, or the picture
 * uploaded for it as the server hands it out.
 *
 * @param icon - The icon chosen.
 * @returns The address.
 */
const iconUrlOf = (icon: RadioIcon): string | null =>
  icon.url ?? (icon.pictureName === null ? null : `/api/radio/icons/${icon.pictureName}`);

/**
 * Puts the icons chosen for stations in place of the logos they came with, keeping each logo it
 * came with beside it so it can be put back and is never lost to a refresh of the directory.
 *
 * @param stations - The stations, as kept or found.
 * @param icons - The icons chosen, by station.
 * @returns The stations, with their chosen icons.
 */
const withIcons = (
  stations: readonly RadioStation[],
  icons: ReadonlyMap<string, RadioIcon>,
): RadioStation[] =>
  stations.map((station) => {
    const icon = icons.get(station.key);
    const url = icon === undefined ? null : iconUrlOf(icon);

    return icon === undefined || url === null
      ? { ...station, defaultLogoUrl: station.logoUrl, iconScope: null }
      : { ...station, logoUrl: url, defaultLogoUrl: station.logoUrl, iconScope: icon.scope };
  });

export { withIcons };
