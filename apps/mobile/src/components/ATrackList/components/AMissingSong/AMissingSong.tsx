import { showActionSheet } from "@ValenceMobile/platform/showActionSheet";
import { Download, MoreHorizontal } from "@keyline-icons/react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { APreviewButton } from "@ValenceMobile/components/APreviewButton/APreviewButton";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AMissingSongProps } from "@ValenceMobile/components/ATrackList/components/AMissingSong/AMissingSong.types";
import { t } from "@ValenceI18n/t";

const COVER = 44;

const styles = StyleSheet.create({
  cover: {
    alignItems: "center",
    borderRadius: 6,
    borderWidth: 1,
    height: COVER,
    justifyContent: "center",
    overflow: "hidden",
    width: COVER,
  },
  faded: { height: "100%", opacity: 0.4, position: "absolute", width: "100%" },
  lead: { alignItems: "center", justifyContent: "center", minWidth: 24 },
  menu: { padding: 8 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 8 },
  said: { flex: 1, gap: 2 },
  side: { alignItems: "center", flexDirection: "row", gap: 12 },
});

/**
 * A song a playlist holds that the library does not have yet, drawn in its place among the songs it
 * does, as the web draws it: muted, with its album's cover faded where the
 * list shows covers. Where there is a preview of it, a play mark over its cover, or in place of the
 * download mark where the list shows no covers, plays it. Its request button finds its album to
 * request, where that may be done, or says it is requested where somebody has asked for it already,
 * and its menu opens its artist or album and takes it out of a playlist of yours.
 *
 * @param title - The song.
 * @param artist - Who it is by.
 * @param hasCover - Whether the list shows covers.
 * @param coverUrl - Its album's cover, where one is known, on this server or elsewhere.
 * @param previewUrl - Where a short preview of it plays from, where Deezer has one.
 * @param asksForTheSong - Whether its request offers the song itself, not only its album.
 * @param isRequested - Whether somebody has asked for the song on its own already.
 * @param onChoose - Requests it, or its album, where somebody may.
 * @param onRemove - Takes it out, where this is a playlist of yours.
 * @param onArtist - Opens its artist, where its menu may.
 * @param onAlbum - Opens the album it is on, where its menu may.
 */
const AMissingSong = ({
  title,
  artist,
  hasCover,
  coverUrl,
  previewUrl = null,
  asksForTheSong = false,
  isRequested = false,
  onChoose,
  onRemove,
  onArtist,
  onAlbum,
}: AMissingSongProps) => {
  const colours = useTheColours();
  const [isCoverMissing, setIsCoverMissing] = useState(false);
  const said = (
    <View style={styles.side}>
      {hasCover ? (
        <View
          style={[
            styles.cover,
            {
              backgroundColor: colours.surfaceRaised,
              borderColor: colours.border,
              borderStyle: "dashed",
            },
          ]}
        >
          {coverUrl === null || isCoverMissing ? null : (
            <ARemotePicture
              style={styles.faded}
              uri={onThisServer(coverUrl)}
              onMissing={() => {
                setIsCoverMissing(true);
              }}
            />
          )}
          <APreviewButton src={previewUrl} title={title} over="cover" />
        </View>
      ) : (
        <View style={styles.lead}>
          <APreviewButton
            src={previewUrl}
            title={title}
            over="number"
            otherwise={<Icon of={Download} size={16} colour={colours.textMuted} />}
          />
        </View>
      )}

      <View style={styles.said}>
        <Words lines={1} tone="muted">
          {title}
        </Words>
        <Words size="small" tone="muted" lines={1}>
          {t("common.artistNotInYourLibrary", { artist })}
        </Words>
      </View>
    </View>
  );
  const choices = [
    ...(onArtist === undefined ? [] : [{ label: t("common.goToArtist"), run: onArtist }]),
    ...(onAlbum === undefined ? [] : [{ label: t("common.goToAlbum"), run: onAlbum }]),
    ...(onRemove === undefined
      ? []
      : [{ label: t("common.removeFromThisPlaylist"), run: onRemove }]),
  ];

  return (
    <View style={styles.row}>
      <View style={styles.said}>{said}</View>

      {isRequested ? (
        <Words size="small" tone="muted">
          {t("common.requested")}
        </Words>
      ) : onChoose === undefined ? null : (
        <Button
          tone="bare"
          label={
            asksForTheSong
              ? t("common.requestTitle", { title })
              : t("common.requestTheAlbumTitleIsOn", { title })
          }
          onPress={onChoose}
        >
          <View style={styles.menu}>
            <Icon of={Download} size={20} colour={colours.text} />
          </View>
        </Button>
      )}

      {choices.length === 0 ? null : (
        <Button
          tone="bare"
          label={t("common.moreForTitle", { title })}
          onPress={() => {
            showActionSheet(
              {
                title,
                options: [...choices.map((choice) => choice.label), t("common.cancel")],
                cancelButtonIndex: choices.length,
                ...(onRemove === undefined ? {} : { destructiveButtonIndex: choices.length - 1 }),
              },
              (picked) => {
                choices[picked]?.run();
              },
            );
          }}
        >
          <View style={styles.menu}>
            <Icon of={MoreHorizontal} size={20} colour={colours.textMuted} />
          </View>
        </Button>
      )}
    </View>
  );
};

AMissingSong.displayName = "AMissingSong";

export { AMissingSong };
