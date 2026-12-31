import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import {
  addDownloadClient,
  changeDownloadClient,
  tryDownloadClient,
} from "@ValenceClient/requests/fetchDownloadClients";
import { DOWNLOAD_CATEGORY_KINDS } from "@ValenceContracts/schemas/DownloadClient";
import { GIVE_UP_MOST } from "@ValenceContracts/schemas/GiveUpRules";
import { ChoiceRow } from "@ValenceScreens/components/ChoiceRow/ChoiceRow";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { TryItButton } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton";
import { downloadClientFormSchema } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/downloadClientFormSchema";
import { CLIENT_KIND_ABOUT } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/CLIENT_KIND_ABOUT";
import { DOWNLOAD_CLIENT_LOOKS } from "@ValenceScreens/components/AdminArea/DOWNLOAD_CLIENT_LOOKS";
import { DOWNLOAD_CLIENT_TABS } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/DOWNLOAD_CLIENT_TABS";
import { tabWithProblem } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/tabWithProblem";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { metadataWaitChoices } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/metadataWaitChoices";
import { slowWaitChoices } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/slowWaitChoices";
import { stalledWaitChoices } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/stalledWaitChoices";
import { WaitChoice } from "@ValenceScreens/components/AdminArea/components/WaitChoice/WaitChoice";
import { nameOfWait } from "@ValenceScreens/admin/nameOfWait";
import { giveUpRulesOf } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/giveUpRulesOf";
import { withOwnRule } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/withOwnRule";
import {
  CLIENT_KINDS,
  choosingKind,
  choosingPluginClient,
  formFor,
  keyOfPluginClient,
} from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/readDownloadClientForm";
import type { ReactNode } from "react";
import type { BrandMarkName } from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types";
import type { IconGlyph } from "@ValenceLabs/core/components/Icon/Icon.types";
import type { TryVerdict } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton.types";
import type {
  DownloadClientForm,
  OfferedClient,
} from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/readDownloadClientForm";
import type { DownloadClientTab } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/DOWNLOAD_CLIENT_TABS";
import type { DownloadClientDialogProps } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/DownloadClientDialog.types";

const WAIT_RULES = {
  metadataMinutes: {
    title: t("screens.downloadsPanel.giveUpRulesList.missingMetadata"),
    description: t("screens.downloadsPanel.giveUpRulesList.aMagnetThatNeverLearnsWhat"),
    choices: metadataWaitChoices,
    most: GIVE_UP_MOST.metadataMinutes,
  },
  stalledMinutes: {
    title: t("common.stalled"),
    description: t("screens.downloadsPanel.giveUpRulesList.itStartedButNobodyIsSending"),
    choices: stalledWaitChoices,
    most: GIVE_UP_MOST.stalledMinutes,
  },
  slowMinutes: {
    title: t("screens.downloadsPanel.giveUpRulesList.tooSlow"),
    description: t("screens.downloadsPanel.giveUpRulesList.atTheRateItHasAveraged"),
    choices: slowWaitChoices,
    most: GIVE_UP_MOST.slowMinutes,
  },
} as const;

const FOLLOWS_THE_DEFAULT = "default";

type ClientChoice = {
  key: string;
  label: string;
  about: string;
  icon: IconGlyph | BrandMarkName;
  colour: string | null;
  choose: (
    form: DownloadClientForm,
    offered: readonly OfferedClient[],
  ) => Partial<DownloadClientForm>;
};

/**
 * Whether a tab name is one of this dialog's.
 *
 * @param value - What the tabs said.
 * @returns Whether it names a tab.
 */
const isClientTab = (value: string): value is DownloadClientTab =>
  DOWNLOAD_CLIENT_TABS.some((tab) => tab === value);

/**
 * What can be added: each kind of client Valence speaks to, then each client a plugin offers.
 *
 * @param offered - The download clients plugins offer.
 * @returns The choices, in the order they are listed.
 */
