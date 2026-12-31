import { useState } from "react";
import { Download as DownloadIcon } from "@keyline-icons/react/fill";
import { buttonStyles } from "@ValenceUI/Button/buttonStyles";
import { Icon } from "@ValenceUI/Icon";
import { Link } from "@ValenceUI/Link";
import { SegmentedRow } from "@ValenceUI/SegmentedRow";
import { cn } from "@ValenceUI/cn";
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
    <li className="flex list-none flex-col gap-4 rounded-xl bg-[var(--brand-tile)] p-3">
      <div className="flex items-end gap-2">
        <img
          src={`/brand/wallpapers/previews/valence-${wallpaper.file}-${logo}-16x9.jpg`}
          alt=""
          loading="lazy"
          className="aspect-video min-w-0 flex-1 rounded-lg object-cover"
        />
        <img
          src={`/brand/wallpapers/previews/valence-${wallpaper.file}-${logo}-9x16.jpg`}
          alt=""
          loading="lazy"
          className="aspect-[9/16] w-[22%] rounded-lg object-cover"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <span className="flex flex-col">
          <span className="text-base font-semibold text-text">{wallpaper.name}</span>
          <span className="text-sm text-text-muted">{wallpaper.look}</span>
        </span>
        <SegmentedRow
          label={`Logo on ${wallpaper.name}`}
          size="sm"
          items={LOGOS.map(({ id, label }) => ({ id, label }))}
          value={logo}
          onSelect={setLogo}
        />
      </div>

      <div className="flex flex-wrap gap-2 px-1 pb-1">
        {WALLPAPER_SIZES.map((size) => (
          <Link
            key={size.id}
            href={`${base}-${size.id}.jpg`}
            downloadAs={`Valence ${wallpaper.name} ${wallpaper.look} ${size.label}.jpg`}
            look="bare"
            className={cn(
              buttonStyles({ variant: "secondary", size: "sm" }),
              "gap-1.5 no-underline",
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
