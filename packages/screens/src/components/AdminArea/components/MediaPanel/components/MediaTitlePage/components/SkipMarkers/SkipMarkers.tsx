import { useState } from "react";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { clearSegmentMarker } from "@ValenceClient/admin/clearSegmentMarker";
import { markSegment } from "@ValenceClient/admin/markSegment";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { playbackQueries } from "@ValenceClient/query/playbackQueries";
import type { SegmentKind } from "@ValenceContracts/schemas/MediaSegment";
import type { SegmentMarkerList } from "@ValenceContracts/schemas/SegmentMarker";
import { SkipMarkerRow } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SkipMarkers/components/SkipMarkerRow/SkipMarkerRow";
import type { SkipMarkersProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SkipMarkers/SkipMarkers.types";
import { t } from "@ValenceI18n/t";

const SHOWN: readonly SegmentKind[] = ["intro", "credits", "recap", "preview"];

/**
 * A file's skip markers on its Files tab: for its intro, credits, recap and preview, what detection
 * found and where, and what an administrator set over it by hand, on the file or its whole season.
 *
 * @param mediaId - The file.
 * @param isEpisode - Whether the file is an episode, whose season can be marked alike.
 */
const SkipMarkers = ({ mediaId, isEpisode = false }: SkipMarkersProps) => {
  const canMark = useServerHas("segments.setByHand") === true;
  const cache = useQueryClient();
  const markers = useQuery({ ...adminQueries.segmentMarkers(mediaId), enabled: canMark });
  const chapters = useQuery({ ...playbackQueries.chapters(mediaId), enabled: canMark });
  const [editing, setEditing] = useState<SegmentKind | null>(null);
  const [busy, setBusy] = useState<SegmentKind | null>(null);

  if (!canMark) {
    return null;
  }

  const change = async (kind: SegmentKind, asking: () => Promise<SegmentMarkerList>) => {
    setBusy(kind);

    try {
      const answer = await asking();

      cache.setQueryData(adminQueries.segmentMarkers(mediaId).queryKey, answer.markers);
      void cache.invalidateQueries({ queryKey: [...adminQueries.key, "segmentMarkers"] });
      void cache.invalidateQueries({ queryKey: [...playbackQueries.key, "segments"] });
      setEditing(null);
      worked(
        answer.files > 1
          ? t("screens.adminArea.skipMarkers.savedOnEpisodes", { count: answer.files })
          : t("screens.adminArea.skipMarkers.markersSaved"),
      );
    } catch (error) {
      failed(
        error instanceof Error
          ? error.message
          : t("client.admin.markSegment.theMarkerCouldNotBeSaved"),
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card title={t("screens.adminArea.skipMarkers.skipMarkers")}>
      <div className="flex flex-col gap-3">
        <p className="font-body text-xs text-muted">
          {t("screens.adminArea.skipMarkers.whereThePlayerOffersToSkip")}
        </p>
        <ul className="flex flex-col gap-2">
          {SHOWN.flatMap((kind) => {
            const marker = markers.data?.find((one) => one.kind === kind);

            return marker === undefined
              ? []
              : [
                  <SkipMarkerRow
                    key={kind}
                    marker={marker}
                    chapters={chapters.data ?? []}
                    isEpisode={isEpisode}
                    isEditing={editing === kind}
                    isBusy={busy === kind}
                    onEdit={() => {
                      setEditing(kind);
                    }}
                    onCancel={() => {
                      setEditing(null);
                    }}
                    onSave={(span, isWholeSeason) => {
                      void change(kind, () => markSegment(mediaId, kind, span, isWholeSeason));
                    }}
                    onClear={(isWholeSeason) => {
                      void change(kind, () => clearSegmentMarker(mediaId, kind, isWholeSeason));
                    }}
                  />,
                ];
          })}
        </ul>
      </div>
    </Card>
  );
};

SkipMarkers.displayName = "SkipMarkers";

export { SkipMarkers };
