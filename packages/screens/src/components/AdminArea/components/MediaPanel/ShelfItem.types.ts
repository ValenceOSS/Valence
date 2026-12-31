import type { UnreadableFile } from "@ValenceContracts/schemas/LibraryHealth";

type ShelfItem = {
  id: string;
  name: string;
  year: number | null;
  detail: string;
  cover: string | null;
  isSquare: boolean;
  sizeBytes: number | null;
  addedAt: string;
  onCorrect: (() => void) | null;
  onEditChapters?: () => void;
  place: { shown: string; folder: string } | null;
  unreadable?: UnreadableFile;
  leaveOut?: { path: string; isFolder: boolean };
  readAgain?: readonly string[];
  children?: ShelfItem[];
  childrenAre?: "files" | "tracks";
  number?: string;
  match?: "matched" | "review" | "unmatched";
};

export type { ShelfItem };
