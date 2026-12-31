import { useCallback, useEffect, useRef, useState } from "react";
import { albumsByTheArtist } from "@ValenceClient/requests/albumsByTheArtist";
import { albumNamed } from "@ValenceClient/requests/albumNamed";
import { askingOf } from "@ValenceScreens/requests/askingOf";
import { useQuery } from "@tanstack/react-query";
import { whySearchFailed } from "@ValenceClient/query/whySearchFailed";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { askForSong } from "@ValenceClient/requests/askForSong";
import { useMayRequestSongs } from "@ValenceClient/requests/useMayRequestSongs";
import { useRereadAfterSongRequest } from "@ValenceClient/requests/useRereadAfterSongRequest";
import { AskableMusicTile } from "@ValenceScreens/components/RequestsPage/components/AskableMusicTile/AskableMusicTile";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { MissingSongDialogProps } from "@ValenceScreens/components/MissingSongDialog/MissingSongDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Requests a song not in the library: on its own, where the server can fetch one, filed with its
 * album — or else its whole album, found in the catalogue by its artist and album, or its title
 * where the playlist does not say the album, among the albums credited to that artist. The page for
 * asking for the album opens straight away where one is the album the song names; otherwise each is
 * shown with where it stands, choosing one opening that page. The song is offered first; one that
 * cannot be found on its own is said so, and its album offered instead. On an album's own page only
 * the song is offered, as the album can be asked for there already.
 *
 * @param song - The song, or nothing while the dialog is shut.
 * @param albumMusicBrainzId - The album it is on, where its page is what it was chosen from.
 * @param onClose - Told it was dismissed, the song requested, or an album chosen.
 */
const MissingSongDialog = ({ song, albumMusicBrainzId, onClose }: MissingSongDialogProps) => {
  const { go } = usePlace();
  const reread = useRereadAfterSongRequest();
  const maySongs = useMayRequestSongs();
  const isOnItsAlbum = albumMusicBrainzId !== undefined;
  const [choice, setChoice] = useState<"song" | "album">("song");
  const [isAsking, setIsAsking] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isNotAlone, setIsNotAlone] = useState(false);
  const isSong = maySongs && (choice === "song" || isOnItsAlbum);
  const found = useQuery(
    requestsQueries.askableSearch(
      song === null ? "" : `${song.artist} ${song.album ?? song.title}`,
      "album",
      song !== null && !isSong,
    ),
  );
  const albums =
    found.data === undefined || song === null
      ? undefined
      : albumsByTheArtist(found.data, song.artist);
  const named =
    albums === undefined || song === null || song.album === null || isSong || isNotAlone
      ? null
      : albumNamed(albums, song.album);
  const namedAsking = named === null ? null : askingOf(named);
  const opened = useRef<string | null>(null);
  const heading = isSong ? t("common.requestThisSong") : t("common.requestItsAlbum");

  const close = useCallback(() => {
    setChoice("song");
    setRefusal(null);
    setIsNotAlone(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (namedAsking === null) {
      opened.current = null;
    } else if (opened.current !== namedAsking) {
      opened.current = namedAsking;
      close();
      go({ asking: namedAsking });
    }
  }, [namedAsking, close, go]);

  const send = (asked: NonNullable<MissingSongDialogProps["song"]>) => {
    setIsAsking(true);
    setRefusal(null);

    void askForSong(asked, albumMusicBrainzId).then((outcome) => {
      setIsAsking(false);

      if (outcome.kind === "asked") {
        reread();
        worked(t("common.titleIsRequested", { title: asked.title }));
        close();
      } else if (outcome.kind === "notAlone" && !isOnItsAlbum) {
        setIsNotAlone(true);
        setChoice("album");
      } else {
        setRefusal(
          outcome.kind === "refused"
            ? outcome.message
            : t("error.server.thatSongCannotBeFoundOnItsOwn"),
        );
      }
    });
  };

  return (
    <Dialog
      label={heading}
      open={song !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      focusFirst
    >
      {song === null ? null : (
        <>
          <DialogHeader>
            <DialogTitle>{heading}</DialogTitle>
            <DialogSubtitle>
              {t(
                isSong ? "common.titleByArtistIsMissing" : "common.titleByArtistIsNotInYourLibrary",
                { title: song.title, artist: song.artist },
              )}
            </DialogSubtitle>
          </DialogHeader>

          <DialogContent>
            <div className="flex flex-col gap-4">
              {maySongs && !isOnItsAlbum ? (
                <ToggleGroup
                  label={t("common.songsOrWholeAlbums")}
                  size="sm"
                  value={choice}
                  onValueChange={(id) => {
                    setChoice(id === "album" ? "album" : "song");
                  }}
                >
                  <Toggle value="song">{t("common.thisSong")}</Toggle>
                  <Toggle value="album">{t("common.wholeAlbum")}</Toggle>
                </ToggleGroup>
              ) : null}

              {isSong ? (
                <>
                  <p className="text-sm text-muted">
                    {song.album === null
                      ? t("common.requestsTitleOnItsOwn", { title: song.title })
                      : t("common.requestsTitleOnItsOwnFiledWithAlbum", {
                          title: song.title,
                          album: song.album,
                        })}
                  </p>
                  {refusal === null ? null : (
                    <p role="alert" className="text-sm font-medium text-text">
                      {refusal}
                    </p>
                  )}
                </>
              ) : (
                <>
                  {isNotAlone ? (
                    <Alert title={t("error.server.thatSongCannotBeFoundOnItsOwn")} />
                  ) : null}
                  {found.isError ? (
                    <p role="alert" className="text-sm text-muted">
                      {whySearchFailed(found.error)}
                    </p>
                  ) : albums === undefined || named !== null ? (
                    <Spinner
                      size="sm"
                      label={t("screens.missingSongDialog.lookingForItsAlbum")}
                      center="area"
                    />
                  ) : albums.length === 0 ? (
                    <p className="text-sm text-muted">{t("common.noAlbumWasFoundForIt")}</p>
                  ) : (
                    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {albums.map((album) => (
                        <li key={album.id}>
                          <AskableMusicTile
                            title={album}
                            onAsk={(asking) => {
                              close();
                              go({ asking });
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </DialogContent>

          <DialogFooter
            dismiss={{ label: t("common.cancel"), onChoose: close }}
            {...(isSong
              ? {
                  confirm: {
                    label: t("common.requestThisSong"),
                    loading: isAsking,
                    onChoose: () => {
                      send(song);
                    },
                  },
                }
              : {})}
          />
        </>
      )}
    </Dialog>
  );
};

MissingSongDialog.displayName = "MissingSongDialog";

export { MissingSongDialog };