const choicesOf = (offered: readonly OfferedClient[]): ClientChoice[] => [
  ...CLIENT_KINDS.map((kind) => ({
    key: kind.id,
    label: kind.label,
    about: CLIENT_KIND_ABOUT[kind.id],
    icon: DOWNLOAD_CLIENT_LOOKS[kind.id].icon,
    colour: DOWNLOAD_CLIENT_LOOKS[kind.id].colour,
    choose: (form: DownloadClientForm, all: readonly OfferedClient[]) =>
      choosingKind(form, kind.id, all),
  })),
  ...offered.map((one) => {
    const key = keyOfPluginClient({ id: one.pluginId, clientId: one.clientId });

    return {
      key,
      label: one.title,
      about: t("screens.adminArea.downloadClientDialog.aboutPluginClient", {
        plugin: one.pluginName,
      }),
      icon: DOWNLOAD_CLIENT_LOOKS.plugin.icon,
      colour: DOWNLOAD_CLIENT_LOOKS.plugin.colour,
      choose: (form: DownloadClientForm, all: readonly OfferedClient[]) => {
        const asPlugin = { ...form, ...choosingKind(form, "plugin", all) };

        return { ...asPlugin, ...choosingPluginClient(asPlugin, all, key) };
      },
    };
  }),
];

/**
 * Adds a download client, or changes one already kept. Adding one starts by asking which kind, the
 * way adding a library asks its type: qBittorrent, Transmission, SABnzbd, NZBGet, direct downloads,
 * or a client a plugin offers. From there it is set out over four tabs, a row to a setting, showing
 * only what that kind needs: where it is and how to log in to it — a login for most, an API key for
 * SABnzbd, nothing for a plugin's client or direct downloads, which need only the folder here their
 * finished files go into — then a category for each kind of library, a label in Transmission and a
 * folder for those that keep their files here, which marks what Valence sent and what it is for, so
 * nothing else in the client is ever listed or touched; where the client's downloads folder is as
 * Valence sees it, and which client is sent releases first; and last, when its downloads are given
 * up on. Each of those rules follows the Rules page until it is changed here, and only the rules a
 * client's downloads can trip are shown: a client that fetches anything but torrents is only ever
 * given up on for being too slow.
 *
 * It can be tried before it is saved, and trying a form with something wrong in it turns to the tab
 * that says what. A password or key is never shown back; leaving one empty when changing a client
 * keeps the one it has. It is only saved once it would go through, and when changing one, once
 * something has changed.
 *
 * It starts afresh each time it opens, so adding another never opens on the last one added, its
 * credentials included.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param client - The client being changed, or null to add one.
 * @param onClose - Called when it is dismissed.
 * @param onSaved - Called with the client as kept.
 */
