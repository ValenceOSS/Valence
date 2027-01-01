type BrandMarkName =
  | "android"
  | "apple"
  | "brave"
  | "chrome"
  | "discord"
  | "docker"
  | "firefox"
  | "github"
  | "hitachi"
  | "lg"
  | "linux"
  | "opera"
  | "qbittorrent"
  | "safari"
  | "samsung"
  | "toshiba"
  | "transmission"
  | "valence"
  | "vivaldi"
  | "windows"
  | "typescript"
  | "rust"
  | "react"
  | "vite"
  | "hono"
  | "betterauth"
  | "drizzle"
  | "postgres"
  | "tailwind"
  | "radix"
  | "electron"
  | "expo"
  | "ffmpeg"
  | "vitest"
  | "plex"
  | "jellyfin"
  | "emby"
  | "silo";

type BrandGlyphProps = {
  of: BrandMarkName;
  size?: number;
  centreOn?: "weight" | "shape" | undefined;
  label?: string;
  className?: string;
};

export type { BrandGlyphProps, BrandMarkName };
