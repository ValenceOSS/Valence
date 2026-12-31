import { useRef, useState } from "react";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { albumKeysOf } from "@ValenceClient/requests/albumKeysOf";
import { askForEveryAlbum } from "@ValenceClient/requests/askForEveryAlbum";
import { askForEverySong } from "@ValenceClient/requests/askForEverySong";
import { toggledIn } from "@ValenceClient/requests/toggledIn";
import { useMayRequestSongs } from "@ValenceClient/requests/useMayRequestSongs";
import { useRereadAfterSongRequest } from "@ValenceClient/requests/useRereadAfterSongRequest";
import { describeStanding } from "@ValenceClient/requests/describeStanding";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MissingSongList } from "@ValenceScreens/components/RequestAlbumsDialog/components/MissingSongList/MissingSongList";
import type { RequestAlbumsDialogProps } from "@ValenceScreens/components/RequestAlbumsDialog/RequestAlbumsDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Requests a set of albums all at once: each with its cover, its artist and how many of the songs
 * wanted are on it, and a switch, on wherever it can be asked for, beside what stands in the way of
 * any that cannot — in the library already, requested already, or not found. Nothing can be
 * requested until every album has been looked for. Switch off any not wanted; requesting asks for
 * every album switched on, at the server's quality for music, by the same rules as asking for one.
 * Where the songs wanted are given and the server can fetch a song on its own, it offers them first,
 * each to be asked for by itself; any that cannot be found on its own is said so, and the albums are
 * offered instead, switched on only where one of those songs is on it. Nothing can be switched or
 * requested while songs are being asked for, and closing it puts every choice back as it was.
 *
 * @param title - What the dialog is called.
 * @param detail - The line beneath, saying where the albums come from.
 * @param albums - The albums, or nothing while they are first being read.
 * @param songs - The songs wanted, to ask for one by one where the server can.
 * @param isMatching - Whether any is still being looked for.
 * @param failure - Why they could not be read, and how to try again, or nothing.
 * @param isOpen - Whether it is showing.
 * @param onClose - Told it was dismissed, or the albums requested.
 */
