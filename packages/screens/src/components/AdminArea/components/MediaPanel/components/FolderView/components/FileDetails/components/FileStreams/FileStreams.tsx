import { useQuery } from "@tanstack/react-query";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { ListHeading } from "@ValenceLabs/core/components/ListHeading/ListHeading";
import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { describeRange } from "@ValenceClient/library/describeRange";
import { describeChannels, describeLanguage } from "@ValenceCore/functions/describeTrack";
import { describeAudioCodec } from "@ValenceClient/library/describeAudioCodec";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { sharpestStepOf } from "@ValenceCore/functions/sharpestStepOf";
import { bitrateOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/bitrateOf";
import type { FileStreamsProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/components/FileStreams/FileStreams.types";
import { t } from "@ValenceI18n/t";

/**
 * What is inside a file the library has read: its picture, each sound track laid out as fully as
 * the picture is, and every subtitle track, so a file can be told apart from its neighbours without opening it in a player. Says
 * nothing until the library's reading of it has arrived, rather than a column of dashes.
 *
 * @param mediaId - The library's own record of the file.
 */
const FileStreams = ({ mediaId }: FileStreamsProps) => {
  const read = useQuery(libraryQueries.detail(mediaId));
  const file = read.data;

  if (file === undefined || file === null) {
    return null;
  }

  const range = describeRange(file.videoRange);
  const base =
    file.videoRangeBase === null ||
    file.videoRangeBase === undefined ||
    file.videoRangeBase === file.videoRange
      ? null
      : describeRange(file.videoRangeBase);
  const frameRate =
    file.videoFrameRate === null || file.videoFrameRate === undefined
      ? null
      : Number(file.videoFrameRate.toFixed(3)).toString();

  return (
    <>
      <section className="flex flex-col">
        <ListHeading>{t("common.video")}</ListHeading>
        <ListFact label={t("common.quality")}>{sharpestStepOf(file)?.label ?? "—"}</ListFact>
        <ListFact label={t("screens.profileEditor.customFormats.hdr")}>
          {range === null
            ? t("common.none")
            : base === null
              ? range
              : t("screens.adminArea.fileStreams.rangeWithFallback", { range, base })}
        </ListFact>
        <ListFact label={t("screens.reencodeDialog.codec")}>
          {t("screens.adminArea.fileStreams.codecAtBits", {
            codec: file.videoCodec.toUpperCase(),
            bits: file.videoBitDepth.toString(),
          })}
        </ListFact>
        <ListFact label={t("common.resolution")}>
          {t("screens.adminArea.fileStreams.widthByHeight", {
            width: file.width.toString(),
            height: file.height.toString(),
          })}
        </ListFact>
        {frameRate === null ? null : (
          <ListFact label={t("tv.player.streamStats.frameRate")}>
            {t("screens.adminArea.fileStreams.framesASecond", { rate: frameRate })}
          </ListFact>
        )}
        <ListFact label={t("common.bitrate")}>{bitrateOf(file.bitrateKbps)}</ListFact>
        <ListFact label={t("screens.adminArea.titlePage.trackTable.length")}>
          {formatDuration(file.durationSeconds)}
        </ListFact>
      </section>

      {file.audioStreams.map((track, position) => (
        <section key={track.index} className="flex flex-col">
          <ListHeading>
            <span className="flex items-center justify-between gap-2">
              {file.audioStreams.length === 1
                ? t("common.audio")
                : t("screens.adminArea.fileStreams.audioNumbered", { number: position + 1 })}
              {track.isDefault && file.audioStreams.length > 1 ? (
                <Badge size="sm">{t("common.default")}</Badge>
              ) : null}
            </span>
          </ListHeading>
          <ListFact label={t("common.language")}>
            {describeLanguage(track.language) ?? "—"}
          </ListFact>
          <ListFact label={t("screens.reencodeDialog.codec")}>
            {[
              describeAudioCodec(track.codec.toLowerCase()),
              track.isAtmos ? describeAudioCodec("atmos") : null,
            ]
              .filter((part) => part !== null)
              .join(" · ")}
          </ListFact>
          <ListFact label={t("client.library.useLibraryFilters.channelLayout")}>
            {describeChannels(track.channels)}
          </ListFact>
          {track.bitrateKbps === null || track.bitrateKbps === undefined ? null : (
            <ListFact label={t("common.bitrate")}>{bitrateOf(track.bitrateKbps)}</ListFact>
          )}
          {track.sampleRate === null || track.sampleRate === undefined ? null : (
            <ListFact label={t("screens.adminArea.fileStreams.sampleRate")}>
              {t("screens.adminArea.fileStreams.kilohertz", {
                rate: Number((track.sampleRate / 1000).toFixed(1)).toString(),
              })}
            </ListFact>
          )}
        </section>
      ))}

      {file.subtitleStreams.length === 0 ? null : (
        <section className="flex flex-col">
          <ListHeading>{t("common.subtitles")}</ListHeading>
          <ul className="flex flex-col">
            {file.subtitleStreams.map((track, position) => (
              <li
                key={track.index}
                className="flex min-h-7 items-center justify-between gap-3 px-2.5 py-1 font-medium text-text"
              >
                <span className="min-w-0">
                  {[
                    describeLanguage(track.language) ??
                      t("common.numbered", { number: position + 1 }),
                    track.format === "unknown" ? null : track.format.toUpperCase(),
                  ]
                    .filter((part) => part !== null)
                    .join(" · ")}
                </span>
                {track.isForced ? (
                  <Badge size="sm">{t("screens.adminArea.fileStreams.forced")}</Badge>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
};

FileStreams.displayName = "FileStreams";

export { FileStreams };
