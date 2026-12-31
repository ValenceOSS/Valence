import type { CastableAudio } from "@ValenceMobile/music/castableAudio.types";

type CastableMusic = CastableAudio & {
  castTheMusic: () => void;
  stopCasting: () => void;
};

export type { CastableMusic };
