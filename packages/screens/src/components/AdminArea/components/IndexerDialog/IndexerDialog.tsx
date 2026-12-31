import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Globe as GlobeIcon, Plug as PlugIcon } from "@keyline-icons/react/fill";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { indexerFormSchema } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/indexerFormSchema";
import { useQuery } from "@tanstack/react-query";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { LibraryUseList } from "@ValenceScreens/components/AdminArea/components/LibraryUseList/LibraryUseList";
import { addIndexer, changeIndexer, tryIndexer } from "@ValenceClient/requests/fetchIndexers";
import { TryItButton } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton";
import { DefinitionSettingsFields } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/DefinitionSettingsFields/DefinitionSettingsFields";
import { CategoryPicker } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/CategoryPicker/CategoryPicker";
import { formFor } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/readIndexerForm";
import type { IndexerCategory, IndexerTest } from "@ValenceContracts/schemas/Indexer";
import type { IndexerForm } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/readIndexerForm";
import type { IndexerDialogProps } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/IndexerDialog.types";
import type { TryVerdict } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton.types";

const CUSTOM_URL = "custom";

const KEEPING: readonly { id: IndexerForm["removesWhenDone"]; label: string }[] = [
  { id: "tracker", label: t("screens.adminArea.indexerDialog.followTheTracker") },
  { id: "always", label: t("screens.adminArea.indexerDialog.alwaysDelete") },
  { id: "never", label: t("screens.adminArea.indexerDialog.neverDelete") },
];

const KINDS = [
  { id: "torznab", label: t("common.torznab") },
  { id: "newznab", label: t("common.newznab") },
  { id: "opds", label: t("screens.adminArea.indexerDialog.oPDS") },
  { id: "annas", label: t("screens.adminArea.indexerDialog.annasArchive") },
] as const;

const TABS = ["site", "searching", "downloads"] as const;

const INDEXER_FORM_KEYS = [
  "kind",
  "name",
  "url",
  "apiKey",
  "priority",
  "requestsPerMinute",
  "timeoutSeconds",
  "isEnabled",
  "categories",
  "definitionId",
  "settings",
  "removesWhenDone",
  "seedSeconds",
  "seedRatio",
  "libraryIds",
] as const;

/**
 * Adds an indexer, or changes one already kept, over three tabs — the site or connection, how it
 * is searched, and what happens after downloading — a row to a setting, with what each does a
 * press away beside its name.
 *
 * A generic Torznab or Newznab indexer asks for where it answers and its key. A site from the
 * catalogue asks for what its definition asks for instead — its own settings, drawn as the right kind
 * of field, and which of its addresses to use — and, where its login shows a captcha, shows the
 * picture after the first try and asks for what it says.
 *
 * It can be tried before it is saved, which is also how its categories are learnt: choosing some
 * narrows every search to them, and choosing none searches them all. Nothing secret is shown back.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param indexer - The indexer being changed, or null to add one.
 * @param start - What was chosen to add, for a new one.
 * @param onClose - Called when it is dismissed.
 * @param onBack - Called to go back to where it was opened from, where there is somewhere to go
 *   back to — the catalogue of sites a new indexer was chosen from — in place of dismissing it.
 * @param onSaved - Called with the indexer as kept.
 */
