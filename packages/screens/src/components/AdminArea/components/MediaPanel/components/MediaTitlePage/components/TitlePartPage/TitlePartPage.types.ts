import type { ArtworkPart } from "@ValenceClient/library/queryOfPart";
import type { ReactNode } from "react";
import type { Crumb } from "@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs.types";
import type { TitleTab } from "@ValenceScreens/components/AdminArea/components/MediaPanel/TitlePlace.types";

type TitlePartPageProps = {
  scope: "season" | "episode";
  mediaId: string;
  name: string;
  aside: string | null;
  imageUrl: string | null;
  trail: readonly Crumb[];
  onTrail: (id: string) => void;
  badges: ReactNode;
  facts: readonly { label: string; value: string }[];
  actions: ReactNode;
  tab: TitleTab;
  onTab: (tab: TitleTab) => void;
  filesLabel: string;
  files: ReactNode;
  onPrevious?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  artworkPart?: ArtworkPart;
};

export type { TitlePartPageProps };
