import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw as RefreshCwIcon, Search as SearchIcon } from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { refreshCatalogue } from "@ValenceClient/requests/fetchDefinitions";
import { filterCatalogue } from "@ValenceScreens/components/AdminArea/components/IndexerCatalogueDialog/filterCatalogue";
import { INDEXER_PRIVACY_LOOKS } from "@ValenceScreens/admin/INDEXER_PRIVACY_LOOKS";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type {
  IndexerDefinitionSummary,
  IndexerPrivacy,
} from "@ValenceContracts/schemas/IndexerDefinition";
import type { IndexerCatalogueDialogProps } from "@ValenceScreens/components/AdminArea/components/IndexerCatalogueDialog/IndexerCatalogueDialog.types";
import { Card } from "@ValenceLabs/core/components/Card/Card";

const PRIVACIES = [
  { id: "any", label: t("common.any") },
  { id: "public", label: t("screens.adminArea.indexerCatalogueDialog.public") },
  { id: "semi-private", label: t("screens.admin.indexerPrivacy.semiPrivate") },
  { id: "private", label: t("screens.adminArea.indexerCatalogueDialog.private") },
] as const;

const ANY = "any";

const GENERIC: readonly { id: "torznab" | "newznab"; name: string; description: string }[] = [
  {
    id: "torznab",
    name: t("screens.adminArea.indexerCatalogueDialog.genericTorznab"),
    description: t("screens.adminArea.indexerCatalogueDialog.anyTorrentIndexerWithATorznab"),
  },
  {
    id: "newznab",
    name: t("screens.adminArea.indexerCatalogueDialog.genericNewznab"),
    description: t("screens.adminArea.indexerCatalogueDialog.anyUsenetIndexerWithANewznab"),
  },
];

/**
 * Chooses what to add: a site from the catalogue of definitions, found by name, privacy, category or
 * language — or a generic Torznab or Newznab feed for anything else. The catalogue says when it was
 * last brought up to date, and can be brought up to date from here.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Called when it is dismissed.
 * @param onChoose - Called with what was chosen.
 */