const IndexerDialog = ({
  isOpen,
  indexer,
  start = null,
  onClose,
  onBack,
  onSaved,
}: IndexerDialogProps) => {
  const [shownFor, setShownFor] = useState({ indexer, start });
  const [tried, setTried] = useState<IndexerTest | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const [verdict, setVerdict] = useState<TryVerdict>(null);
  const [definitionId, setDefinitionId] = useState(formFor(indexer, start).definitionId);
  const [kindShown, setKindShown] = useState(formFor(indexer, start).kind);
  const [tab, setTab] = useState<(typeof TABS)[number]>("site");
  const [direction, setDirection] = useState(1);
  const [isCustomUrl, setIsCustomUrl] = useState(false);
  const prefersReducedMotion = useReducedMotionConfig();

  const isSite = kindShown === "cardigann";
  const detail = useQuery(requestsQueries.definition(isSite && isOpen ? definitionId : null));
  const libraries = useQuery({ ...libraryQueries.all(), enabled: isOpen });
  const asking = (libraries.data ?? []).filter((library) => library.takesRequests);
  const definition = detail.data ?? null;
  const fallbackUrl = definition?.links[0] ?? "";
  const schema = useMemo(
    () =>
      indexerFormSchema(
        fallbackUrl,
        Object.fromEntries(
          (definition?.settings ?? [])
            .filter((setting) => setting.kind !== "info" && setting.default !== null)
            .map((setting) => [setting.name, setting.default ?? ""]),
        ),
      ),
    [fallbackUrl, definition],
  );

  const form = useZodForm(schema, formFor(indexer, start), async (draft) => {
    const { apiKey, ...rest } = draft;
    const { value, refusal } = await (indexer === null
      ? addIndexer(draft)
      : changeIndexer(indexer.id, apiKey === "" ? rest : draft));

    if (value === null) {
      return refusal?.message ?? t("common.thatCouldNotBeSaved");
    }

    worked(
      indexer === null
        ? t("common.addedName", { name: value.name })
        : t("common.savedName", { name: value.name }),
    );
    onSaved(value);
    onClose();

    return null;
  });
  const values = form.values;

  if (shownFor.indexer !== indexer || shownFor.start !== start) {
    const opened = formFor(indexer, start);

    setShownFor({ indexer, start });
    form.reset(opened);
    setDefinitionId(opened.definitionId);
    setKindShown(opened.kind);
    setTab("site");
    setDirection(1);
    setTried(null);
    setVerdict(null);
    setProblem(null);
    setIsCustomUrl(false);
  }

  const url = values.url === "" && definition !== null ? (definition.links[0] ?? "") : values.url;
  const isOwnUrl =
    isCustomUrl || (definition !== null && url !== "" && !definition.links.includes(url));
  const categories: readonly IndexerCategory[] =
    tried?.capabilities?.categories ??
    indexer?.capabilities?.categories ??
    definition?.standardCategories.filter((category) => category.id < 100_000) ??
    [];

  const change = (next: Partial<IndexerForm>) => {
    for (const key of INDEXER_FORM_KEYS) {
      const given = next[key];

      if (given !== undefined) {
        form.set(key, given);
      }
    }

    if (next.definitionId !== undefined) {
      setDefinitionId(next.definitionId);
    }

    if (next.kind !== undefined) {
      setKindShown(next.kind);
    }

    setVerdict(null);
    setProblem(null);
  };

  const field = (key: Parameters<typeof form.text>[0]) => {
    const bound = form.text(key);

    return {
      ...bound,
      onValueChange: (next: string) => {
        bound.onValueChange(next);
        setVerdict(null);
        setProblem(null);
      },
    };
  };

  const setSetting = (name: string, value: string | boolean) => {
    form.set("settings", { ...values.settings, [name]: value });
    setVerdict(null);
    setProblem(null);
  };

  const tryIt = () => {
    const draft = form.check();

    if (draft === null) {
      return;
    }

    setIsTrying(true);
    setTried(null);
    setVerdict(null);
    setProblem(null);

    void tryIndexer(draft, indexer?.id)
      .then(({ value, refusal }) => {
        setTried(value);

        if (value === null) {
          setVerdict("failing");
          setProblem(refusal?.message ?? t("common.itCouldNotBeTried"));

          return;
        }

        if (value.captcha !== null) {
          setProblem(null);

          return;
        }

        setVerdict(value.isWorking ? "working" : "failing");
        setProblem(
          value.isWorking
            ? null
            : (translateMessageIfAny(value.problem) ?? t("common.itDidNotAnswer")),
        );
        form.update("settings", (settings) => ({ ...settings, CAPTCHA: "" }));
      })
      .finally(() => {
        setIsTrying(false);
      });
  };

  const isWorking = isTrying || form.isSubmitting;

  const title =
    indexer !== null
      ? t("common.editName", { name: indexer.name })
      : start?.kind === "cardigann"
        ? t("screens.adminArea.indexerDialog.addName", { name: start.name })
        : t("common.addAnIndexer");

  const isChanged = JSON.stringify(values) !== JSON.stringify(formFor(indexer, start));

  const enabledRow = (
    <ListRow title={t("common.enabled")}>
      <Switch
        label={t("common.enabled")}
        hideLabel
        checked={values.isEnabled}
        onCheckedChange={() => {
          change({ isEnabled: !values.isEnabled });
        }}
      />
    </ListRow>
  );

  const nameRow = (
    <ListRow title={t("common.name")}>
      <Field label={t("common.name")} hideLabel className="w-56" error={field("name").error}>
        <Input
          size="sm"
          {...field("name")}
          placeholder={t("screens.adminArea.indexerDialog.myIndexer")}
          required
        />
      </Field>
    </ListRow>
  );

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Tabs
        value={tab}
        onValueChange={(next) => {
          const chosen = TABS.find((one) => one === next) ?? "site";

          setDirection(TABS.indexOf(chosen) > TABS.indexOf(tab) ? 1 : -1);
          setTab(chosen);
        }}
      >
        <DialogHeader
          compact
          close
          closeLabel={t("common.close")}
          below={
            <TabList label={t("common.whatToChange")} look="underline" size="sm">
              <Tab value="site">{isSite ? t("common.site") : t("common.connection")}</Tab>
              <Tab value="searching">{t("common.searching")}</Tab>
              <Tab value="downloads">{t("screens.adminArea.indexerDialog.afterDownloading")}</Tab>
            </TabList>
          }
        >
          <div className="flex items-center gap-3">
            <IconTile of={isSite ? GlobeIcon : PlugIcon} colour={null} />
            <div className="flex min-w-0 flex-col">
              <DialogTitle>{title}</DialogTitle>
              <DialogSubtitle>
                {isSite
                  ? (definition?.description ??
                    t("screens.adminArea.indexerDialog.readingWhatThisSiteNeeds2"))
                  : t("screens.adminArea.indexerDialog.anyTorznabOrNewznabIndexerA")}
              </DialogSubtitle>
            </div>
          </div>
        </DialogHeader>

        <Form
          aria-label={title}
          onSubmit={form.submit}
          noValidate
          className="flex min-h-0 max-w-none flex-1 flex-col"
        >
          <DialogContent>
            <AnimatedHeight>
              <AnimatePresence mode="popLayout" custom={direction} initial={false}>
                <motion.div
                  key={tab}
                  custom={direction}
                  variants={stepSlide(prefersReducedMotion)}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={revealTransition(prefersReducedMotion)}
                  className="flex flex-col gap-5"
                >
                  {tab === "site" ? (
                    isSite ? (
                      detail.isPending ? (
                        <>
                          <List>
                            {enabledRow}
                            {nameRow}
                          </List>
                          <Spinner
                            center="area"
                            label={t("screens.adminArea.indexerDialog.readingWhatThisSiteNeeds")}
                            size="sm"
                          />
                        </>
                      ) : definition === null ? (
                        <>
                          <List>
                            {enabledRow}
                            {nameRow}
                          </List>
                          <p role="alert" className="text-sm text-error">
                            {t("screens.adminArea.indexerDialog.thisSitesDefinitionIsNoLonger")}
                          </p>
                        </>
                      ) : (
                        <DefinitionSettingsFields
                          settings={definition.settings}
                          values={values.settings}
                          secretsSet={indexer?.secretsSet ?? []}
                          onChange={setSetting}
                        >
                          {enabledRow}
                          {nameRow}
                          <ListRow
                            title={t("common.address")}
                            info={
                              <SettingInfo
                                name={t("common.address")}
                                detail={t(
                                  "screens.adminArea.indexerDialog.whichOfTheSitesAddressesTo",
                                )}
                              />
                            }
                          >
                            <SettingChoice
                              label={t("common.address")}
                              options={[
                                ...definition.links.map((link) => ({ id: link, label: link })),
                                {
                                  id: CUSTOM_URL,
                                  label: t("screens.adminArea.indexerDialog.customAddress"),
                                },
                              ]}
                              selectedId={isOwnUrl ? CUSTOM_URL : url}
                              onSelect={(next) => {
                                setIsCustomUrl(next === CUSTOM_URL);

                                if (next !== CUSTOM_URL) {
                                  change({ url: next });
                                }
                              }}
                            />
                          </ListRow>
                          {isOwnUrl ? (
                            <ListRow
                              title={t("screens.adminArea.indexerDialog.customAddress")}
                              description={t(
                                "screens.adminArea.indexerDialog.theSitesAddressWhenItIsNotListed",
                              )}
                            >
                              <Field
                                label={t("screens.adminArea.indexerDialog.customAddress")}
                                hideLabel
                                className="w-56"
                              >
                                <Input
                                  size="sm"
                                  type="url"
                                  value={values.url}
                                  onValueChange={(next) => {
                                    change({ url: next });
                                  }}
                                  placeholder={definition.links[0] ?? ""}
                                  autoComplete="off"
                                />
                              </Field>
                            </ListRow>
                          ) : null}
                        </DefinitionSettingsFields>
                      )
                    ) : (
                      <>
                        <List>
                          {enabledRow}
                          {nameRow}
                          <ListRow
                            title={t("common.kind")}
                            info={
                              <SettingInfo
                                name={t("common.kind")}
                                detail={t(
                                  "screens.adminArea.indexerDialog.torznabForTorrentsNewznabForUsenet",
                                )}
                              />
                            }
                          >
                            <SettingChoice
                              label={t("common.kind")}
                              options={KINDS}
                              selectedId={values.kind}
                              onSelect={(next) => {
                                const kind = KINDS.find((one) => one.id === next)?.id;

                                if (kind !== undefined) {
                                  change({ kind });
                                }
                              }}
                            />
                          </ListRow>
                        </List>

                        <Field
                          label={t("common.address")}
                          description={
                            values.kind === "opds"
                              ? t("screens.adminArea.indexerDialog.theCataloguesOPDSFeed")
                              : values.kind === "annas"
                                ? t("screens.adminArea.indexerDialog.theAddressOfAnAnnasArchive")
                                : t("screens.adminArea.indexerDialog.theIndexersSiteOrTheTorznab")
                          }
                        >
                          <Input
                            type="url"
                            value={values.url}
                            onValueChange={(next) => {
                              change({ url: next });
                            }}
                            placeholder={
                              values.kind === "opds"
                                ? "https://www.gutenberg.org/ebooks.opds/"
                                : values.kind === "annas"
                                  ? "https://annas-archive.gd/"
                                  : "http://jackett:9117/api/v2.0/indexers/all/results/torznab/"
                            }
                            required
                          />
                        </Field>

                        {values.kind === "opds" ? null : (
                          <Field
                            label={
                              values.kind === "annas"
                                ? t("screens.adminArea.indexerDialog.accountKey")
                                : t("common.aPIKey")
                            }
                            error={field("apiKey").error}
                            description={
                              indexer?.hasApiKey === true
                                ? t("screens.adminArea.indexerDialog.aKeyIsKeptTypeA")
                                : values.kind === "annas"
                                  ? t("screens.adminArea.indexerDialog.theSecretKeyOnYourAnnas")
                                  : t("screens.adminArea.indexerDialog.leaveThisEmptyForAnIndexer")
                            }
                          >
                            <Input type="password" {...field("apiKey")} autoComplete="off" />
                          </Field>
                        )}
                      </>
                    )
                  ) : null}

                  {tab === "site" && tried?.captcha !== null && tried?.captcha !== undefined ? (
                    <div
                      role="group"
                      aria-label={t("screens.adminArea.indexerDialog.captcha")}
                      className="flex flex-col items-start gap-2"
                    >
                      <p className="font-body text-sm text-muted">
                        {t("screens.adminArea.indexerDialog.typeTheCharactersInThePicture")}
                      </p>
                      <img
                        src={tried.captcha.image}
                        alt={t("screens.adminArea.indexerDialog.theCharactersToType")}
                        className="rounded border border-[var(--surface-line)]"
                      />
                      <Field
                        label={t("screens.adminArea.indexerDialog.charactersInThePicture")}
                        hideLabel
                      >
                        <Input
                          value={
                            typeof values.settings["CAPTCHA"] === "string"
                              ? values.settings["CAPTCHA"]
                              : ""
                          }
                          onValueChange={(next) => {
                            setSetting("CAPTCHA", next);
                          }}
                          autoComplete="off"
                        />
                      </Field>
                    </div>
                  ) : null}

                  {tab === "searching" ? (
                    <>
                      <List>
                        <ListRow
                          title={t("common.priority")}
                          info={
                            <SettingInfo
                              name={t("common.priority")}
                              detail={t("screens.adminArea.indexerDialog.n1IsSearchedFirst")}
                            />
                          }
                        >
                          <Field
                            label={t("common.priority")}
                            hideLabel
                            className="w-28"
                            error={field("priority").error}
                          >
                            <Input
                              size="sm"
                              type="number"
                              min={1}
                              max={50}
                              {...field("priority")}
                            />
                          </Field>
                        </ListRow>
                        <ListRow
                          title={t("screens.adminArea.indexerDialog.searchesPerMinute")}
                          info={
                            <SettingInfo
                              name={t("screens.adminArea.indexerDialog.searchesPerMinute")}
                              detail={t("screens.adminArea.indexerDialog.leaveEmptyForNoLimit")}
                            />
                          }
                        >
                          <Field
                            label={t("screens.adminArea.indexerDialog.searchesPerMinute")}
                            hideLabel
                            className="w-28"
                            error={field("requestsPerMinute").error}
                          >
                            <Input
                              size="sm"
                              type="number"
                              min={1}
                              max={600}
                              {...field("requestsPerMinute")}
                              placeholder={t("common.noLimit")}
                            />
                          </Field>
                        </ListRow>
                        <ListRow
                          title={t("screens.adminArea.indexerDialog.timeoutSeconds")}
                          info={
                            <SettingInfo
                              name={t("screens.adminArea.indexerDialog.timeoutSeconds")}
                              detail={t("screens.adminArea.indexerDialog.howLongToWaitForAn")}
                            />
                          }
                        >
                          <Field
                            label={t("screens.adminArea.indexerDialog.timeoutSeconds")}
                            hideLabel
                            className="w-28"
                            error={field("timeoutSeconds").error}
                          >
                            <Input
                              size="sm"
                              type="number"
                              min={5}
                              max={120}
                              {...field("timeoutSeconds")}
                            />
                          </Field>
                        </ListRow>

                        {categories.length === 0 ? null : (
                          <CategoryPicker
                            categories={categories}
                            chosen={values.categories}
                            onChange={(next) => {
                              form.set("categories", next);
                            }}
                          />
                        )}

                        {asking.length === 0 ? null : (
                          <div className="flex flex-col">
                            <ListRow
                              title={t("common.usedFor")}
                              info={
                                <SettingInfo
                                  name={t("common.usedFor")}
                                  detail={t(
                                    "screens.adminArea.indexerDialog.searchItOnlyForWhatIsAsked",
                                  )}
                                />
                              }
                            >
                              <span className="text-sm text-muted tabular-nums">
                                {values.libraryIds.length === 0
                                  ? t("common.everyLibrary2")
                                  : t("common.doneOfTotal", {
                                      done: values.libraryIds.length.toString(),
                                      total: asking.length.toString(),
                                    })}
                              </span>
                            </ListRow>

                            <LibraryUseList
                              libraries={asking}
                              chosen={values.libraryIds}
                              onChange={(next) => {
                                change({ libraryIds: next });
                              }}
                            />
                          </div>
                        )}
                      </List>
                    </>
                  ) : null}

                  {tab === "downloads" ? (
                    <List>
                      <ListRow
                        title={t("screens.adminArea.indexerDialog.whenADownloadIsDone")}
                        info={
                          <SettingInfo
                            name={t("screens.adminArea.indexerDialog.whenADownloadIsDone")}
                            detail={t(
                              "screens.adminArea.indexerDialog.publicTrackersDefaultToDeletingThe",
                            )}
                          />
                        }
                      >
                        <SettingChoice
                          label={t("screens.adminArea.indexerDialog.whenADownloadIsDone")}
                          options={KEEPING}
                          selectedId={values.removesWhenDone}
                          onSelect={(next) => {
                            const chosen = KEEPING.find((one) => one.id === next)?.id;

                            if (chosen !== undefined) {
                              change({ removesWhenDone: chosen });
                            }
                          }}
                        />
                      </ListRow>

                      {values.removesWhenDone === "never" ? null : (
                        <>
                          <ListRow
                            title={t("screens.adminArea.indexerDialog.seedTimeSeconds")}
                            info={
                              <SettingInfo
                                name={t("screens.adminArea.indexerDialog.seedTimeSeconds")}
                                detail={t(
                                  "screens.adminArea.indexerDialog.keepsSeedingUntilThisOrThe",
                                )}
                              />
                            }
                          >
                            <Field
                              label={t("screens.adminArea.indexerDialog.seedTimeSeconds")}
                              hideLabel
                              className="w-56"
                              error={field("seedSeconds").error}
                            >
                              <Input
                                size="sm"
                                type="number"
                                min={0}
                                {...field("seedSeconds")}
                                placeholder={t(
                                  "screens.adminArea.indexerDialog.whatTheTrackerAsks",
                                )}
                              />
                            </Field>
                          </ListRow>
                          <ListRow
                            title={t("screens.adminArea.indexerDialog.seedRatio")}
                            info={
                              <SettingInfo
                                name={t("screens.adminArea.indexerDialog.seedRatio")}
                                detail={t(
                                  "screens.adminArea.indexerDialog.keepsSeedingUntilThisOrThe",
                                )}
                              />
                            }
                          >
                            <Field
                              label={t("screens.adminArea.indexerDialog.seedRatio")}
                              hideLabel
                              className="w-56"
                              error={field("seedRatio").error}
                            >
                              <Input
                                size="sm"
                                type="number"
                                min={0}
                                {...field("seedRatio")}
                                placeholder={t(
                                  "screens.adminArea.indexerDialog.whatTheTrackerAsks",
                                )}
                              />
                            </Field>
                          </ListRow>
                        </>
                      )}
                    </List>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </AnimatedHeight>

            <p role="status" className="sr-only">
              {verdict === "working" && tried !== null
                ? (tried.capabilities?.modes ?? []).length === 0
                  ? t("screens.adminArea.indexerDialog.itAnsweredAndCanSearchByWords")
                  : t("screens.adminArea.indexerDialog.itAnsweredAndCanSearchValue", {
                      value: (tried.capabilities?.modes ?? []).map((one) => one.mode).join(", "),
                    })
                : ""}
            </p>
          </DialogContent>

          <DialogFooter
            note={problem ?? form.problem ?? undefined}
            {...(onBack === undefined
              ? {}
              : { dismiss: { label: t("common.back"), onChoose: onBack } })}
            confirm={{
              label:
                indexer === null
                  ? t("screens.adminArea.indexerDialog.addIndexer")
                  : t("common.save"),
              submit: true,
              loading: form.isSubmitting,
              disabled:
                isTrying ||
                (isSite && definition === null) ||
                !form.isValid ||
                (indexer !== null && !isChanged),
            }}
          >
            <TryItButton
              isTrying={isTrying}
              verdict={verdict}
              isDisabled={isWorking}
              onTry={tryIt}
            />
          </DialogFooter>
        </Form>
      </Tabs>
    </Dialog>
  );
};

IndexerDialog.displayName = "IndexerDialog";

export { IndexerDialog };
