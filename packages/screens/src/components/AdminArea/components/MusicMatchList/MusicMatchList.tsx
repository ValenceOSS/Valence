import { Button } from "@ValenceLabs/core/components/Button/Button";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { describeMusicMatch } from "@ValenceScreens/components/AdminArea/components/MusicMatchList/describeMusicMatch";
import type { MusicMatchListProps } from "@ValenceScreens/components/AdminArea/components/MusicMatchList/MusicMatchList.types";
import { t } from "@ValenceI18n/t";

/**
 * What MusicBrainz found for a name, each artist or album with its cover where it has one — a note
 * where it has none, or while a slow one loads — and what tells it apart from the others of the
 * name, to choose one from.
 *
 * @param matches - What was found.
 * @param onChoose - Told which was chosen.
 */
const MusicMatchList = ({ matches, onChoose }: MusicMatchListProps) => (
  <ul
    aria-label={t("screens.adminArea.musicMatchList.foundInMusicBrainz")}
    className="flex flex-col gap-2"
  >
    {matches.map((match) => {
      const detail = describeMusicMatch(match);

      return (
        <li key={match.musicBrainzId}>
          <Button
            variant="ghost"
            morph={false}
            tooltip={false}
            className="h-auto w-full p-2 text-start [&>.v-btn-text]:flex [&>.v-btn-text]:w-full [&>.v-btn-text]:items-center [&>.v-btn-text]:gap-4"
            onClick={() => {
              onChoose(match);
            }}
          >
            <MusicArtwork
              src={match.coverUrl}
              label={t("common.theCoverOfTitle", { title: match.title })}
              shape={match.kind === "artist" ? "round" : "square"}
              className="w-14"
            />

            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-sm font-medium text-text">{match.title}</span>
              {detail === null ? null : (
                <span className="line-clamp-2 text-xs text-muted">{detail}</span>
              )}
            </span>
          </Button>
        </li>
      );
    })}
  </ul>
);

MusicMatchList.displayName = "MusicMatchList";

export { MusicMatchList };