const IndexerCatalogueDialog = ({ isOpen, onClose, onChoose }: IndexerCatalogueDialogProps) => {
  const cache = useQueryClient();
  const asked = useQuery({ ...requestsQueries.catalogue(), enabled: isOpen });
  const [words, setWords] = useState("");
  const [privacy, setPrivacy] = useState<IndexerPrivacy | "any">("any");
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const definitions = asked.data?.definitions;
  const shown = useMemo(
    () => filterCatalogue(definitions ?? [], { words, privacy, category, language }),
    [definitions, words, privacy, category, language],
  );
  const categories = useMemo(
    () => [...new Set((definitions ?? []).flatMap((one) => one.categories))].toSorted(),
    [definitions],
  );
  const languages = useMemo(
    () => [...new Set((definitions ?? []).map((one) => one.language))].toSorted(),
    [definitions],
  );

  const columns = useMemo<DataTableColumn<IndexerDefinitionSummary>[]>(
    () => [
      {
        id: "name",
        header: t("common.site"),
        accessorFn: (definition) => definition.name,
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium text-text">{row.original.name}</span>
            <span className="line-clamp-2 text-xs text-muted">{row.original.description}</span>
          </span>
        ),
      },
      {
        id: "language",
        header: t("common.language"),
        accessorFn: (definition) => definition.language,
        cell: ({ row }) => <span className="text-xs text-muted">{row.original.language}</span>,
      },
      {
        id: "privacy",
        header: t("screens.adminArea.indexerCatalogueDialog.privacy"),
        accessorFn: (definition) => definition.privacy,
        cell: ({ row }) => (
          <Badge size="sm" tone={INDEXER_PRIVACY_LOOKS[row.original.privacy].tone}>
            {INDEXER_PRIVACY_LOOKS[row.original.privacy].label}
          </Badge>
        ),
      },
      {
        id: "categories",
        header: t("screens.adminArea.indexerCatalogueDialog.has"),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="flex flex-wrap gap-1">
            {row.original.categories.map((name) => (
              <Badge key={name} size="sm">
                {name}
              </Badge>
            ))}
          </span>
        ),
      },
    ],
    [],
  );

  const refresh = () => {
    setIsRefreshing(true);
    setProblem(null);

    void refreshCatalogue()
      .then((fresh) => {
        cache.setQueryData(requestsQueries.catalogue().queryKey, fresh);
        worked(t("screens.adminArea.indexerCatalogueDialog.broughtTheCatalogueUpToDate"));
      })
      .catch(() => {
        failed(t("screens.adminArea.indexerCatalogueDialog.theCatalogueCouldNotBeBrought"));
        setProblem(t("screens.adminArea.indexerCatalogueDialog.theCatalogueCouldNotBeBrought"));
      })
      .finally(() => {
        setIsRefreshing(false);
      });
  };

  const choiceOf = (
    label: string,
    value: string,
    options: readonly string[],
    onChange: (next: string) => void,
  ) => (
    <Select
      size="sm"
      aria-label={t("screens.adminArea.indexerCatalogueDialog.filterByLabel", {
        label: label.toLowerCase(),
      })}
      className="w-44 flex-none"
      value={value === "" ? ANY : value}
      onValueChange={(next) => {
        if (next !== null) {
          onChange(next === ANY ? "" : next);
        }
      }}
    >
      <SelectItem value={ANY}>
        {t("screens.adminArea.indexerCatalogueDialog.anyLabel", { label: label.toLowerCase() })}
      </SelectItem>
      {options.map((option) => (
        <SelectItem key={option} value={option}>
          {option}
        </SelectItem>
      ))}
    </Select>
  );

  return (
    <Dialog
      label={t("common.addAnIndexer")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{t("common.addAnIndexer")}</DialogTitle>
        <DialogSubtitle>
          {t("screens.adminArea.indexerCatalogueDialog.chooseTheSiteToSearchOr")}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex min-h-0 flex-col gap-4 overflow-hidden">
          <div className="grid shrink-0 gap-2 sm:grid-cols-2">
            {GENERIC.map((generic) => (
              <Button
                key={generic.id}
                variant="secondary"
                className="h-auto flex-col items-start gap-0.5 px-3 py-2 text-start"
                onClick={() => {
                  onChoose({ kind: generic.id });
                }}
              >
                <span className="text-sm font-medium text-text">{generic.name}</span>
                <span className="text-xs text-muted">{generic.description}</span>
              </Button>
            ))}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Input
              size="sm"
              icon={SearchIcon}
              type="search"
              aria-label={t("screens.adminArea.indexerCatalogueDialog.findASite")}
              value={words}
              onValueChange={setWords}
              placeholder={t("screens.adminArea.indexerCatalogueDialog.searchByNameOrDescription")}
              className="min-w-56 flex-1"
            />
            {choiceOf(
              t("screens.adminArea.indexerCatalogueDialog.category"),
              category,
              categories,
              setCategory,
            )}
            {choiceOf(t("common.language"), language, languages, setLanguage)}
            <ToggleGroup
              label={t("screens.adminArea.indexerCatalogueDialog.privacy")}
              size="sm"
              value={privacy}
              onValueChange={(next) => {
                const chosen = PRIVACIES.find((one) => one.id === next)?.id;

                if (chosen !== undefined) {
                  setPrivacy(chosen);
                }
              }}
            >
              {PRIVACIES.map((one) => (
                <Toggle key={one.id} value={one.id}>
                  {one.label}
                </Toggle>
              ))}
            </ToggleGroup>
          </div>

          {asked.isError ? (
            <ErrorState
              tryAgainLabel={t("common.tryAgain")}
              size="compact"
              title={t("common.theCatalogueCouldNotBeRead")}
              tryingAgain={asked.isFetching}
              onTryAgain={() => {
                void asked.refetch();
              }}
            />
          ) : asked.isPending ? (
            <Spinner center="area" label={t("common.readingTheCatalogue")} size="sm" />
          ) : (
            <Card padding="none" className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <DataTable
                label={t("screens.adminArea.indexerCatalogueDialog.sites")}
                columns={columns}
                rows={shown}
                height="fill"
                growsOnScroll
                className="min-h-0 flex-1"
                getRowId={(definition) => definition.id}
                onChooseRow={(definition) => {
                  onChoose({
                    kind: "cardigann",
                    definitionId: definition.id,
                    name: definition.name,
                  });
                }}
                empty={
                  asked.data.definitions.length === 0
                    ? t("screens.adminArea.indexerCatalogueDialog.theCatalogueIsEmptyBringIt")
                    : t("screens.adminArea.indexerCatalogueDialog.noSiteMatchesTryFewerWords")
                }
              />
            </Card>
          )}
        </div>
      </DialogContent>

      <DialogFooter
        note={problem ?? translateMessageIfAny(asked.data?.problem) ?? undefined}
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
      >
        <Button variant="secondary" icon={RefreshCwIcon} loading={isRefreshing} onClick={refresh}>
          {t("screens.adminArea.indexerCatalogueDialog.bringUpToDate")}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

IndexerCatalogueDialog.displayName = "IndexerCatalogueDialog";

export { IndexerCatalogueDialog };
