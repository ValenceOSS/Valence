import { useState } from "react";
import { Download as DownloadIcon } from "@keyline-icons/react/fill";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { cn } from "@ValenceLabs/core/functions/cn";
import { WALLPAPER_SIZES } from "@ValenceLanding/components/BrandPage/components/Wallpapers/WALLPAPER_SET";
import type { WallpaperCardProps } from "@ValenceLanding/components/BrandPage/components/Wallpapers/components/WallpaperCard/WallpaperCard.types";

const LOGOS = [
  { id: "mark", label: "Mark" },
  { id: "lockup", label: "Mark and name" },
] as const;

/**
 * One wallpaper: its picture at desktop and phone size, a choice of the mark alone or with the name,
 * and a download for each screen it comes in.
 *
 * @param wallpaper - Which wallpaper.
 */
const WallpaperCard = ({ wallpaper }: WallpaperCardProps) => {
  const [logo, setLogo] = useState<string>("mark");
  const base = `/brand/wallpapers/valence-${wallpaper.file}-${logo}`;

  return (
    <li className="flex list-none flex-col gap-4 rounded-panel bg-[var(--brand-tile)] p-3 max-sm:w-[88%] max-sm:shrink-0 max-sm:snap-start">
      <div className="flex items-end gap-2">
        <img
          src={`/brand/wallpapers/previews/valence-${wallpaper.file}-${logo}-16x9.jpg`}
          alt=""
          loading="lazy"
          className="aspect-video min-w-0 flex-1 rounded-tile object-cover"
        />
        <img
          src={`/brand/wallpapers/previews/valence-${wallpaper.file}-${logo}-9x16.jpg`}
          alt=""
          loading="lazy"
          className="aspect-[9/16] w-[22%] rounded-tile object-cover"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <span className="flex flex-col">
          <span className="text-base font-semibold text-text">{wallpaper.name}</span>
          <span className="text-sm text-muted">{wallpaper.look}</span>
        </span>
        <ToggleGroup
          label={`Logo on ${wallpaper.name}`}
          size="sm"
          className="self-center"
          value={logo}
          onValueChange={setLogo}
        >
          {LOGOS.map(({ id, label }) => (
            <Toggle key={id} value={id}>
              {label}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>

      <div className="flex flex-wrap gap-1.5 px-1 pb-1 max-sm:mt-auto sm:gap-2">
        {WALLPAPER_SIZES.map((size) => (
          <Link
            key={size.id}
            href={`${base}-${size.id}.jpg`}
            download={`Valence ${wallpaper.name} ${wallpaper.look} ${size.label}.jpg`}
            look="bare"
            data-size="sm"
            className={cn(
              buttonStyles({ variant: "secondary", size: "sm" }),
              "no-underline max-sm:h-9 max-sm:flex-1 max-[22.5rem]:basis-2/5 max-sm:gap-1 max-sm:px-1",
            )}
          >
            <Icon of={DownloadIcon} size={14} />
            {size.label}
          </Link>
        ))}
      </div>
    </li>
  );
};

WallpaperCard.displayName = "WallpaperCard";

export { WallpaperCard };