const RequestAlbumsDialog = ({
  title,
  detail,
  albums,
  songs = [],
  isMatching,
  failure,
  isOpen,
  onClose,
}: RequestAlbumsDialogProps) => {
  const reread = useRereadAfterSongRequest();
  const maySongs = useMayRequestSongs() && songs.length > 0;
  const [choice, setChoice] = useState<"songs" | "albums">("songs");
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const [wanted, setWanted] = useState<ReadonlySet<string> | null>(null);
  const [songsLeftOut, setSongsLeftOut] = useState<ReadonlySet<string>>(new Set());
  const [isAsking, setIsAsking] = useState(false);
  const [songsDone, setSongsDone] = useState<number | null>(null);
  const [notAlone, setNotAlone] = useState(0);
  const opening = useRef(0);
  const isBusy = isAsking || songsDone !== null;
  const isSongs = maySongs && choice === "songs";
  const songsTicked = songs.filter((one) => !songsLeftOut.has(one.key));
  const shown = albums ?? [];
  const isTicked = (key: string) => (wanted === null || wanted.has(key)) !== flipped.has(key);
  const ticked = [
    ...new Set(
      shown.flatMap((album) =>
        album.found !== null && album.found.standing.status === "askable" && isTicked(album.key)
          ? [album.found.id]
          : [],
      ),
    ),
  ];
  const looking = shown.filter((album) => !album.isMatched).length;

  const close = () => {
    opening.current += 1;
    setChoice("songs");
    setFlipped(new Set());
    setWanted(null);
    setSongsLeftOut(new Set());
    setNotAlone(0);
    onClose();
  };

  const send = () => {
    const asking = opening.current;

    setIsAsking(true);

    void askForEveryAlbum(ticked, null).then(({ asked, refused }) => {
      setIsAsking(false);
      reread();

      if (asked > 0) {
        worked(t("common.count.albumsRequested", { count: asked }));
      }

      if (refused > 0) {
        failed(t("common.count.albumsCouldNotBeRequested", { count: refused }));
      }

      if (asking === opening.current) {
        close();
      }
    });
  };

  const sendSongs = () => {
    const asking = opening.current;

    setSongsDone(0);

    void askForEverySong(
      songsTicked.map((one) => one.song),
      setSongsDone,
    ).then((outcome) => {
      setSongsDone(null);
      reread();

      if (outcome.asked > 0) {
        worked(t("common.count.songsRequested", { count: outcome.asked }));
      }

      if (outcome.refused > 0) {
        failed(t("common.count.songsCouldNotBeRequested", { count: outcome.refused }));
      }

      if (asking !== opening.current) {
        return;
      }

      if (outcome.notAlone.length === 0) {
        close();

        return;
      }

      setNotAlone(outcome.notAlone.length);
      setWanted(albumKeysOf(songsTicked, outcome.notAlone));
      setFlipped(new Set());
      setChoice("albums");
    });
  };

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      focusFirst
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {isSongs ? t("common.requestsEachMissingSongOnItsOwn") : detail}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-4">
          {maySongs ? (
            <ToggleGroup
              label={t("common.songsOrWholeAlbums")}
              size="sm"
              value={choice}
              disabled={isBusy}
              onValueChange={(id) => {
                setChoice(id === "albums" ? "albums" : "songs");
              }}
            >
              <Toggle value="songs">{t("common.songs2")}</Toggle>
              <Toggle value="albums">{t("client.music.levellingChoices.wholeAlbums")}</Toggle>
            </ToggleGroup>
          ) : null}

          {!isSongs && notAlone > 0 ? (
            <Alert title={t("common.count.songsNotFoundOnTheirOwn", { count: notAlone })} />
          ) : null}

          {isSongs ? (
            <MissingSongList
              songs={songs}
              leftOut={songsLeftOut}
              isAsking={songsDone !== null}
              onToggle={(key) => {
                setSongsLeftOut((before) => toggledIn(before, key));
              }}
            />
          ) : failure !== null ? (
            <ErrorState
              title={failure.said}
              tryingAgain={failure.isTryingAgain}
              onTryAgain={failure.onTryAgain}
            />
          ) : albums === undefined ? (
            <Spinner
              size="sm"
              label={t("screens.missingSongDialog.lookingForItsAlbum")}
              center="area"
            />
          ) : (
            <ul className="flex flex-col gap-1">
              {shown.map((album) => {
                const { found } = album;
                const named = found?.title ?? album.title;
                const standing = found === null ? null : describeStanding(found.standing);

                return (
                  <li key={album.key} className="flex items-center gap-3 rounded-md px-2 py-1.5">
                    <MusicArtwork
                      src={album.coverUrl ?? found?.posterUrl ?? null}
                      label={named}
                      className="size-11 shrink-0"
                    />

                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[0.9375rem] font-medium text-text">
                        {named}
                      </span>
                      <span className="truncate text-[0.8125rem] text-muted">
                        {[
                          found?.subtitle ?? album.artist,
                          t("common.count.songs", { count: album.songCount }),
                        ].join(" · ")}
                      </span>
                    </span>

                    {!album.isMatched ? (
                      <Spinner
                        size="sm"
                        label={t("screens.missingSongDialog.lookingForItsAlbum")}
                      />
                    ) : found === null ? (
                      <span className="shrink-0 text-[0.8125rem] text-muted">
                        {t("common.notFound")}
                      </span>
                    ) : standing !== null ? (
                      <span className="shrink-0 text-[0.8125rem] text-muted">{standing.label}</span>
                    ) : (
                      <Switch
                        label={t("common.requestTitle", { title: named })}
                        hideLabel
                        checked={isTicked(album.key)}
                        disabled={isBusy}
                        onCheckedChange={() => {
                          setFlipped((before) => toggledIn(before, album.key));
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>

      {isSongs ? (
        <DialogFooter
          note={
            songsDone === null
              ? undefined
              : t("common.requestingSongCurrentOfTotal", {
                  current: Math.min(songsDone + 1, songsTicked.length),
                  total: songsTicked.length,
                })
          }
          dismiss={{ label: t("common.cancel"), onChoose: close }}
          confirm={{
            label: t("common.count.requestSongs", { count: songsTicked.length }),
            disabled: songsTicked.length === 0,
            loading: songsDone !== null,
            onChoose: sendSongs,
          }}
        />
      ) : (
        <DialogFooter
          note={
            looking === 0 ? undefined : t("common.count.stillLookingForAlbums", { count: looking })
          }
          dismiss={{ label: t("common.cancel"), onChoose: close }}
          confirm={{
            label: t("common.count.requestAlbums", { count: ticked.length }),
            disabled: isMatching || ticked.length === 0 || songsDone !== null,
            loading: isAsking,
            onChoose: send,
          }}
        />
      )}
    </Dialog>
  );
};

RequestAlbumsDialog.displayName = "RequestAlbumsDialog";

export { RequestAlbumsDialog };
