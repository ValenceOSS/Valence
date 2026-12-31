import type { ADownloadKind } from "@ValenceMobile/components/TheDownloads/TheDownloads.types";

const DOWNLOAD_KIND_COLOURS: Record<"light" | "dark", Record<ADownloadKind, string>> = {
  light: { films: "#315ef1", shows: "#2e8b45", music: "#8d6800", audiobooks: "#14868d" },
  dark: { films: "#396bff", shows: "#4fc46a", music: "#f5d589", audiobooks: "#5fd0d6" },
};

export { DOWNLOAD_KIND_COLOURS };