const DownloadClientDialog = ({ isOpen, client, onClose, onSaved }: DownloadClientDialogProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const [shownFor, setShownFor] = useState(client);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [isChoosing, setIsChoosing] = useState(client === null);
  const [tab, setTab] = useState<DownloadClientTab>("connection");
  const [direction, setDirection] = useState(1);
  const [problem, setProblem] = useState<string | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const latestTry = useRef<object | null>(null);
  const [session, setSession] = useState(0);
  const sessionNow = useRef(session);

  useEffect(() => {
    sessionNow.current = session;
  }, [session]);
  const [verdict, setVerdict] = useState<TryVerdict>(null);
  const [version, setVersion] = useState<string | null>(null);

  const form = useZodForm(downloadClientFormSchema, formFor(client), async (draft) => {
    const { value, refusal } = await (client === null
      ? addDownloadClient(draft)
      : changeDownloadClient(client.id, draft));

    if (value === null) {
      return refusal?.message ?? t("common.thatCouldNotBeSaved");
    }

    worked(
      client === null
        ? t("common.addedName", { name: value.name })
        : t("common.savedName", { name: value.name }),
    );
    onSaved(value);
    onClose();

    return null;
  });
  const values = form.values;

  const isJustOpened = isOpen && !wasOpen;

  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
  }

  if (shownFor !== client || isJustOpened) {
    setShownFor(client);
    form.reset(formFor(client));
    setIsChoosing(client === null);
    setTab("connection");
    setDirection(1);
    setProblem(null);
    setVerdict(null);
    setIsTrying(false);
    setSession((was) => was + 1);
  }

  const contributions = useQuery(pluginQueries.contributions());
  const defaults = useQuery({ ...requestsQueries.giveUpRules(), enabled: isOpen }).data ?? null;
  const offered = contributions.data?.downloadClients ?? [];
  const choices = choicesOf(offered);
  const isSabnzbd = values.kind === "sabnzbd";
  const isPlugin = values.kind === "plugin";
  const keepsFilesHere = isPlugin || values.kind === "direct";
  const pluginChosen = values.plugin;
  const offeredNow =
    pluginChosen === null
      ? undefined
      : offered.find(
          (one) => one.pluginId === pluginChosen.id && one.clientId === pluginChosen.clientId,
        );
  const isOffMeanwhile =
    isPlugin && contributions.isSuccess && pluginChosen !== null && offeredNow === undefined;
  const chosen =
    choices.find(
      (one) =>
        one.key ===
        (isPlugin && pluginChosen !== null ? keyOfPluginClient(pluginChosen) : values.kind),
    ) ?? null;
  const isChanged = JSON.stringify(values) !== JSON.stringify(formFor(client));

  const change = (next: Partial<DownloadClientForm>) => {
    form.assign(next);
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

  const goTo = (next: DownloadClientTab) => {
    setDirection(DOWNLOAD_CLIENT_TABS.indexOf(next) > DOWNLOAD_CLIENT_TABS.indexOf(tab) ? 1 : -1);
    setTab(next);
  };

  const choose = (choice: ClientChoice) => {
    change(choice.choose(values, offered));
    setTab("connection");
    setDirection(1);
    setIsChoosing(false);
  };

  const back = () => {
    setDirection(-1);
    setIsChoosing(true);
    setVerdict(null);
    setProblem(null);
  };

  const tryIt = () => {
    const draft = form.check();

    if (draft === null) {
      const wrong = tabWithProblem(values);

      if (wrong !== null && wrong !== tab) {
        goTo(wrong);
      }

      return;
    }

    setIsTrying(true);
    setVerdict(null);
    setProblem(null);

    const thisTry = {};
    const isLatest = () => latestTry.current === thisTry && sessionNow.current === session;

    latestTry.current = thisTry;

    void tryDownloadClient(draft, client?.id)
      .then(({ value, refusal }) => {
        if (!isLatest()) {
          return;
        }

        setVerdict(value?.isWorking === true ? "working" : "failing");
        setVersion(value?.version ?? null);
        setProblem(
          value === null
            ? (refusal?.message ?? t("common.itCouldNotBeTried"))
            : value.isWorking
              ? null
              : (translateMessageIfAny(value.problem) ?? t("common.itDidNotAnswer")),
        );
      })
      .finally(() => {
        if (isLatest()) {
          setIsTrying(false);
        }
      });
  };

  const isWorking = isTrying || form.isSubmitting;

  const title = isChoosing
    ? t("common.addADownloadClient")
    : client === null
      ? t("screens.adminArea.indexerDialog.addName", {
          name: chosen?.label ?? t("common.client"),
        })
      : t("common.editName", { name: client.name });
  const secretDetail = (isKept: boolean, what: string) =>
    isKept
      ? t("screens.adminArea.downloadClientDialog.aWhatIsKeptTypeA", { what })
      : t("screens.adminArea.downloadClientDialog.leaveThisEmptyForAClient", { what });

  const tabLabels: Readonly<Record<DownloadClientTab, string>> = {
    connection: keepsFilesHere ? t("common.client") : t("common.connection"),
    categories:
      values.kind === "transmission"
        ? t("screens.adminArea.downloadClientDialog.labels")
        : keepsFilesHere
          ? t("screens.adminArea.folderBrowser.folders")
          : t("common.categories"),
    downloads: t("common.downloads"),
    rules: t("screens.adminArea.downloadsPanel.rules"),
  };

  const applying = giveUpRulesOf(values.kind, values.plugin);

  const waitRow = (rule: keyof typeof WAIT_RULES) => {
    const shown = WAIT_RULES[rule];

    return (
      <ListRow key={rule} title={shown.title} description={shown.description}>
        <WaitChoice
          label={shown.title}
          choices={shown.choices}
          value={values.giveUpRules[rule]}
          most={shown.most}
          {...(defaults === null ? {} : { leadWait: defaults[rule] })}
          lead={{
            id: FOLLOWS_THE_DEFAULT,
            label:
              defaults === null
                ? t("common.default")
                : t("screens.adminArea.downloadClientDialog.defaultValue", {
                    value: nameOfWait(defaults[rule], shown.choices),
                  }),
          }}
          onChange={(next) => {
            change({ giveUpRules: withOwnRule(values.giveUpRules, rule, next) });
          }}
        />
      </ListRow>
    );
  };

  const keepingName = (refuses: boolean) =>
    refuses ? t("common.removeIt") : t("screens.adminArea.downloadClientDialog.letItDownload");

  const filesRow = (
    <ListRow
      key="refusesUnknownFiles"
      title={t("screens.downloadsPanel.giveUpRulesList.nothingToImport")}
      description={t("screens.adminArea.downloadClientDialog.aTorrentWithNothingToImport")}
    >
      <SettingChoice
        label={t("screens.downloadsPanel.giveUpRulesList.nothingToImport")}
        options={[
          {
            id: FOLLOWS_THE_DEFAULT,
            label:
              defaults === null
                ? t("common.default")
                : t("screens.adminArea.downloadClientDialog.defaultValue", {
                    value: keepingName(defaults.refusesUnknownFiles),
                  }),
          },
          { id: "remove", label: keepingName(true) },
          { id: "keep", label: keepingName(false) },
        ]}
        selectedId={
          values.giveUpRules.refusesUnknownFiles === undefined
            ? FOLLOWS_THE_DEFAULT
            : values.giveUpRules.refusesUnknownFiles
              ? "remove"
              : "keep"
        }
        onSelect={(id) => {
          change({
            giveUpRules: withOwnRule(
              values.giveUpRules,
              "refusesUnknownFiles",
              id === FOLLOWS_THE_DEFAULT ? undefined : id === "remove",
            ),
          });
        }}
      />
    </ListRow>
  );

  const textRow = (
    key: "name" | "url" | "username" | "password" | "apiKey" | "remotePath" | "localPath",
    label: string,
    shape: {
      detail?: string;
      description?: ReactNode;
      type?: "url" | "password";
      placeholder?: string;
      autoComplete?: string;
      width?: string;
      isRequired?: boolean;
    },
  ) => (
    <ListRow
      title={label}
      {...(shape.detail === undefined
        ? {}
        : { info: <SettingInfo name={label} detail={shape.detail} /> })}
      {...(shape.description === undefined ? {} : { description: shape.description })}
    >
      <Field label={label} hideLabel className={shape.width ?? "w-56"} error={field(key).error}>
        <Input
          size="sm"
          {...field(key)}
          {...(shape.type === undefined ? {} : { type: shape.type })}
          {...(shape.placeholder === undefined ? {} : { placeholder: shape.placeholder })}
          {...(shape.autoComplete === undefined ? {} : { autoComplete: shape.autoComplete })}
          {...(shape.isRequired === true ? { required: true } : {})}
        />
      </Field>
    </ListRow>
  );

  const folderRow = textRow(
    "localPath",
    t("screens.adminArea.downloadClientDialog.whereItSavesDownloads"),
    {
      detail: isPlugin
        ? t("screens.adminArea.downloadClientDialog.whereAPluginsDownloadsAreCopied")
        : t("screens.adminArea.downloadClientDialog.whereTheRequestsServiceSavesWhat"),
      placeholder: "/downloads",
      isRequired: true,
    },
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
          if (isClientTab(next)) {
            goTo(next);
          }
        }}
      >
        <DialogHeader
          compact
          close
          closeLabel={t("common.close")}
          below={
            isChoosing ? null : (
              <TabList label={t("common.whatToChange")} look="underline" size="sm">
                {DOWNLOAD_CLIENT_TABS.map((id) => (
                  <Tab key={id} value={id}>
                    {tabLabels[id]}
                  </Tab>
                ))}
              </TabList>
            )
          }
        >
          <div className="flex items-center gap-3">
            {isChoosing || chosen === null ? null : (
              <IconTile of={chosen.icon} colour={chosen.colour} />
            )}
            <div className="flex min-w-0 flex-col">
              <DialogTitle>{title}</DialogTitle>
              <DialogSubtitle>
                {isChoosing || chosen === null
                  ? t("screens.adminArea.downloadClientDialog.valenceHandsTorrentsToQBittorrentOr")
                  : chosen.about}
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
                  key={isChoosing ? "choosing" : tab}
                  custom={direction}
                  variants={stepSlide(prefersReducedMotion)}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={revealTransition(prefersReducedMotion)}
                  className="flex flex-col gap-4"
                >
                  {isChoosing ? (
                    <div
                      role="group"
                      aria-label={t("screens.adminArea.downloadClientDialog.whatToAdd")}
                      className="flex flex-col gap-1"
                    >
                      {choices.map((one) => (
                        <ChoiceRow
                          key={one.key}
                          label={one.label}
                          about={one.about}
                          lead={<IconTile of={one.icon} colour={one.colour} />}
                          onChoose={() => {
                            choose(one);
                          }}
                        />
                      ))}
                    </div>
                  ) : null}

                  {!isChoosing && tab === "connection" ? (
                    <>
                      <List>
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

                        {textRow("name", t("common.name"), {
                          placeholder: chosen?.label ?? "",
                          isRequired: true,
                        })}

                        {isPlugin ? (
                          <ListRow title={t("common.plugin")}>
                            <span className="text-sm text-muted">
                              {offeredNow?.pluginName ?? pluginChosen?.id ?? ""}
                            </span>
                          </ListRow>
                        ) : null}

                        {keepsFilesHere
                          ? folderRow
                          : textRow("url", t("common.address"), {
                              detail: t(
                                "screens.adminArea.downloadClientDialog.whereTheRequestsServiceReachesIt",
                              ),
                              type: "url",
                              placeholder:
                                CLIENT_KINDS.find((one) => one.id === values.kind)?.address ?? "",
                              width: "w-64",
                              isRequired: true,
                            })}

                        {keepsFilesHere ? null : isSabnzbd ? (
                          textRow("apiKey", t("common.aPIKey"), {
                            description: t(
                              "screens.adminArea.downloadClientDialog.valueItIsUnderConfigGeneral",
                              { value: secretDetail(client?.hasApiKey === true, "key") },
                            ),
                            type: "password",
                            autoComplete: "off",
                          })
                        ) : (
                          <>
                            {textRow("username", t("common.username"), { autoComplete: "off" })}
                            {textRow("password", t("common.password"), {
                              description: secretDetail(client?.hasPassword === true, "password"),
                              type: "password",
                              autoComplete: "new-password",
                            })}
                          </>
                        )}
                      </List>

                      {isOffMeanwhile ? (
                        <p role="alert" className="text-sm text-error">
                          {t("screens.adminArea.downloadClientDialog.noPluginThatIsOnOffers")}
                        </p>
                      ) : null}
                    </>
                  ) : null}

                  {!isChoosing && tab === "categories" ? (
                    <>
                      <p className="text-sm text-muted">
                        {values.kind === "transmission"
                          ? t("screens.adminArea.downloadClientDialog.theLabelValencePutsOnWhat")
                          : keepsFilesHere
                            ? t(
                                "screens.adminArea.downloadClientDialog.theFolderEachLibraryTypeGoesInto",
                              )
                            : t(
                                "screens.adminArea.downloadClientDialog.whereValenceFilesWhatItSends",
                              )}
                      </p>

                      <List>
                        {DOWNLOAD_CATEGORY_KINDS.map((libraryKind) => (
                          <ListRow
                            key={libraryKind}
                            title={LIBRARY_KIND_NAMES[libraryKind].label}
                            icon={LIBRARY_KIND_NAMES[libraryKind].icon}
                          >
                            <Field
                              label={LIBRARY_KIND_NAMES[libraryKind].label}
                              hideLabel
                              className="w-56"
                            >
                              <Input
                                size="sm"
                                value={values.categories[libraryKind]}
                                onValueChange={(category) => {
                                  change({
                                    categories: { ...values.categories, [libraryKind]: category },
                                  });
                                }}
                                required
                              />
                            </Field>
                          </ListRow>
                        ))}
                      </List>
                    </>
                  ) : null}

                  {!isChoosing && tab === "downloads" ? (
                    <List>
                      {keepsFilesHere ? null : (
                        <>
                          {textRow(
                            "remotePath",
                            t("screens.adminArea.downloadClientDialog.asTheClientSeesIt"),
                            {
                              detail: t(
                                "screens.adminArea.downloadClientDialog.onlyWhereTheClientAndValence",
                              ),
                              placeholder: "/downloads",
                            },
                          )}
                          {textRow(
                            "localPath",
                            t("screens.adminArea.downloadClientDialog.asValenceSeesIt"),
                            { placeholder: "/downloads" },
                          )}
                        </>
                      )}

                      <ListRow
                        title={t("common.priority")}
                        info={
                          <SettingInfo
                            name={t("common.priority")}
                            detail={t(
                              "screens.adminArea.downloadClientDialog.theLowestIsSentReleasesFirst",
                            )}
                          />
                        }
                      >
                        <Field
                          label={t("common.priority")}
                          hideLabel
                          className="w-28"
                          error={field("priority").error}
                        >
                          <Input size="sm" type="number" min={1} max={50} {...field("priority")} />
                        </Field>
                      </ListRow>
                    </List>
                  ) : null}

                  {!isChoosing && tab === "rules" ? (
                    <>
                      <p className="text-sm text-muted">
                        {t("screens.adminArea.downloadClientDialog.eachRuleFollowsTheRulesPage")}
                        {applying.includes("stalledMinutes")
                          ? ""
                          : ` ${t("screens.adminArea.downloadClientDialog.onlyATorrentCanStall")}`}
                      </p>

                      <List>
                        {applying.map((rule) =>
                          rule === "refusesUnknownFiles" ? filesRow : waitRow(rule),
                        )}
                      </List>
                    </>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </AnimatedHeight>

            <p role="status" className="sr-only">
              {verdict !== "working"
                ? ""
                : version === null
                  ? t("screens.adminArea.downloadClientDialog.itAnsweredAndIsWorking")
                  : t("screens.adminArea.downloadClientDialog.itAnsweredAndIsVersion", {
                      version,
                    })}
            </p>
          </DialogContent>

          <AnimatePresence initial={false}>
            {isChoosing ? null : (
              <motion.div
                key="footer"
                className="shrink-0 overflow-hidden"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={revealTransition(prefersReducedMotion)}
              >
                <DialogFooter
                  note={problem ?? form.problem ?? form.errorOf("categories") ?? undefined}
                  {...(client === null
                    ? {
                        dismiss: {
                          label: t("common.back"),
                          onChoose: back,
                          disabled: isWorking,
                        },
                      }
                    : {})}
                  confirm={{
                    label:
                      client === null
                        ? t("screens.adminArea.downloadClientDialog.addClient")
                        : t("common.save"),
                    submit: true,
                    loading: form.isSubmitting,
                    disabled:
                      isTrying ||
                      isOffMeanwhile ||
                      !form.isValid ||
                      (client !== null && !isChanged),
                  }}
                >
                  <TryItButton
                    isTrying={isTrying}
                    verdict={verdict}
                    isDisabled={isWorking}
                    onTry={tryIt}
                  />
                </DialogFooter>
              </motion.div>
            )}
          </AnimatePresence>
        </Form>
      </Tabs>
    </Dialog>
  );
};

DownloadClientDialog.displayName = "DownloadClientDialog";

export { DownloadClientDialog };
