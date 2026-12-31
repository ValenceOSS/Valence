import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import type { FindInLibraryDialogProps } from "@ValenceScreens/components/MusicPage/components/PlaylistView/components/FindInLibraryDialog/FindInLibraryDialog.types";
import { t } from "@ValenceI18n/t";

const SHORTEST_SEARCH = 2;

/**
 * Looks in the library for a song a playlist names that was not found there, starting from its
 * artist and title, so the right track can be picked and the entry linked to it by hand.
 *
 * @param song - The song looked for, or nothing while closed.
 * @param onClose - Closes it without linking anything.
 * @param onPick - Links the entry to the track picked.
 */
const FindInLibraryDialog = ({ song, onClose, onPick }: FindInLibraryDialogProps) => {
  const [query, setQuery] = useState("");
  const asked = query.trim();
  const found = useQuery({
    ...musicQueries.search(asked),
    enabled: song !== null && asked.length >= SHORTEST_SEARCH,
  });

  useEffect(() => {
    if (song !== null) {
      setQuery(`${song.artist} ${song.title}`);
    }
  }, [song]);

  const tracks = found.data?.tracks ?? [];

  return (
    <Dialog
      label={t("common.findInLibrary")}
      open={song !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      focusFirst
    >
      <DialogHeader>
        <DialogTitle>{t("common.findInLibrary")}</DialogTitle>
        {song === null ? null : (
          <DialogSubtitle>
            {t("screens.playlistView.findTitleByArtist", {
              title: song.title,
              artist: song.artist,
            })}
          </DialogSubtitle>
        )}
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-4">
          <Field label={t("screens.searchArea.searchTheLibrary")} hideLabel>
            <Input type="search" icon={SearchIcon} value={query} onValueChange={setQuery} />
          </Field>

          {found.isFetching && tracks.length === 0 ? (
            <Spinner label={t("screens.playlistView.lookingInTheLibrary")} />
          ) : tracks.length === 0 ? (
            <p className="text-sm text-muted">
              {t("screens.playlistView.noTrackInTheLibraryMatches")}
            </p>
          ) : (
            <ul className="flex flex-col">
              {tracks.map((track) => (
                <li key={track.id}>
                  <Button
                    variant="ghost"
                    morph={false}
                    tooltip={false}
                    aria-label={t("screens.playlistView.linkToTitle", { title: track.title })}
                    className="h-auto w-full flex-col items-start gap-0.5 px-3 py-2 text-start [&>.v-btn-text]:flex [&>.v-btn-text]:flex-col [&>.v-btn-text]:items-start"
                    onClick={() => {
                      onPick(track);
                    }}
                  >
                    <span className="text-sm font-medium text-text">{track.title}</span>
                    <span className="text-xs text-muted">
                      {[track.artists.map((one) => one.name).join(", "), track.album.title]
                        .filter((part) => part !== "")
                        .join(" · ")}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

FindInLibraryDialog.displayName = "FindInLibraryDialog";

export { FindInLibraryDialog };
