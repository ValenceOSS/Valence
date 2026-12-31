import { AudiobookDiscoverRows } from "@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows";
import { RecentlyPlayedShelf } from "@ValenceScreens/components/RecentlyPlayedShelf/RecentlyPlayedShelf";
import { RadioRow } from "@ValenceScreens/components/RadioRow/RadioRow";
import { useQuery } from "@tanstack/react-query";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { AlbumShelf } from "@ValenceScreens/components/AlbumShelf/AlbumShelf";
import { ContinueListening } from "@ValenceScreens/components/ContinueListening/ContinueListening";
import { MixShelf } from "@ValenceScreens/components/MixShelf/MixShelf";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { ListeningRowProps } from "@ValenceScreens/components/LibraryBrowser/components/ListeningRow/ListeningRow.types";
import { t } from "@ValenceI18n/t";

const ROW_LENGTH = 18;

const MADE_FOR_THEM: ReadonlySet<string> = new Set(["daily", "onRepeat", "rediscover"]);

/**
 * One row of things to hear among the front page's rows of things to watch: the audiobooks
 * somebody is partway through, the next book in each series they started, the mixes made for them, the records they played lately, or the
 * newest records. A record or a mix opens in the music section; a book opens the book's dialog
 * over the front page.
 *
 * @param row - Which row.
 */
const ListeningRow = ({ row }: ListeningRowProps) => {
  const { go } = usePlace();
  const watching = useQuery({ ...profileQueries.watching(), enabled: row === "madeForYou" });
  const mixes = useQuery({ ...musicQueries.mixes(), enabled: row === "madeForYou" });
  const played = useQuery({ ...musicQueries.recentlyPlayed(), enabled: row === "played" });
  const recent = useQuery({ ...musicQueries.albums("recent"), enabled: row === "newMusic" });

  switch (row) {
    case "audiobooks":
      return (
        <ContinueListening
          onOpen={(book) => {
            go({ book: book.id });
          }}
        />
      );
    case "nextInSeries":
      return (
        <AudiobookDiscoverRows
          kinds={["nextInSeries"]}
          onOpen={(bookId) => {
            go({ book: bookId });
          }}
        />
      );
    case "madeForYou":
      return (
        <MixShelf
          heading={
            watching.data === undefined || watching.data === null
              ? t("common.madeForYou")
              : t("screens.musicPage.musicHome.madeForName", { name: watching.data.name })
          }
          mixes={(mixes.data ?? []).filter((mix) => MADE_FOR_THEM.has(mix.kind))}
        />
      );
    case "played":
      return (
        <RecentlyPlayedShelf
          heading={t("screens.musicPage.musicHome.recentlyPlayed")}
          items={(played.data ?? []).slice(0, ROW_LENGTH)}
        />
      );
    case "newMusic":
      return (
        <AlbumShelf
          heading={t("server.notifications.summariseNewMedia.somethingNewToListenTo")}
          albums={(recent.data ?? []).slice(0, ROW_LENGTH)}
        />
      );
    case "radio":
      return <RadioRow />;
  }
};

ListeningRow.displayName = "ListeningRow";

export { ListeningRow };
