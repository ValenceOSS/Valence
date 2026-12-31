import { groupedMenuColumn } from "@ValenceScreens/components/GroupedMenu/groupedMenuColumn";
import { musicProfileOf } from "@ValenceContracts/functions/musicProfileOf";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown as ArrowDownFilledIcon,
  ArrowUp as ArrowUpFilledIcon,
  Bin as BinFilledIcon,
  Pen as PenFilledIcon,
  Plus as PlusFilledIcon,
  SearchList as SearchListFilledIcon,
} from "@keyline-icons/react/fill";
import { ReleaseSearchDialog } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchDialog/ReleaseSearchDialog";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { TabPanel } from "@ValenceLabs/core/components/TabPanel/TabPanel";
import { PanelCardChoice } from "@ValenceScreens/components/PanelCardChoice/PanelCardChoice";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { isEveryLibraryHandedOff } from "@ValenceClient/requests/isEveryLibraryHandedOff";
import { removeProfile, reorderProfiles } from "@ValenceClient/requests/fetchProfiles";
import { TableSection } from "@ValenceScreens/components/AdminArea/components/TableSection/TableSection";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { ProfileEditor } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/ProfileEditor";
import { describeAskers } from "@ValenceScreens/components/AdminArea/components/ProfilesPanel/describeAskers";
import { describeProfile } from "@ValenceScreens/components/AdminArea/components/ProfilesPanel/describeProfile";
import { moveProfile } from "@ValenceScreens/components/AdminArea/components/ProfilesPanel/moveProfile";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { ProfileKind, QualityProfile } from "@ValenceContracts/schemas/QualityProfile";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";
import { t } from "@ValenceI18n/t";

const KINDS: readonly { id: ProfileKind | "all"; label: string; empty: string }[] = [
  {
    id: "all",
    label: t("common.all"),
    empty: t("screens.adminArea.profilesPanel.noProfilesYet"),
  },
  {
    id: "video",
    label: t("common.filmsAndSeries"),
    empty: t("screens.adminArea.profilesPanel.noProfilesForFilmsOrSeries"),
  },
  {
    id: "music",
    label: t("common.music"),
    empty: t("screens.adminArea.profilesPanel.noProfilesForMusicYet"),
  },
];

/**
 * Whether a tab name is one of the kinds a profile can be, or every kind at once.
 *
 * @param value - What the tabs said.
 * @returns Whether it names what to show.
 */
const isProfileKind = (value: string): value is ProfileKind | "all" =>
  KINDS.some((kind) => kind.id === value);

/**
 * The Profiles page: every quality profile, highest first, what each takes and how far it upgrades,
 * the libraries it is for, and moving, changing or removing it — a profile opening as a page of its
 * own. Music has the one profile every music request uses, shown alone, to change but not move,
 * remove or keep to some people or libraries. Search can be run against any of them. Profiles of a kind no library takes requests for say
 * they aren't used.
 */
