import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download as DownloadFilledIcon,
  Link2 as Link2FilledIcon,
  Send as SendFilledIcon,
  SquareArrowUpRight as SquareArrowUpRightFilledIcon,
} from "@keyline-icons/react/fill";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { fetchRelease } from "@ValenceClient/requests/fetchIndexers";
import { sendRelease } from "@ValenceClient/requests/fetchDownloadQueue";
import { protocolOfClient } from "@ValenceContracts/functions/protocolOfClient";
import { categoryKindOf } from "@ValenceContracts/functions/categoryKindOf";
import { LIBRARY_KINDS } from "@ValenceContracts/schemas/Library";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import type { StringKey } from "@ValenceI18n/StringKey";
import { downloadFile } from "@ValenceScreens/admin/downloadFile";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { releaseColumns } from "@ValenceScreens/components/AdminArea/releaseColumns";
import { IndexerReportList } from "@ValenceScreens/components/AdminArea/components/IndexerReportList/IndexerReportList";
import { inReleaseOrder } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/inReleaseOrder";
import { describeWhereItGoes } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/describeWhereItGoes";
import { libraryKindOf } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/libraryKindOf";
import { profilesForMode } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/profilesForMode";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { IndexerSearchMode, Release, ReleaseSearch } from "@ValenceContracts/schemas/Indexer";
import type { ReleaseSearchPanelProps } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/ReleaseSearchPanel.types";
import { t } from "@ValenceI18n/t";

const SEND_AS = {
  movies: "screens.adminArea.releaseSearchPanel.sendToNameAsAFilm",
  shows: "screens.adminArea.releaseSearchPanel.sendToNameAsASeries",
  anime: "screens.adminArea.releaseSearchPanel.sendToNameAsAnime",
  music: "screens.adminArea.releaseSearchPanel.sendToNameAsMusic",
  books: "screens.adminArea.releaseSearchPanel.sendToNameAsABook",
  audiobooks: "screens.adminArea.releaseSearchPanel.sendToNameAsAnAudiobook",
} as const satisfies Readonly<Record<LibraryKind, StringKey>>;

const MODES: readonly { id: IndexerSearchMode; label: string }[] = [
  { id: "search", label: t("common.anything") },
  { id: "movie", label: t("common.films") },
  { id: "tv", label: t("common.series") },
  { id: "music", label: t("common.music") },
  { id: "book", label: t("common.books") },
];

/**
 * Reads a season or episode number typed into the form.
 *
 * @param text - What was typed.
 * @returns The number, or nothing where none was typed.
 */
const numbered = (text: string): number | undefined => {
  const value = Number.parseInt(text, 10);

  return Number.isInteger(value) && value >= 0 ? value : undefined;
};

/**
 * Searching every indexer by hand, the way Prowlarr's search page does: a few words and what kind
 * of thing they name, and every release the indexers found, most widely shared first, with where
 * each came from and a way to fetch it.
 *
 * A search can be judged against a quality profile, which puts the releases in the order they would
 * be chosen, marks the pick, and says of each what it scored and why, or why it was refused.
 *
 * A search is asked once and kept for as long as the page is open, so going back to one does not
 * ask every indexer again. Each indexer's own answer is shown above the results, so one that
 * failed or timed out says so rather than simply finding nothing.
 *
 * It can be opened on one indexer alone, to see what that indexer answers, already judged against
 * a profile, to see how the profile ranks releases, or with words already typed.
 *
 * @param indexerIds - The indexers searched, where not every one.
 * @param profileId - The profile to judge against from the start.
 * @param query - What to search for from the start.
 */
