import type { ReactNode } from "react";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import type { DOWNLOAD_KINDS } from "@ValenceMobile/components/TheDownloads/DOWNLOAD_KINDS";

type ADownloadKind = (typeof DOWNLOAD_KINDS)[number];

type TheDownloadsProps = {
  onWatch: (file: HeldFile) => void;
  onPlaying?: (heard: "music" | "book") => void;
  onBack?: () => void;
  header?: ReactNode;
  onScrolled?: (isScrolled: boolean) => void;
  searchingFor?: string;
  isBare?: boolean;
  kind?: ADownloadKind;
  onOpenKind?: (kind: ADownloadKind) => void;
  show?: string;
  onOpenShow?: (show: string) => void;
};

export type { ADownloadKind, TheDownloadsProps };
