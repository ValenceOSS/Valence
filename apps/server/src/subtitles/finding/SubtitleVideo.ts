import type { ReleaseParts } from "@ValenceServer/subtitles/finding/ReleaseParts";

type SubtitleVideo = {
  kind: "movie" | "episode";
  parts: ReleaseParts;
  season: number | null;
  episode: number | null;
  frameRate: number | null;
};

export type { SubtitleVideo };
