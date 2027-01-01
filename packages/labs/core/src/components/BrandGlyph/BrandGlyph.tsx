import android from "@ValenceBrands/android.svg";
import apple from "@ValenceBrands/apple.svg";
import brave from "@ValenceBrands/brave.svg";
import chrome from "@ValenceBrands/googlechrome.svg";
import discord from "@ValenceBrands/discord.svg";
import docker from "@ValenceBrands/docker.svg";
import firefox from "@ValenceBrands/firefoxbrowser.svg";
import github from "@ValenceBrands/github.svg";
import hitachi from "@ValenceBrands/hitachi.svg";
import lg from "@ValenceBrands/lg.svg";
import linux from "@ValenceBrands/linux.svg";
import opera from "@ValenceBrands/opera.svg";
import qbittorrent from "@ValenceBrands/qbittorrent.svg";
import safari from "@ValenceBrands/safari.svg";
import samsung from "@ValenceBrands/samsung.svg";
import toshiba from "@ValenceBrands/toshiba.svg";
import transmission from "@ValenceBrands/transmission.svg";
import valence from "@ValenceBrands/valence.svg";
import vivaldi from "@ValenceBrands/vivaldi.svg";
import windows from "@ValenceBrands/windows.svg";
import typescript from "@ValenceBrands/typescript.svg";
import rust from "@ValenceBrands/rust.svg";
import react from "@ValenceBrands/react.svg";
import vite from "@ValenceBrands/vite.svg";
import hono from "@ValenceBrands/hono.svg";
import betterauth from "@ValenceBrands/betterauth.svg";
import drizzle from "@ValenceBrands/drizzle.svg";
import postgres from "@ValenceBrands/postgresql.svg";
import tailwind from "@ValenceBrands/tailwindcss.svg";
import radix from "@ValenceBrands/radixui.svg";
import electron from "@ValenceBrands/electron.svg";
import expo from "@ValenceBrands/expo.svg";
import ffmpeg from "@ValenceBrands/ffmpeg.svg";
import vitest from "@ValenceBrands/vitest.svg";
import plex from "@ValenceBrands/plex.svg";
import jellyfin from "@ValenceBrands/jellyfin.svg";
import emby from "@ValenceBrands/emby.svg";
import silo from "@ValenceBrands/silo.svg";
import { cn } from "@ValenceLabs/core/functions/cn";
import { BRAND_OPTICS } from "@ValenceLabs/core/components/BrandGlyph/BRAND_OPTICS";
import type {
  BrandGlyphProps,
  BrandMarkName,
} from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types";

const MARKS: Readonly<Record<BrandMarkName, string>> = {
  android,
  apple,
  brave,
  chrome,
  discord,
  docker,
  firefox,
  github,
  hitachi,
  lg,
  linux,
  opera,
  qbittorrent,
  safari,
  samsung,
  toshiba,
  transmission,
  valence,
  vivaldi,
  windows,
  typescript,
  rust,
  react,
  vite,
  hono,
  betterauth,
  drizzle,
  postgres,
  tailwind,
  radix,
  electron,
  expo,
  ffmpeg,
  vitest,
  plex,
  jellyfin,
  emby,
  silo,
};

const BASE_TEXT_PX = 16;

/**
 * The mark of a browser, a system, a television's maker, a download client or a tool Valence is built with, for saying at a glance what something
 * runs in, where the icon set has only generic shapes. The mark is a file referenced by its address
 * and painted through as a mask, so it takes the colour of the text around it the way an icon does
 * and no SVG is inlined. A mark whose weight sits high or low in its square is moved to centre its
 * weight rather than its square, so it lines up with what sits beside it, and a mark that fills
 * far more of its square than the others is drawn smaller, so it does not outweigh them.
 *
 * @param of - Whose mark it is.
 * @param size - How large to draw it, in pixels at the default text size.
 * @param centreOn - Whether its weight sits in the middle, as suits a mark beside words, or its
 *   shape does, as suits a mark inside a button or a tile, whose edges show an uneven gap.
 * @param label - What to read out in its place, where it stands for something rather than sits
 *   beside words that already say it.
 * @param className - Extra classes for the caller's own layout.
 */
const BrandGlyph = ({ of, size = 16, centreOn = "weight", label, className }: BrandGlyphProps) => {
  const mark = `url("${MARKS[of]}")`;
  const side = `${(size / BASE_TEXT_PX).toString()}rem`;
  const optics = BRAND_OPTICS[of];
  const lift = centreOn === "shape" ? 0 : (0.5 - (optics?.middle ?? 0.5)) * 100;

  return (
    <span
      {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      className={cn("inline-block shrink-0 bg-current", className)}
      style={{
        width: side,
        height: side,
        maskImage: mark,
        WebkitMaskImage: mark,
        maskSize: "contain",
        maskRepeat: "no-repeat",
        maskPosition: "center",
        translate: `0 ${lift.toFixed(1)}%`,
        ...(optics?.scale === undefined ? {} : { scale: optics.scale.toString() }),
      }}
    />
  );
};

BrandGlyph.displayName = "BrandGlyph";

export { BrandGlyph };
