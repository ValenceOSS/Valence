import type { ColumnDef } from "@tanstack/react-table";
import type { MusicTrack } from "@ValenceContracts/schemas/Music";
import type { trackListFeatures } from "@ValenceScreens/components/TrackList/trackListFeatures";

type TrackListRow = { index: number; track: MusicTrack };

const trackListColumns: ColumnDef<typeof trackListFeatures, TrackListRow>[] = [
  { id: "position", accessorFn: (row) => row.index, sortDescFirst: false },
  { id: "title", accessorFn: (row) => row.track.title.toLocaleLowerCase(), sortDescFirst: false },
  {
    id: "album",
    accessorFn: (row) => row.track.album.title.toLocaleLowerCase(),
    sortDescFirst: false,
  },
  { id: "duration", accessorFn: (row) => row.track.durationSeconds, sortDescFirst: false },
];

export type { TrackListRow };

export { trackListColumns };
