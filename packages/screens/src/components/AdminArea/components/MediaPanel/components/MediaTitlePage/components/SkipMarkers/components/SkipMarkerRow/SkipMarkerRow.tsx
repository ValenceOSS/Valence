import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { nameOfSegment } from "@ValenceClient/playback/nameOfSegment";
import type { SegmentOrigin } from "@ValenceContracts/schemas/SegmentMarker";
import { clockToTheTenth } from "@ValenceScreens/admin/clockToTheTenth";
import { SkipMarkerEditor } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SkipMarkers/components/SkipMarkerRow/components/SkipMarkerEditor/SkipMarkerEditor";
import type { SkipMarkerRowProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SkipMarkers/components/SkipMarkerRow/SkipMarkerRow.types";
import { t } from "@ValenceI18n/t";

/**
 * Names where a marker came from: set by hand, read from the chapters, heard in the audio, or
 * brought across from another media server.
 *
 * @param origin - Where it came from.
 * @returns What to call it.
 */
const wordForOrigin = (origin: SegmentOrigin): string => {
  if (origin === "manual") {
    return t("screens.adminArea.skipMarkers.setByHand");
  }

  if (origin === "chapter") {
    return t("screens.adminArea.skipMarkers.fromChapters");
  }

  if (origin === "imported") {
    return t("screens.admin.wordsOfOrigin.imported");
  }

  return t("screens.adminArea.skipMarkers.detected");
};

/**
 * Writes where a stretch runs, from its start to its end.
 *
 * @param span - The stretch.
 * @returns Where it runs.
 */
const runsOf = (span: { startSeconds: number; endSeconds: number }): string =>
  t("screens.adminArea.skipMarkers.runsFromTo", {
    start: clockToTheTenth(span.startSeconds),
    end: clockToTheTenth(span.endSeconds),
  });

/**
 * One kind of stretch of a file among its skip markers: where the player skips it and where that
 * came from, what detection found beneath a marker set by hand, and the editor to change it.
 *
 * @param marker - What was detected and set by hand.
 * @param chapters - The file's chapters, to fill a marker from.
 * @param isEpisode - Whether the season can be marked alike.
 * @param isEditing - Whether its editor is open.
 * @param isBusy - Whether a change to it is being saved.
 * @param onEdit - Opens its editor.
 * @param onCancel - Closes its editor.
 * @param onSave - Sets it by hand, or turns it off with no span.
 * @param onClear - Goes back to what detection found.
 */
const SkipMarkerRow = ({
  marker,
  chapters,
  isEpisode,
  isEditing,
  isBusy,
  onEdit,
  onCancel,
  onSave,
  onClear,
}: SkipMarkerRowProps) => {
  const name = nameOfSegment(marker.kind);
  const chosen =
    marker.manual === null ? marker.detected : { ...marker.manual, origin: "manual" as const };

  return (
    <li className="flex flex-col gap-2 rounded-md border border-border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="font-body text-sm font-medium text-text">{name}</span>
          {marker.isTurnedOff ? (
            <span className="font-body text-sm text-muted">
              {t("screens.adminArea.skipMarkers.turnedOffNothingIsSkipped")}
            </span>
          ) : chosen === null ? (
            <span className="font-body text-sm text-muted">
              {t("screens.adminArea.skipMarkers.nothingDetected")}
            </span>
          ) : (
            <span className="flex flex-wrap items-center gap-2 font-body text-sm text-text">
              {runsOf(chosen)}
              <Badge size="sm" tone={chosen.origin === "manual" ? "accent" : "quiet"}>
                {wordForOrigin(chosen.origin)}
              </Badge>
            </span>
          )}
          {(marker.manual !== null || marker.isTurnedOff) && marker.detected !== null ? (
            <span className="flex flex-wrap items-center gap-2 font-body text-xs text-muted">
              {t("screens.adminArea.skipMarkers.detectionFoundStartToEnd", {
                start: clockToTheTenth(marker.detected.startSeconds),
                end: clockToTheTenth(marker.detected.endSeconds),
              })}
              <Badge size="sm" tone="quiet">
                {wordForOrigin(marker.detected.origin)}
              </Badge>
            </span>
          ) : null}
        </div>
        {isEditing ? null : (
          <Button variant="secondary" size="sm" onClick={onEdit}>
            {t("common.changeName", { name })}
          </Button>
        )}
      </div>
      {isEditing ? (
        <SkipMarkerEditor
          span={chosen ?? marker.detected}
          chapters={chapters}
          isEpisode={isEpisode}
          hasOverride={marker.manual !== null || marker.isTurnedOff}
          isBusy={isBusy}
          onSave={onSave}
          onClear={onClear}
          onCancel={onCancel}
        />
      ) : null}
    </li>
  );
};

SkipMarkerRow.displayName = "SkipMarkerRow";

export { SkipMarkerRow };
