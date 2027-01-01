import { cn } from "@ValenceLabs/core/functions/cn";
import type { TvShotProps } from "@ValenceLanding/components/HomePage/components/TvShot/TvShot.types";

const WIDTHS = [800, 1600] as const;

const NAMES = { apple: "Apple TV", android: "Android TV" } as const;

/**
 * The television app on a slim television with a low stand, open on its home page.
 *
 * @param system - Which television's app is on it.
 * @param className - Where the caller places it.
 */
const TvShot = ({ system, className }: TvShotProps) => (
  <div className={cn("flex flex-col items-center", className)}>
    <div className="w-full rounded-[0.9%/1.5%] bg-[image:var(--tv-rim)] p-[0.2%]">
      <div className="rounded-[0.8%/1.4%] bg-[var(--tv-bezel)] p-[0.7%]">
        <picture className="contents">
          <source
            type="image/avif"
            srcSet={WIDTHS.map(
              (width) => `/tv/${system}-${width.toString()}.avif ${width.toString()}w`,
            ).join(", ")}
            sizes="(min-width: 64rem) 52vw, 88vw"
          />
          <img
            src={`/tv/${system}-1600.webp`}
            width={1600}
            height={900}
            alt={`The Valence app on ${NAMES[system]}, open on its home page`}
            draggable={false}
            className="block h-auto w-full select-none rounded-[0.3%/0.5%]"
          />
        </picture>
      </div>
    </div>
    <div aria-hidden className="aspect-[5/1] w-[13%] bg-[image:var(--tv-neck)]" />
    <div aria-hidden className="aspect-[48/1] w-[32%] rounded-t-full bg-[image:var(--tv-rim)]" />
  </div>
);

TvShot.displayName = "TvShot";

export { TvShot };
