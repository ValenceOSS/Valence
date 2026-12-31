import { StateWithReason } from "@ValenceScreens/components/AdminArea/components/StateWithReason/StateWithReason";
import { groupedMenuColumn } from "@ValenceScreens/components/GroupedMenu/groupedMenuColumn";
import { INDEXER_PRIVACY_LOOKS } from "@ValenceScreens/admin/INDEXER_PRIVACY_LOOKS";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bin as BinFilledIcon,
  Download as DownloadFilledIcon,
  Pen as PenFilledIcon,
  Plug as PlugFilledIcon,
  Plus as PlusFilledIcon,
  SearchList as SearchListFilledIcon,
  ToggleOff as ToggleOffIcon,
  ToggleOn as ToggleOnIcon,
} from "@keyline-icons/react/fill";
import { ReleaseSearchDialog } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchDialog/ReleaseSearchDialog";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { mapWithLimit } from "@ValenceCore/functions/mapWithLimit";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { isEveryLibraryHandedOff } from "@ValenceClient/requests/isEveryLibraryHandedOff";
import { changeIndexer, removeIndexer } from "@ValenceClient/requests/fetchIndexers";
import { importArrIndexers } from "@ValenceClient/requests/fetchArrApps";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { IndexerDialog } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/IndexerDialog";
import { IndexerCatalogueDialog } from "@ValenceScreens/components/AdminArea/components/IndexerCatalogueDialog/IndexerCatalogueDialog";
import type { IndexerStart } from "@ValenceScreens/components/AdminArea/IndexerStart";
import { describeIndexerSearches } from "@ValenceScreens/components/AdminArea/components/IndexersPanel/describeIndexerSearches";
import { describeIndexerState } from "@ValenceScreens/components/AdminArea/components/IndexersPanel/describeIndexerState";
import { describeTestRound } from "@ValenceScreens/components/AdminArea/components/IndexersPanel/describeTestRound";
import { testAndSayWhy } from "@ValenceScreens/components/AdminArea/components/IndexersPanel/testAndSayWhy";
import { whichToTest } from "@ValenceScreens/components/AdminArea/components/IndexersPanel/whichToTest";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { Indexer } from "@ValenceContracts/schemas/Indexer";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";
import { t } from "@ValenceI18n/t";

const KIND_LABELS: Readonly<Record<string, string>> = {
  torznab: t("common.torznab"),
  newznab: t("common.newznab"),
  cardigann: t("common.site"),
};

const TESTED_AT_ONCE = 4;

const NONE_TESTING: ReadonlySet<string> = new Set();

/**
 * Every indexer requesting searches: how each is doing, what it can be searched for, and the
 * things that can be done to it — changing it, testing it, switching it on or off, and removing it.
 * Testing them all asks every one that is on, or that Valence turned off, a few at a time.
 *
 * Indexers brought in from a connected Prowlarr say so, and can be brought in again at once rather
 * than at the next hourly sync.
 *
 * Whatever the server said went wrong is shown above the table rather than swallowed, and the list
 * is read again after anything is done so what it shows is what the service now holds.
 */
