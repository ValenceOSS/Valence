import type { Viewing } from "@ValenceServer/taste/Viewing";

type TitleHistory = {
  isSeries: boolean;
  viewings: readonly Viewing[];
  stars: number | null;
  isFavourite: boolean;
};

export type { TitleHistory };
