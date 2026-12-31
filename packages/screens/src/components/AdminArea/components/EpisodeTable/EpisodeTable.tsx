import { useMemo } from "react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { TITLE_PART_LOOKS } from "@ValenceScreens/requests/TITLE_PART_LOOKS";
import { SearchButtons } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/SearchButtons/SearchButtons";
import { FolderLink } from "@ValenceScreens/components/FolderLink/FolderLink";
import { folderOf } from "@ValenceCore/functions/folderOf";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { TitleEpisode } from "@ValenceClient/requests/seasonsOfTitle";
import type { EpisodeTableProps } from "@ValenceScreens/components/AdminArea/components/EpisodeTable/EpisodeTable.types";
import { t } from "@ValenceI18n/t";

/**
 * A season's episodes on a title page, a row each: its number — for anime counted from the first,
 * with the catalogue's season and episode beneath — and title, when it aired, where it
 * stands — with why, on hover, where something went wrong — and the file it is, its whole path on
 * hover.
 *
 * @param label - What the table is of, for somebody who cannot see it.
 * @param season - The season they are in.
 * @param episodes - The episodes.
 * @param onOpenFolder - Called with a folder to open in Files, from an episode's file.
 * @param onSearch - Called to search automatically for one episode.
 * @param onInteractiveSearch - Called to search by hand for one episode.
 * @param onOpenEpisode - Called with an episode whose row was pressed, where episodes open.
 */
const EpisodeTable = ({
  label,
  season,
  episodes,
  onOpenFolder,
  onSearch,
  onInteractiveSearch,
  onOpenEpisode,
}: EpisodeTableProps) => {
  const columns = useMemo<DataTableColumn<TitleEpisode>[]>(
    () => [
      {
        id: "number",
        header: "#",
        accessorFn: (episode) => episode.episode,
        cell: ({ row }) => {
          const { aired } = row.original;

          return (
            <span className="flex flex-col tabular-nums text-muted">
              <span>{row.original.episode}</span>
              {aired === undefined ? null : (
                <span className="text-xs">
                  {t("common.searchWhatEpisode", {
                    season: aired.season.toString().padStart(2, "0"),
                    episode: aired.episode.toString().padStart(2, "0"),
                  })}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "title",
        header: t("common.episode"),
        accessorFn: (episode) => episode.title,
        cell: ({ row }) => (
          <span className="block max-w-64 truncate text-sm font-medium text-text">
            {row.original.title}
          </span>
        ),
      },
      {
        id: "aired",
        header: t("client.library.describeTitleDetails.aired"),
        accessorFn: (episode) => episode.airDate ?? "",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-sm text-muted">
            {row.original.airDate === null
              ? "—"
              : new Date(`${row.original.airDate}T12:00:00Z`).toLocaleDateString(undefined, {
                  dateStyle: "medium",
                })}
          </span>
        ),
      },
      {
        id: "status",
        header: t("common.status"),
        enableSorting: false,
        cell: ({ row }) => {
          const look = TITLE_PART_LOOKS[row.original.part];

          return (
            <Tooltip label={row.original.problem ?? ""} disabled={row.original.problem === null}>
              <span
                tabIndex={row.original.problem === null ? undefined : 0}
                className="rounded-full outline-none focus-visible:focus-ring"
              >
                <Badge size="sm" tone={look.tone}>
                  {look.label}
                </Badge>
              </span>
            </Tooltip>
          );
        },
      },
      {
        id: "file",
        header: t("screens.adminArea.titlePage.episodeTable.fileName"),
        enableSorting: false,
        cell: ({ row }) => {
          const { path } = row.original;

          return path === null ? (
            <span className="text-xs text-muted">—</span>
          ) : onOpenFolder !== undefined ? (
            <span className="block max-w-52 text-xs">
              <FolderLink
                shown={path.split("/").at(-1) ?? path}
                folder={folderOf(path)}
                onOpen={onOpenFolder}
              />
            </span>
          ) : (
            <Tooltip label={path}>
              <span
                tabIndex={0}
                className="block max-w-52 truncate text-xs text-muted outline-none"
              >
                {path.split("/").at(-1) ?? path}
              </span>
            </Tooltip>
          );
        },
      },
      ...(onSearch === undefined && onInteractiveSearch === undefined
        ? []
        : [
            {
              id: "search",
              header: "",
              enableSorting: false,
              cell: ({ row }: { row: { original: TitleEpisode } }) => (
                <SearchButtons
                  scope={{ season, episode: row.original.episode }}
                  onSearch={onSearch}
                  onInteractiveSearch={onInteractiveSearch}
                />
              ),
            },
          ]),
    ],
    [season, onOpenFolder, onSearch, onInteractiveSearch],
  );

  return (
    <DataTable
      label={label}
      columns={columns}
      rows={[...episodes]}
      getRowId={(episode) => episode.episode.toString()}
      height="compact"
      {...(onOpenEpisode === undefined ? {} : { onChooseRow: onOpenEpisode })}
    />
  );
};

EpisodeTable.displayName = "EpisodeTable";

export { EpisodeTable };