const IndexersPanel = () => {
  const cache = useQueryClient();
  const asked = useQuery(requestsQueries.indexers());
  const apps = useQuery(requestsQueries.arrApps());
  const libraries = useQuery(libraryQueries.all());
  const [isImporting, setIsImporting] = useState(false);
  const [editing, setEditing] = useState<Indexer | null>(null);
  const [searchingOn, setSearchingOn] = useState<Indexer | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);

  useAdminCommand("addIndexer", () => {
    setIsChoosing(true);
  });
  const [start, setStart] = useState<IndexerStart | null>(null);
  const [removing, setRemoving] = useState<Indexer | null>(null);
  const [testing, setTesting] = useState<ReadonlySet<string>>(NONE_TESTING);
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [round, setRound] = useState({ tested: 0, of: 0 });
  const [problem, setProblem] = useState<string | null>(null);

  const reread = useCallback(
    () =>
      Promise.all([
        cache.invalidateQueries({ queryKey: requestsQueries.indexers().queryKey }),
        cache.invalidateQueries({ queryKey: requestsQueries.overview().queryKey }),
      ]),
    [cache],
  );

  const toTest = whichToTest(asked.data ?? []);
  const prowlarrs = (apps.data ?? []).filter((app) => app.kind === "prowlarr");
  const appNames = useMemo(
    () => new Map((apps.data ?? []).map((app) => [app.id, app.name])),
    [apps.data],
  );

  const importFromProwlarr = () => {
    setIsImporting(true);
    setProblem(null);

    void Promise.all(
      prowlarrs.map(async (prowlarr) => ({ prowlarr, sent: await importArrIndexers(prowlarr.id) })),
    )
      .then((outcomes) => {
        const failure =
          outcomes
            .flatMap(({ prowlarr, sent }) =>
              sent.refusal === null
                ? []
                : [
                    t("screens.adminArea.downloadsPanel.nameProblem", {
                      name: prowlarr.name,
                      problem: sent.refusal.message,
                    }),
                  ],
            )
            .join(" ") || null;
        const done = outcomes
          .flatMap(({ prowlarr, sent }) =>
            sent.value === null
              ? []
              : [
                  t("screens.adminArea.indexersPanel.fromNameAddedUpdatedRemoved", {
                    name: prowlarr.name,
                    added: sent.value.added.toString(),
                    updated: sent.value.updated.toString(),
                    removed: sent.value.removed.toString(),
                  }),
                ],
          )
          .join(" ");

        tellOutcome(done, failure);
        setProblem(failure);
      })
      .then(reread)
      .finally(() => {
        setIsImporting(false);
      });
  };

  useAdminCommand("importFromProwlarr", () => {
    void importFromProwlarr();
  });

  const testAll = () => {
    setIsTestingAll(true);
    setProblem(null);
    setRound({ tested: 0, of: toTest.length });

    void mapWithLimit(toTest, TESTED_AT_ONCE, async (indexer) => {
      setTesting((before) => new Set([...before, indexer.id]));

      const failure = await testAndSayWhy(indexer);

      setTesting((before) => new Set([...before].filter((one) => one !== indexer.id)));
      setRound((before) => ({ ...before, tested: before.tested + 1 }));

      return { name: indexer.name, failure };
    })
      .then((outcomes) => {
        const { done, failure } = describeTestRound(outcomes);

        tellOutcome(done, failure);
        setProblem(failure);
      })
      .then(reread)
      .finally(() => {
        setTesting(NONE_TESTING);
        setIsTestingAll(false);
      });
  };

  useAdminCommand("testAllIndexers", () => {
    void testAll();
  });

  const columns = useMemo<DataTableColumn<Indexer>[]>(() => {
    const test = (indexer: Indexer) => {
      setTesting(new Set([indexer.id]));
      setProblem(null);

      void testAndSayWhy(indexer)
        .then((failure) => {
          tellOutcome(t("common.nameAnswered", { name: indexer.name }), failure);
          setProblem(failure);
        })
        .then(reread)
        .finally(() => {
          setTesting(NONE_TESTING);
        });
    };

    const switchOnOrOff = (indexer: Indexer) => {
      setProblem(null);

      void changeIndexer(indexer.id, { isEnabled: !indexer.isEnabled })
        .then(({ refusal }) => {
          tellOutcome(
            indexer.isEnabled
              ? t("common.turnedOffName", { name: indexer.name })
              : t("common.turnedOnName", { name: indexer.name }),
            failureOfRefusal(refusal),
          );
          setProblem(refusal?.message ?? null);
        })
        .then(reread);
    };

    return [
      {
        id: "name",
        header: t("screens.adminArea.indexersPanel.indexer"),
        accessorFn: (indexer) => indexer.name,
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium text-text">{row.original.name}</span>

              {row.original.sourceAppId === null ? null : (
                <Badge size="sm" tone="outline">
                  {t("common.fromName", {
                    name: appNames.get(row.original.sourceAppId) ?? t("common.prowlarr"),
                  })}
                </Badge>
              )}
            </span>

            <span className="truncate text-xs text-muted">{row.original.url}</span>
          </span>
        ),
      },
      {
        id: "privacy",
        meta: { hidesOnPhones: true },
        header: t("screens.adminArea.indexerCatalogueDialog.privacy"),
        accessorFn: (indexer) => indexer.privacy ?? indexer.kind,
        cell: ({ row }) => {
          const look =
            row.original.privacy === null ? null : INDEXER_PRIVACY_LOOKS[row.original.privacy];

          return look === null ? (
            <span className="text-sm text-muted">{KIND_LABELS[row.original.kind]}</span>
          ) : (
            <span className="text-sm text-muted">{look.label}</span>
          );
        },
      },
      {
        id: "priority",
        header: t("common.priority"),
        meta: {
          hidesOnPhones: true,
          info: (
            <PanelCardInfo
              label={t("screens.adminArea.indexersPanel.aboutPriority")}
              align="start"
              detail={t("screens.adminArea.indexersPanel.priorityAbout")}
            />
          ),
        },
        accessorFn: (indexer) => indexer.priority,
        cell: ({ row }) => <span className="text-sm text-text">{row.original.priority}</span>,
      },
      {
        id: "searches",
        meta: { hidesOnPhones: true },
        header: t("screens.adminArea.indexersPanel.canSearch"),
        accessorFn: describeIndexerSearches,
        cell: ({ row }) => (
          <span className="text-xs text-muted">{describeIndexerSearches(row.original)}</span>
        ),
      },
      {
        id: "state",
        header: t("common.status"),
        accessorFn: (indexer) => describeIndexerState(indexer).label,
        cell: ({ row }) => {
          const state = describeIndexerState(row.original);

          return testing.has(row.original.id) ? (
            <Badge size="sm" tone="working">
              {t("screens.adminArea.indexersPanel.testing")}
            </Badge>
          ) : (
            <StateWithReason state={state} />
          );
        },
      },
      groupedMenuColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: "edit",
                label: t("common.change"),
                icon: PenFilledIcon,
                onChoose: () => {
                  setEditing(item);
                },
              },
              {
                id: "test",
                label: t("common.test"),
                icon: PlugFilledIcon,
                isDisabled: testing.size > 0 || isTestingAll,
                onChoose: () => {
                  test(item);
                },
              },
              {
                id: "testSearch",
                label: t("screens.adminArea.indexersPanel.testSearch"),
                detail: t("screens.adminArea.indexersPanel.searchesItAloneSoYouSee"),
                icon: SearchListFilledIcon,
                isDisabled: !item.isEnabled,
                onChoose: () => {
                  setSearchingOn(item);
                },
              },
              {
                id: "switch",
                label: item.isEnabled ? t("common.switchOff") : t("common.switchOn"),
                icon: item.isEnabled ? ToggleOffIcon : ToggleOnIcon,
                onChoose: () => {
                  switchOnOrOff(item);
                },
              },
            ],
          },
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
        ],
      ),
    ];
  }, [appNames, isTestingAll, reread, testing]);

  const testedSoFar = t("screens.adminArea.indexersPanel.testedTestedOfAll", {
    tested: round.tested.toString(),
    all: round.of.toString(),
  });

  return (
    <Card
      title={t("common.indexers")}
      padding="none"
      actions={
        <>
          <PanelCardAction
            icon={PlugFilledIcon}
            isLoading={isTestingAll}
            isDisabled={toTest.length === 0 || testing.size > 0}
            onClick={testAll}
          >
            {isTestingAll ? testedSoFar : t("screens.adminArea.indexersPanel.testAll")}
          </PanelCardAction>

          <span aria-live="polite" className="sr-only">
            {isTestingAll ? testedSoFar : null}
          </span>

          {prowlarrs.length === 0 ? null : (
            <PanelCardAction
              icon={DownloadFilledIcon}
              isLoading={isImporting}
              onClick={importFromProwlarr}
            >
              {t("screens.adminArea.indexersPanel.importFromProwlarr")}
            </PanelCardAction>
          )}

          <PanelCardAction
            icon={PlusFilledIcon}
            onClick={() => {
              setIsChoosing(true);
            }}
          >
            {t("common.addAnIndexer")}
          </PanelCardAction>
        </>
      }
    >
      <ReleaseSearchDialog
        title={
          searchingOn === null
            ? null
            : t("screens.adminArea.indexersPanel.testSearchOnName", { name: searchingOn.name })
        }
        detail={t("screens.adminArea.indexersPanel.searchesItAloneSoYouSee")}
        indexerIds={searchingOn === null ? [] : [searchingOn.id]}
        onClose={() => {
          setSearchingOn(null);
        }}
      />

      <IndexerCatalogueDialog
        isOpen={isChoosing}
        onClose={() => {
          setIsChoosing(false);
        }}
        onChoose={(chosen) => {
          setIsChoosing(false);
          setStart(chosen);
        }}
      />

      <IndexerDialog
        isOpen={start !== null || editing !== null}
        indexer={editing}
        start={start}
        onClose={() => {
          setStart(null);
          setEditing(null);
        }}
        {...(start === null
          ? {}
          : {
              onBack: () => {
                setStart(null);
                setIsChoosing(true);
              },
            })}
        onSaved={() => {
          void reread();
        }}
      />

      <AlertDialog
        title={
          removing === null
            ? t("screens.adminArea.indexersPanel.removeThisIndexer")
            : t("common.removeName", { name: removing.name })
        }
        detail={t("screens.adminArea.indexersPanel.itWillNotBeSearchedAgain")}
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
            void removeIndexer(gone.id)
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

      {isEveryLibraryHandedOff(libraries.data ?? [], ["movies", "shows", "anime", "music"]) ? (
        <p className="px-4 pt-3 text-sm text-muted">
          {t("screens.adminArea.indexersPanel.everyLibraryHandsOff")}
        </p>
      ) : null}

      {asked.isError ? (
        <ErrorState
          tryAgainLabel={t("common.tryAgain")}
          size="compact"
          title={t("screens.adminArea.indexersPanel.theIndexersCouldNotBeRead")}
          tryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      ) : asked.isPending ? (
        <Spinner
          center="area"
          label={t("screens.adminArea.indexersPanel.readingTheIndexers")}
          size="sm"
        />
      ) : (
        <DataTable
          height="fill"
          label={t("common.indexers")}
          columns={
            new Set(asked.data.map((indexer) => indexer.priority)).size > 1
              ? columns
              : columns.filter((column) => column.id !== "priority")
          }
          rows={asked.data}
          getRowId={(indexer) => indexer.id}
          empty={t("screens.adminArea.indexersPanel.noIndexersYetAddASite")}
        />
      )}
    </Card>
  );
};

IndexersPanel.displayName = "IndexersPanel";

export { IndexersPanel };
