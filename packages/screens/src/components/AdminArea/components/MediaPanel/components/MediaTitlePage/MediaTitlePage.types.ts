import type { TitlePlace } from "@ValenceScreens/components/AdminArea/components/MediaPanel/TitlePlace.types";
import type { MenuChoice } from "@ValenceScreens/components/GroupedMenu/GroupedMenu.types";
import type { CatalogueAddress } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/CatalogueAddress.types";
import type { Library, MediaSummary } from "@ValenceContracts/schemas/Library";
import type { MediaTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/MediaTitle.types";

type MediaTitlePageProps = {
  title: MediaTitle;
  library: Library | null;
  actionsFor: (title: MediaTitle) => MenuChoice[][];
  excludedIds?: ReadonlySet<string>;
  place: { shown: string; folder: string } | null;
  paths: Readonly<Record<string, string>>;
  onOpenFolder?: (path: string) => void;
  onCorrect?: (media: MediaSummary) => void;
  onOpenInCatalogue?: (address: CatalogueAddress) => void;
  onBack: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  titlePlace?: TitlePlace;
  onTitlePlace?: (place: TitlePlace) => void;
  libraries?: readonly Library[];
  mayManageFiles?: boolean;
  onFilesChanged?: () => void;
  onScan?: (libraryId: string) => void;
};

export type { MediaTitlePageProps };