const ReleaseSearchPanel = ({
  indexerIds,
  profileId: startingProfileId = null,
  query: startingQuery = "",
}: ReleaseSearchPanelProps) => {
  const [query, setQuery] = useState(startingQuery);
  const [mode, setMode] = useState<IndexerSearchMode>("search");
  const [season, setSeason] = useState("");
  const [episode, setEpisode] = useState("");
  const [asked, setAsked] = useState<ReleaseSearch | null>(null);
  const [profileId, setProfileId] = useState<string | null>(startingProfileId);
  const [runtime, setRuntime] = useState("");
  const found = useQuery(requestsQueries.search(asked));
  const profiles = useQuery(requestsQueries.profiles());
  const offered = profilesForMode(profiles.data ?? [], mode);
  const profile = offered.find((one) => one.id === profileId) ?? null;
  const judged = useMemo(
    () => new Map((found.data?.judgements ?? []).map((one) => [one.releaseId, one])),
    [found.data],
  );
  const pickedId = found.data?.pickedId ?? null;
  const clients = useQuery(requestsQueries.downloadClients());
  const libraries = useQuery(libraryQueries.all());
  const now = found.dataUpdatedAt;
  const [said, setSaid] = useState<{ text: string; isProblem: boolean } | null>(null);

  const columns = useMemo<DataTableColumn<Release>[]>(
    () => [
      ...releaseColumns({ judged, pickedId, now }),
      {
        id: "act",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const { magnetUrl, downloadUrl, infoUrl, title, indexerId, protocol } = row.original;
          const isUsenet = protocol === "usenet";
          const target = (clients.data ?? []).find(
            (client) =>
              client.isEnabled &&
              protocolOfClient(client) === protocol &&
              (protocol !== "soulseek" || client.id === indexerId),
          );
          const address = downloadUrl ?? magnetUrl;
          const libraryKind = libraryKindOf(row.original, asked?.mode ?? "search");

          const send = (sending: LibraryKind) => {
            if (target === undefined || address === null) {
              return;
            }

            setSaid({
              text: t("screens.adminArea.releaseSearchPanel.sendingTitleToName", {
                title,
                name: target.name,
              }),
              isProblem: false,
            });

            void sendRelease({
              indexerId,
              url: address,
              title,
              protocol,
              libraryKind: sending,
              sizeBytes: row.original.sizeBytes,
              indexerName: row.original.indexerName,
              clientId: target.id,
            }).then(({ value, refusal }) => {
              setSaid(
                value === null
                  ? {
                      text:
                        refusal?.message ??
                        t("screens.adminArea.releaseSearchPanel.titleCouldNotBeSent", { title }),
                      isProblem: true,
                    }
                  : {
                      text: t("screens.adminArea.releaseSearchPanel.sentTitleToClientName", {
                        title,
                        clientName: value.clientName,
                      }),
                      isProblem: false,
                    },
              );
            });
          };

          const save = () => {
            setSaid({
              text: isUsenet
                ? t("screens.adminArea.releaseSearchPanel.fetchingTheNzb")
                : t("screens.adminArea.releaseSearchPanel.fetchingTheTorrent"),
              isProblem: false,
            });

            void fetchRelease(indexerId, downloadUrl ?? "").then(async ({ value, refusal }) => {
              if (value === null) {
                setSaid({
                  text:
                    refusal?.message ??
                    (isUsenet
                      ? t("screens.adminArea.releaseSearchPanel.theNzbCouldNotBeFetched")
                      : t("screens.adminArea.releaseSearchPanel.theTorrentCouldNotBeFetched")),
                  isProblem: true,
                });

                return;
              }

              if (value.kind === "magnet") {
                await navigator.clipboard.writeText(value.url);
                setSaid({
                  text: t("screens.adminArea.releaseSearchPanel.thatReleaseIsAMagnetLink"),
                  isProblem: false,
                });

                return;
              }

              downloadFile(value.name, value.file);
              setSaid({
                text: t("screens.adminArea.releaseSearchPanel.savedTitle", { title }),
                isProblem: false,
              });
            });
          };

          return (
            <span className="flex justify-end">
              <GroupedMenu
                label={t("common.actionsForTitle", { title })}
                groups={[
                  {
                    items: [
                      ...(target === undefined
                        ? [
                            {
                              id: "send",
                              label:
                                protocol === "usenet"
                                  ? t("screens.adminArea.releaseSearchPanel.sendToAUsenetClient")
                                  : t("screens.adminArea.releaseSearchPanel.sendToATorrentClient"),
                              detail:
                                protocol === "usenet"
                                  ? t(
                                      "screens.adminArea.releaseSearchPanel.noUsenetClientIsSwitchedOn",
                                    )
                                  : t(
                                      "screens.adminArea.releaseSearchPanel.noTorrentClientIsSwitchedOn",
                                    ),
                              icon: SendFilledIcon,
                              isDisabled: true,
                              onChoose: () => undefined,
                            },
                          ]
                        : (libraryKind === null ? LIBRARY_KINDS : [libraryKind]).map((sending) => ({
                            id: `send-${sending}`,
                            label:
                              libraryKind === null
                                ? t(SEND_AS[sending], { name: target.name })
                                : t("screens.adminArea.releaseSearchPanel.sendToName", {
                                    name: target.name,
                                  }),
                            detail: describeWhereItGoes(
                              sending,
                              libraries.data ?? [],
                              target.categories[categoryKindOf(sending)],
                            ),
                            icon: SendFilledIcon,
                            isDisabled: address === null,
                            onChoose: () => {
                              send(sending);
                            },
                          }))),
                      {
                        id: "magnet",
                        label: t("screens.adminArea.releaseSearchPanel.copyTheMagnetLink"),
                        icon: Link2FilledIcon,
                        isDisabled: magnetUrl === null,
                        onChoose: () => {
                          void navigator.clipboard.writeText(magnetUrl ?? "").then(() => {
                            setSaid({
                              text: t(
                                "screens.adminArea.releaseSearchPanel.theMagnetLinkHasBeenCopied",
                              ),
                              isProblem: false,
                            });
                          });
                        },
                      },
                      {
                        id: "download",
                        label: isUsenet
                          ? t("screens.adminArea.releaseSearchPanel.saveTheNzb")
                          : t("screens.adminArea.releaseSearchPanel.saveTheTorrent"),
                        detail: t(
                          "screens.adminArea.releaseSearchPanel.fetchedThroughValenceWithWhateverThe",
                        ),
                        icon: DownloadFilledIcon,
                        isDisabled: downloadUrl === null,
                        onChoose: save,
                      },
                      {
                        id: "page",
                        label: t("screens.adminArea.releaseSearchPanel.openItsPage"),
                        icon: SquareArrowUpRightFilledIcon,
                        isDisabled: infoUrl === null,
                        onChoose: () => {
                          window.open(infoUrl ?? "", "_blank", "noopener,noreferrer");
                        },
                      },
                    ],
                  },
                ]}
              />
            </span>
          );
        },
      },
    ],
    [now, clients.data, libraries.data, asked, judged, pickedId],
  );

  const search = () => {
    const words = query.trim();
    const isSeries = mode === "tv";
    const seasonNumber = isSeries ? numbered(season) : undefined;
    const episodeNumber = isSeries ? numbered(episode) : undefined;

    if (words === "") {
      return;
    }

    const runtimeMinutes = numbered(runtime);

    setAsked({
      query: words,
      mode,
      ...(seasonNumber === undefined ? {} : { season: seasonNumber }),
      ...(episodeNumber === undefined ? {} : { episode: episodeNumber }),
      ...(profile === null ? {} : { profileId: profile.id }),
      ...(indexerIds === undefined ? {} : { indexerIds: [...indexerIds] }),
      ...(profile?.kind !== "video" || runtimeMinutes === undefined || runtimeMinutes === 0
        ? {}
        : { runtimeMinutes }),
    });
  };

  const releases = useMemo(
    () =>
      (found.data?.judgements.length ?? 0) > 0
        ? (found.data?.releases ?? [])
        : inReleaseOrder(found.data?.releases ?? []),
    [found.data],
  );

  return (
    <Card title={t("common.search")} padding="none">
      <form
        className="flex flex-col gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <Field
            label={t("screens.adminArea.releaseSearchPanel.searchFor")}
            className="min-w-0 flex-1"
          >
            <Input
              type="search"
              value={query}
              onValueChange={setQuery}
              placeholder={t("screens.adminArea.releaseSearchPanel.dunePartTwo2160p")}
            />
          </Field>

          {mode !== "tv" ? null : (
            <>
              <Field label={t("common.season")} className="w-24">
                <Input type="number" min={0} value={season} onValueChange={setSeason} />
              </Field>

              <Field label={t("common.episode")} className="w-24">
                <Input type="number" min={0} value={episode} onValueChange={setEpisode} />
              </Field>
            </>
          )}

          <Button
            type="submit"
            variant="primary"
            disabled={query.trim() === "" || found.isFetching}
          >
            {t("common.search")}
          </Button>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <ToggleGroup
            label={t("screens.adminArea.addLibraryDialog.type")}
            size="sm"
            value={mode}
            onValueChange={(next) => {
              if (next !== "") {
                ((next) => {
                  const chosen = MODES.find((one) => one.id === next)?.id;

                  if (chosen === undefined) {
                    return;
                  }

                  setMode(chosen);

                  if (
                    !profilesForMode(profiles.data ?? [], chosen).some(
                      (one) => one.id === profileId,
                    )
                  ) {
                    setProfileId(null);
                  }
                })(next);
              }
            }}
          >
            {MODES.map((item) => (
              <Toggle key={item.id} value={item.id}>
                {item.label}
              </Toggle>
            ))}
          </ToggleGroup>

          <Select
            aria-label={t("screens.adminArea.releaseSearchPanel.judgeAgainst")}
            value={profileId ?? "none"}
            onValueChange={(next) => {
              if (next !== null) {
                setProfileId(next === "none" ? null : next);
              }
            }}
            className="w-64 max-w-full"
          >
            <SelectItem value="none">
              {t("screens.adminArea.releaseSearchPanel.noProfile")}
            </SelectItem>
            {offered.map((one) => (
              <SelectItem key={one.id} value={one.id}>
                {t("screens.adminArea.releaseSearchPanel.judgedAgainstName", { name: one.name })}
              </SelectItem>
            ))}
          </Select>

          {profile?.kind !== "video" ? null : (
            <Field
              label={t("screens.adminArea.releaseSearchPanel.runningTimeMinutes")}
              className="w-48"
            >
              <Input
                type="number"
                min={1}
                value={runtime}
                onValueChange={setRuntime}
                placeholder={t("screens.adminArea.releaseSearchPanel.forJudgingSize")}
              />
            </Field>
          )}
        </div>
      </form>

      {said === null ? null : (
        <p
          role="status"
          className={`px-4 pb-3 text-sm ${said.isProblem ? "text-error" : "text-muted"}`}
        >
          {said.text}
        </p>
      )}

      {asked === null ? (
        <p className="px-4 pb-6 text-sm text-muted">
          {t("screens.adminArea.releaseSearchPanel.searchEveryEnabledIndexerAtOnce")}
        </p>
      ) : found.isError ? (
        <ErrorState
          tryAgainLabel={t("common.tryAgain")}
          size="compact"
          title={t("common.theSearchCouldNotBeRead")}
          tryingAgain={found.isFetching}
          onTryAgain={() => {
            void found.refetch();
          }}
        />
      ) : found.isPending ? (
        <Spinner center="area" label={t("common.askingEveryIndexer")} size="sm" />
      ) : (
        <div className="flex flex-col gap-3">
          <IndexerReportList reports={found.data.indexers} />

          <DataTable
            label={t("common.releasesFound")}
            columns={columns}
            rows={releases}
            getRowId={(release) => release.id}
            empty={
              found.data.indexers.length === 0
                ? t("screens.adminArea.releaseSearchPanel.noIndexerIsSwitchedOnSo")
                : t("screens.adminArea.releaseSearchPanel.nothingWasFoundTryFewerWords")
            }
          />
        </div>
      )}
    </Card>
  );
};

ReleaseSearchPanel.displayName = "ReleaseSearchPanel";

export { ReleaseSearchPanel };
