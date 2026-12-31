import { describeStanding } from "@ValenceClient/requests/describeStanding";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { askingOf } from "@ValenceScreens/requests/askingOf";
import type { AskableMusicTileProps } from "@ValenceScreens/components/RequestsPage/components/AskableMusicTile/AskableMusicTile.types";
import { t } from "@ValenceI18n/t";

/**
 * One album or artist that can be asked for, drawn as a tile: who it is by, where it stands with
 * this server, and pressing it opens the page for asking.
 *
 * @param title - The album or artist.
 * @param onAsk - Told what was chosen, in the form the address knows it by.
 * @param badge - A word over its picture, such as whether it is out yet.
 * @param detail - A line beneath in place of who it is by and where it stands.
 */
const AskableMusicTile = ({ title, onAsk, badge, detail }: AskableMusicTileProps) => (
  <MusicTile
    title={title.title}
    {...(badge === undefined ? {} : { badge })}
    detail={
      detail ??
      [title.subtitle, describeStanding(title.standing)?.label ?? null]
        .filter((part) => part !== null)
        .join(" · ")
    }
    shape={title.kind === "artist" ? "round" : "square"}
    artwork={
      <MusicArtwork
        src={title.posterUrl}
        label={t("common.theCoverOfTitle", { title: title.title })}
        shape={title.kind === "artist" ? "round" : "square"}
        className="w-full"
      />
    }
    onOpen={() => {
      onAsk(askingOf(title));
    }}
  />
);

AskableMusicTile.displayName = "AskableMusicTile";

export { AskableMusicTile };
