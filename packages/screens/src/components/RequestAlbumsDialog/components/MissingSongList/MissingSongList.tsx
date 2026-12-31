import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import type { MissingSongListProps } from "@ValenceScreens/components/RequestAlbumsDialog/components/MissingSongList/MissingSongList.types";
import { t } from "@ValenceI18n/t";

/**
 * Lists songs not in the library to be asked for one by one: each with its cover, its artist and
 * album, and a switch, on unless it has been left out.
 *
 * @param songs - The songs.
 * @param leftOut - The keys of those switched off.
 * @param isAsking - Whether they are being asked for, which holds every switch still.
 * @param onToggle - Told the key of a song switched on or off.
 */
const MissingSongList = ({ songs, leftOut, isAsking, onToggle }: MissingSongListProps) => (
  <ul className="flex flex-col gap-1">
    {songs.map(({ key, song, coverUrl }) => (
      <li key={key} className="flex items-center gap-3 rounded-md px-2 py-1.5">
        <MusicArtwork src={coverUrl} label={song.title} className="size-11 shrink-0" />

        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[0.9375rem] font-medium text-text">{song.title}</span>
          <span className="truncate text-[0.8125rem] text-muted">
            {song.album === null ? song.artist : `${song.artist} · ${song.album}`}
          </span>
        </span>

        <Switch
          label={t("common.requestTitle", { title: song.title })}
          hideLabel
          checked={!leftOut.has(key)}
          disabled={isAsking}
          onCheckedChange={() => {
            onToggle(key);
          }}
        />
      </li>
    ))}
  </ul>
);

MissingSongList.displayName = "MissingSongList";

export { MissingSongList };