const ProfilesPanel = () => {
  const requestable = useRequestableKinds();
  const isKnown = useQuery(requestsQueries.availability()).data !== undefined;
  const isUnused = (kind: ProfileKind) =>
    isKnown &&
    (kind === "video"
      ? !requestable.has("film") && !requestable.has("series")
      : !requestable.has("artist") && !requestable.has("album"));

  const cache = useQueryClient();
  const profiles = useQuery(requestsQueries.profiles());
  const libraries = useQuery(libraryQueries.all());
  const [editing, setEditing] = useState<QualityProfile | null>(null);
  const [trying, setTrying] = useState<QualityProfile | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  useAdminCommand("addProfile", () => {
    setIsAdding(true);
  });
  const [shown, setShown] = useState<ProfileKind | "all">("all");
  const [removing, setRemoving] = useState<QualityProfile | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const putInOrder = async (moved: readonly string[]) => {
    const every = profiles.data ?? [];
    const slots = every.map((profile) => moved.includes(profile.id));
    let next = 0;
    const ids = every.map((profile, at) => {
      if (slots[at] !== true) {
        return profile.id;
      }

      next += 1;

      return moved[next - 1] ?? profile.id;
    });
    const byId = new Map(every.map((profile) => [profile.id, profile]));

    cache.setQueryData(
      requestsQueries.profiles().queryKey,
      ids.flatMap((id) => {
        const profile = byId.get(id);

        return profile === undefined ? [] : [profile];
      }),
    );

    const { refusal } = await reorderProfiles(ids);

    tellOutcome(t("screens.adminArea.profilesPanel.profilesPutInOrder"), failureOfRefusal(refusal));
    void cache.invalidateQueries({ queryKey: requestsQueries.profiles().queryKey });
  };

  const reread = useCallback(
    () => cache.invalidateQueries({ queryKey: requestsQueries.profiles().queryKey }),
    [cache],
  );

  const move = useCallback(
    (profile: QualityProfile, by: -1 | 1) => {
      const ids = moveProfile(profiles.data ?? [], profile.id, by);

      if (ids === null) {
        return;
      }

      void reorderProfiles(ids)
        .then(({ refusal }) => {
          setProblem(refusal?.message ?? null);
        })
        .then(reread);
    },
    [profiles.data, reread],
  );

  const named = useMemo(
    () => new Map((libraries.data ?? []).map((library) => [library.id, library.name])),
    [libraries.data],
  );

  const columns = useMemo<DataTableColumn<QualityProfile>[]>(
    () => [
      {
        id: "name",
        meta: { fills: true },
        header: t("common.profile"),
        accessorFn: (profile) => profile.name,
        cell: ({ row }) => (
          <span className="flex min-w-0 max-w-xl flex-col gap-0.5">
            <span className="truncate font-medium text-text">{row.original.name}</span>

            <span
              title={describeProfile(row.original).takes}
              className="truncate text-xs text-muted"
            >
              {describeProfile(row.original).takes}
            </span>

            {row.original.kind === "video" && row.original.isFallback && !row.original.isDefault ? (
              <span className="truncate text-xs font-medium text-muted">
                {t("screens.adminArea.profilesPanel.usedWhenNoQualityIsChosen")}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        id: "upgrades",
        meta: { hidesOnPhones: true, width: "w-36 min-w-36" },
        header: t("common.upgrades"),
        accessorFn: (profile) => describeProfile(profile).upgrades,
        cell: ({ row }) => (
          <span className="text-xs text-muted">{describeProfile(row.original).upgrades}</span>
        ),
      },
      {
        id: "askers",
        meta: { hidesOnPhones: true, width: "w-48 min-w-48" },
        header: t("common.whoCanUseIt"),
        accessorFn: (profile) => describeAskers(profile),
        cell: ({ row }) => (
          <span className="text-xs text-muted">{describeAskers(row.original)}</span>
        ),
      },
      {
        id: "libraries",
        meta: { hidesOnPhones: true, width: "w-48 min-w-48" },
        header: t("common.usedFor"),
        accessorFn: (profile) => profile.libraryIds.length,
        cell: ({ row }) => (
          <span className="text-xs text-muted">
            {row.original.libraryIds.length === 0
              ? t("common.everyLibrary2")
              : row.original.libraryIds
                  .map((id) => named.get(id) ?? t("common.aLibraryThatHasGone"))
                  .join(", ")}
          </span>
        ),
      },
      groupedMenuColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: "change",
                label: t("common.change"),
                icon: PenFilledIcon,
                onChoose: () => {
                  setEditing(item);
                },
              },
              ...(item.kind === "music" || moveProfile(profiles.data ?? [], item.id, -1) === null
                ? []
                : [
                    {
                      id: "up",
                      label: t("common.moveUp"),
                      icon: ArrowUpFilledIcon,
                      onChoose: () => {
                        move(item, -1);
                      },
                    },
                  ]),
              ...(item.kind === "music" || moveProfile(profiles.data ?? [], item.id, 1) === null
                ? []
                : [
                    {
                      id: "down",
                      label: t("common.moveDown"),
                      icon: ArrowDownFilledIcon,
                      onChoose: () => {
                        move(item, 1);
                      },
                    },
                  ]),
              {
                id: "try",
                label: t("screens.adminArea.profilesPanel.tryIt"),
                detail: t("screens.adminArea.profilesPanel.searchesTheIndexersAndShows"),
                icon: SearchListFilledIcon,
                onChoose: () => {
                  setTrying(item);
                },
              },
            ],
          },
          ...(item.kind === "music"
            ? []
            : [
                {
                  items: [
                    {
                      id: "remove",
                      label: t("common.forget"),
                      icon: BinFilledIcon,
                      isDestructive: true,
                      onChoose: () => {
                        setRemoving(item);
                      },
                    },
                  ],
                },
              ]),
        ],
      ),
    ],
    [named, profiles.data, move],
  );
  const musicColumns = columns.filter(
    (column) => column.id !== "askers" && column.id !== "libraries",
  );
  const music = musicProfileOf(profiles.data ?? []);
  const rowsOf = (kind: ProfileKind | "all") =>
    (profiles.data ?? []).filter(
      (profile) =>
        (kind === "all" || profile.kind === kind) &&
        (profile.kind === "video" || profile.id === music?.id),
    );

  return (
    <Tabs
      value={shown}
      onValueChange={(next) => {
        if (isProfileKind(next)) {
          setShown(next);
        }
      }}
    >
      <Card
        title={t("screens.importWizard.arrImportStep.qualityProfiles")}
        padding="none"
        actions={
          <>
            <PanelCardChoice
              label={t("screens.adminArea.profilesPanel.whichProfilesToShow")}
              options={KINDS.map(({ id, label }) => ({ id, label }))}
              value={shown}
              onSelect={(next) => {
                if (isProfileKind(next)) {
                  setShown(next);
                }
              }}
            />
            <PanelCardAction
              icon={PlusFilledIcon}
              onClick={() => {
                setIsAdding(true);
              }}
            >
              {t("screens.adminArea.profilesPanel.addQualityProfile")}
            </PanelCardAction>
          </>
        }
      >
        <ReleaseSearchDialog
          title={
            trying === null
              ? null
              : t("screens.adminArea.profilesPanel.tryName", { name: trying.name })
          }
          detail={t("screens.adminArea.profilesPanel.searchesTheIndexersAndShows")}
          profileId={trying?.id ?? null}
          onClose={() => {
            setTrying(null);
          }}
        />

        <ProfileEditor
          isOpen={isAdding || editing !== null}
          profile={editing}
          onClose={() => {
            setIsAdding(false);
            setEditing(null);
          }}
          onSaved={() => {
            void reread();
          }}
        />

        <AlertDialog
          title={
            removing === null
              ? t("screens.adminArea.profilesPanel.removeThisProfile")
              : t("common.removeName", { name: removing.name })
          }
          detail={t("screens.adminArea.profilesPanel.searchesCanNoLongerBeJudged")}
          confirmLabel={t("common.forget")}
          destructive
          open={removing !== null}
          onOpenChange={(open) => {
            if (!open) {
              setRemoving(null);
            }
          }}
          onConfirm={() => {
            const gone = removing;

            setRemoving(null);

            if (gone !== null) {
              void removeProfile(gone.id)
                .then((refusal) => {
                  tellOutcome(
                    t("common.removedName", { name: gone.name }),
                    failureOfRefusal(refusal),
                  );
                  setProblem(refusal?.message ?? null);
                })
                .then(reread);
            }
          }}
        />

        {problem === null ? null : (
          <p role="alert" className="px-4 pt-3 text-sm text-error">
            {problem}
          </p>
        )}

        {profiles.isError ? (
          <ErrorState
            title={t("screens.adminArea.profilesPanel.theProfilesCouldNotBeRead")}
            tryingAgain={profiles.isFetching}
            tryAgainLabel={t("common.tryAgain")}
            size="compact"
            onTryAgain={() => {
              void profiles.refetch();
            }}
          />
        ) : profiles.isPending ? (
          <Spinner center="area" label={t("screens.profileGate.readingWhoIsHere")} size="sm" />
        ) : (
          KINDS.map((kind) => (
            <TabPanel key={kind.id} value={kind.id}>
              {isEveryLibraryHandedOff(
                libraries.data ?? [],
                kind.id === "video"
                  ? ["movies", "shows", "anime"]
                  : kind.id === "music"
                    ? ["music"]
                    : ["movies", "shows", "anime", "music"],
              ) ? (
                <p className="px-4 pt-3 text-sm text-muted">
                  {t("screens.adminArea.profilesPanel.everyLibraryHandsOff")}
                </p>
              ) : null}

              {kind.id !== "all" && isUnused(kind.id) ? (
                <p className="px-4 pt-3 text-sm text-muted">
                  {kind.id === "video"
                    ? t("screens.adminArea.profilesPanel.noVideoLibraryTakesRequests")
                    : t("screens.adminArea.profilesPanel.noMusicLibraryTakesRequests")}
                </p>
              ) : null}

              {kind.id === "all" && profiles.data.length > 0 ? (
                <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-2">
                  {KINDS.filter(
                    (group) =>
                      group.id !== "all" &&
                      profiles.data.some((profile) => profile.kind === group.id),
                  ).map((group) => (
                    <TableSection key={group.id} title={group.label}>
                      <DataTable
                        height="compact"
                        label={group.label}
                        columns={group.id === "music" ? musicColumns : columns}
                        rows={rowsOf(group.id)}
                        getRowId={(profile) => profile.id}
                        getRowName={(profile) => profile.name}
                        {...(group.id === "music"
                          ? {}
                          : {
                              onReorder: (ids: readonly string[]) => {
                                void putInOrder(ids);
                              },
                            })}
                      />
                    </TableSection>
                  ))}
                </div>
              ) : (
                <DataTable
                  height="fill"
                  label={kind.label}
                  columns={kind.id === "music" ? musicColumns : columns}
                  rows={rowsOf(kind.id)}
                  getRowId={(profile) => profile.id}
                  getRowName={(profile) => profile.name}
                  {...(kind.id === "music"
                    ? {}
                    : {
                        onReorder: (ids: readonly string[]) => {
                          void putInOrder(ids);
                        },
                      })}
                  empty={kind.empty}
                />
              )}
            </TabPanel>
          ))
        )}
      </Card>
    </Tabs>
  );
};

ProfilesPanel.displayName = "ProfilesPanel";

export { ProfilesPanel };
