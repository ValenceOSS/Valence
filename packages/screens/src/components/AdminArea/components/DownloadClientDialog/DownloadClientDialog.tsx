import { sayAgainIfAny } from '@ValenceI18n/sayAgainIfAny';
import { notify } from '@ValenceUI/notify';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { X as XIcon } from '@keyline-icons/react/fill';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { AnimatedHeight } from '@ValenceUI/AnimatedHeight';
import { stepSlide } from '@ValenceUI/animations/stepSlide';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { Button } from '@ValenceUI/Button';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Form } from '@ValenceUI/Form';
import { Icon } from '@ValenceUI/Icon';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { TabRow } from '@ValenceUI/TabRow';
import { Tabs } from '@ValenceUI/Tabs';
import { TextField } from '@ValenceUI/TextField';
import {
  addDownloadClient,
  changeDownloadClient,
  tryDownloadClient,
} from '@ValenceClient/requests/fetchDownloadClients';
import { DOWNLOAD_CATEGORY_KINDS } from '@ValenceContracts/schemas/DownloadClient';
import { ChoiceRow } from '@ValenceScreens/components/ChoiceRow/ChoiceRow';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { LIBRARY_KIND_NAMES } from '@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES';
import { TryItButton } from '@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton';
import { downloadClientFormSchema } from './downloadClientFormSchema';
import { CLIENT_KIND_ABOUT } from './CLIENT_KIND_ABOUT';
import { DOWNLOAD_CLIENT_LOOKS } from '@ValenceScreens/components/AdminArea/DOWNLOAD_CLIENT_LOOKS';
import { DOWNLOAD_CLIENT_TABS } from './DOWNLOAD_CLIENT_TABS';
import { tabWithProblem } from './tabWithProblem';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import { metadataWaitChoices } from '@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/metadataWaitChoices';
import { slowWaitChoices } from '@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/slowWaitChoices';
import { stalledWaitChoices } from '@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/stalledWaitChoices';
import { giveUpRulesOf } from './giveUpRulesOf';
import { withOwnRule } from './withOwnRule';
import {
  CLIENT_KINDS,
  choosingKind,
  choosingPluginClient,
  formFor,
  keyOfPluginClient,
} from './readDownloadClientForm';
import type { ReactNode } from 'react';
import type { BrandMarkName } from '@ValenceUI/BrandGlyph.types';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import type { TryVerdict } from '@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton.types';
import type { DownloadClientForm, OfferedClient } from './readDownloadClientForm';
import type { DownloadClientTab } from './DOWNLOAD_CLIENT_TABS';
import type { DownloadClientDialogProps } from './DownloadClientDialog.types';
import { say } from '@ValenceI18n/say';

const WAIT_RULES = {
  metadataMinutes: {
    title: say('screens.downloadsPanel.giveUpRulesList.missingMetadata'),
    description: say('screens.downloadsPanel.giveUpRulesList.aMagnetThatNeverLearnsWhat'),
    choices: metadataWaitChoices,
    unit: 'minutes',
  },
  stalledHours: {
    title: say('common.stalled'),
    description: say('screens.downloadsPanel.giveUpRulesList.itStartedButNobodyIsSending'),
    choices: stalledWaitChoices,
    unit: 'hours',
  },
  slowDays: {
    title: say('screens.downloadsPanel.giveUpRulesList.tooSlow'),
    description: say('screens.downloadsPanel.giveUpRulesList.atTheRateItHasAveraged'),
    choices: slowWaitChoices,
    unit: 'days',
  },
} as const;

const FOLLOWS_THE_DEFAULT = 'default';

const NEVER = 'never';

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
      about: say('screens.adminArea.downloadClientDialog.aboutPluginClient', {
        plugin: one.pluginName,
      }),
      icon: DOWNLOAD_CLIENT_LOOKS.plugin.icon,
      colour: DOWNLOAD_CLIENT_LOOKS.plugin.colour,
      choose: (form: DownloadClientForm, all: readonly OfferedClient[]) => {
        const asPlugin = { ...form, ...choosingKind(form, 'plugin', all) };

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
  const [tab, setTab] = useState<DownloadClientTab>('connection');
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
      return refusal?.message ?? say('common.thatCouldNotBeSaved');
    }

    notify.worked(
      client === null
        ? say('common.addedName', { name: value.name })
        : say('common.savedName', { name: value.name }),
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
    setTab('connection');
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
  const isSabnzbd = values.kind === 'sabnzbd';
  const isPlugin = values.kind === 'plugin';
  const keepsFilesHere = isPlugin || values.kind === 'direct';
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
    setTab('connection');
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

        setVerdict(value?.isWorking === true ? 'working' : 'failing');
        setVersion(value?.version ?? null);
        setProblem(
          value === null
            ? (refusal?.message ?? say('common.itCouldNotBeTried'))
            : value.isWorking
              ? null
              : (sayAgainIfAny(value.problem) ?? say('common.itDidNotAnswer')),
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
    ? say('common.addADownloadClient')
    : client === null
      ? say('screens.adminArea.indexerDialog.addName', {
          name: chosen?.label ?? say('common.client'),
        })
      : say('common.editName', { name: client.name });
  const secretDetail = (isKept: boolean, what: string) =>
    isKept
      ? say('screens.adminArea.downloadClientDialog.aWhatIsKeptTypeA', { what })
      : say('screens.adminArea.downloadClientDialog.leaveThisEmptyForAClient', { what });

  const tabLabels: Readonly<Record<DownloadClientTab, string>> = {
    connection: keepsFilesHere ? say('common.client') : say('common.connection'),
    categories:
      values.kind === 'transmission'
        ? say('screens.adminArea.downloadClientDialog.labels')
        : keepsFilesHere
          ? say('screens.adminArea.folderBrowser.folders')
          : say('common.categories'),
    downloads: say('common.downloads'),
    rules: say('screens.adminArea.downloadsPanel.rules'),
  };

  const applying = giveUpRulesOf(values.kind, values.plugin);

  const waitRow = (rule: keyof typeof WAIT_RULES) => {
    const shown = WAIT_RULES[rule];
    const own = values.giveUpRules[rule];
    const idOf = (wait: number | null) => (wait === null ? NEVER : String(wait));
    const nameOf = (wait: number | null) =>
      shown.choices.find((choice) => choice.id === idOf(wait))?.label ??
      `${String(wait)} ${shown.unit}`;

    return (
      <SettingRow key={rule} title={shown.title} description={shown.description}>
        <SettingChoice
          label={shown.title}
          options={[
            {
              id: FOLLOWS_THE_DEFAULT,
              label:
                defaults === null
                  ? say('common.default')
                  : say('screens.adminArea.downloadClientDialog.defaultValue', {
                      value: nameOf(defaults[rule]),
                    }),
            },
            ...shown.choices,
          ]}
          selectedId={own === undefined ? FOLLOWS_THE_DEFAULT : idOf(own)}
          onSelect={(id) => {
            change({
              giveUpRules: withOwnRule(
                values.giveUpRules,
                rule,
                id === FOLLOWS_THE_DEFAULT ? undefined : id === NEVER ? null : Number(id),
              ),
            });
          }}
        />
      </SettingRow>
    );
  };

  const keepingName = (refuses: boolean) =>
    refuses ? say('common.removeIt') : say('screens.adminArea.downloadClientDialog.letItDownload');

  const filesRow = (
    <SettingRow
      key="refusesUnknownFiles"
      title={say('screens.downloadsPanel.giveUpRulesList.nothingToImport')}
      description={say('screens.adminArea.downloadClientDialog.aTorrentWithNothingToImport')}
    >
      <SettingChoice
        label={say('screens.downloadsPanel.giveUpRulesList.nothingToImport')}
        options={[
          {
            id: FOLLOWS_THE_DEFAULT,
            label:
              defaults === null
                ? say('common.default')
                : say('screens.adminArea.downloadClientDialog.defaultValue', {
                    value: keepingName(defaults.refusesUnknownFiles),
                  }),
          },
          { id: 'remove', label: keepingName(true) },
          { id: 'keep', label: keepingName(false) },
        ]}
        selectedId={
          values.giveUpRules.refusesUnknownFiles === undefined
            ? FOLLOWS_THE_DEFAULT
            : values.giveUpRules.refusesUnknownFiles
              ? 'remove'
              : 'keep'
        }
        onSelect={(id) => {
          change({
            giveUpRules: withOwnRule(
              values.giveUpRules,
              'refusesUnknownFiles',
              id === FOLLOWS_THE_DEFAULT ? undefined : id === 'remove',
            ),
          });
        }}
      />
    </SettingRow>
  );

  const textRow = (
    key: 'name' | 'url' | 'username' | 'password' | 'apiKey' | 'remotePath' | 'localPath',
    label: string,
    shape: {
      detail?: string;
      description?: ReactNode;
      type?: 'url' | 'password';
      placeholder?: string;
      autoComplete?: string;
      width?: string;
      isRequired?: boolean;
    },
  ) => (
    <SettingRow
      title={label}
      {...(shape.detail === undefined
        ? {}
        : { info: <SettingInfo name={label} detail={shape.detail} /> })}
      {...(shape.description === undefined ? {} : { description: shape.description })}
    >
      <TextField
        label={label}
        isLabelHidden
        size="sm"
        className={shape.width ?? 'w-56'}
        {...field(key)}
        {...(shape.type === undefined ? {} : { type: shape.type })}
        {...(shape.placeholder === undefined ? {} : { placeholder: shape.placeholder })}
        {...(shape.autoComplete === undefined ? {} : { autoComplete: shape.autoComplete })}
        {...(shape.isRequired === true ? { required: true } : {})}
      />
    </SettingRow>
  );

  const folderRow = textRow(
    'localPath',
    say('screens.adminArea.downloadClientDialog.whereItSavesDownloads'),
    {
      detail: isPlugin
        ? say('screens.adminArea.downloadClientDialog.whereAPluginsDownloadsAreCopied')
        : say('screens.adminArea.downloadClientDialog.whereTheRequestsServiceSavesWhat'),
      placeholder: '/downloads',
      isRequired: true,
    },
  );

  return (
    <DialogCompanion label={title} isOpen={isOpen} onClose={onClose}>
      <Tabs
        value={tab}
        onValueChange={(next) => {
          if (isClientTab(next)) {
            goTo(next);
          }
        }}
      >
        <DialogTitle
          size="compact"
          className={isChoosing ? '' : 'border-b-0 pb-0'}
          title={title}
          detail={
            isChoosing || chosen === null
              ? say('screens.adminArea.downloadClientDialog.valenceHandsTorrentsToQBittorrentOr')
              : chosen.about
          }
          {...(isChoosing || chosen === null
            ? {}
            : { icon: <IconTile of={chosen.icon} colour={chosen.colour} /> })}
          {...(isChoosing
            ? {}
            : {
                below: (
                  <TabRow
                    tone="underlined"
                    size="sm"
                    label={say('common.whatToChange')}
                    value={tab}
                    groups={[
                      { items: DOWNLOAD_CLIENT_TABS.map((id) => ({ id, label: tabLabels[id] })) },
                    ]}
                    className="-mx-5 px-5"
                  />
                ),
              })}
        >
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            label={say('common.close')}
            onClick={onClose}
          >
            <Icon of={XIcon} size={16} />
          </Button>
        </DialogTitle>

        <Form label={title} onSubmit={form.submit} isDialog>
          <DialogContent>
            <AnimatedHeight>
              <AnimatePresence mode="popLayout" custom={direction} initial={false}>
                <motion.div
                  key={isChoosing ? 'choosing' : tab}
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
                      aria-label={say('screens.adminArea.downloadClientDialog.whatToAdd')}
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

                  {!isChoosing && tab === 'connection' ? (
                    <>
                      <SettingList>
                        <SettingRow title={say('common.enabled')}>
                          <Switch
                            label={say('common.enabled')}
                            isLabelHidden
                            isOn={values.isEnabled}
                            onToggle={() => {
                              change({ isEnabled: !values.isEnabled });
                            }}
                          />
                        </SettingRow>

                        {textRow('name', say('common.name'), {
                          placeholder: chosen?.label ?? '',
                          isRequired: true,
                        })}

                        {isPlugin ? (
                          <SettingRow title={say('common.plugin')}>
                            <span className="text-sm text-text-muted">
                              {offeredNow?.pluginName ?? pluginChosen?.id ?? ''}
                            </span>
                          </SettingRow>
                        ) : null}

                        {keepsFilesHere
                          ? folderRow
                          : textRow('url', say('common.address'), {
                              detail: say(
                                'screens.adminArea.downloadClientDialog.whereTheRequestsServiceReachesIt',
                              ),
                              type: 'url',
                              placeholder:
                                CLIENT_KINDS.find((one) => one.id === values.kind)?.address ?? '',
                              width: 'w-64',
                              isRequired: true,
                            })}

                        {keepsFilesHere ? null : isSabnzbd ? (
                          textRow('apiKey', say('common.aPIKey'), {
                            description: say(
                              'screens.adminArea.downloadClientDialog.valueItIsUnderConfigGeneral',
                              { value: secretDetail(client?.hasApiKey === true, 'key') },
                            ),
                            type: 'password',
                            autoComplete: 'off',
                          })
                        ) : (
                          <>
                            {textRow('username', say('common.username'), { autoComplete: 'off' })}
                            {textRow('password', say('common.password'), {
                              description: secretDetail(client?.hasPassword === true, 'password'),
                              type: 'password',
                              autoComplete: 'new-password',
                            })}
                          </>
                        )}
                      </SettingList>

                      {isOffMeanwhile ? (
                        <p role="alert" className="text-sm text-danger">
                          {say('screens.adminArea.downloadClientDialog.noPluginThatIsOnOffers')}
                        </p>
                      ) : null}
                    </>
                  ) : null}

                  {!isChoosing && tab === 'categories' ? (
                    <>
                      <p className="text-sm text-text-muted">
                        {values.kind === 'transmission'
                          ? say('screens.adminArea.downloadClientDialog.theLabelValencePutsOnWhat')
                          : keepsFilesHere
                            ? say(
                                'screens.adminArea.downloadClientDialog.theFolderEachLibraryTypeGoesInto',
                              )
                            : say(
                                'screens.adminArea.downloadClientDialog.whereValenceFilesWhatItSends',
                              )}
                      </p>

                      <SettingList>
                        {DOWNLOAD_CATEGORY_KINDS.map((libraryKind) => (
                          <SettingRow
                            key={libraryKind}
                            title={LIBRARY_KIND_NAMES[libraryKind].label}
                            icon={<Icon of={LIBRARY_KIND_NAMES[libraryKind].icon} size={16} />}
                          >
                            <TextField
                              label={LIBRARY_KIND_NAMES[libraryKind].label}
                              isLabelHidden
                              size="sm"
                              className="w-56"
                              value={values.categories[libraryKind]}
                              onValueChange={(category) => {
                                change({
                                  categories: { ...values.categories, [libraryKind]: category },
                                });
                              }}
                              required
                            />
                          </SettingRow>
                        ))}
                      </SettingList>
                    </>
                  ) : null}

                  {!isChoosing && tab === 'downloads' ? (
                    <SettingList>
                      {keepsFilesHere ? null : (
                        <>
                          {textRow(
                            'remotePath',
                            say('screens.adminArea.downloadClientDialog.asTheClientSeesIt'),
                            {
                              detail: say(
                                'screens.adminArea.downloadClientDialog.onlyWhereTheClientAndValence',
                              ),
                              placeholder: '/downloads',
                            },
                          )}
                          {textRow(
                            'localPath',
                            say('screens.adminArea.downloadClientDialog.asValenceSeesIt'),
                            { placeholder: '/downloads' },
                          )}
                        </>
                      )}

                      <SettingRow
                        title={say('common.priority')}
                        info={
                          <SettingInfo
                            name={say('common.priority')}
                            detail={say(
                              'screens.adminArea.downloadClientDialog.theLowestIsSentReleasesFirst',
                            )}
                          />
                        }
                      >
                        <TextField
                          label={say('common.priority')}
                          isLabelHidden
                          size="sm"
                          className="w-28"
                          type="number"
                          min={1}
                          max={50}
                          {...field('priority')}
                        />
                      </SettingRow>
                    </SettingList>
                  ) : null}

                  {!isChoosing && tab === 'rules' ? (
                    <>
                      <p className="text-sm text-text-muted">
                        {say('screens.adminArea.downloadClientDialog.eachRuleFollowsTheRulesPage')}
                        {applying.includes('stalledHours')
                          ? ''
                          : ` ${say('screens.adminArea.downloadClientDialog.onlyATorrentCanStall')}`}
                      </p>

                      <SettingList>
                        {applying.map((rule) =>
                          rule === 'refusesUnknownFiles' ? filesRow : waitRow(rule),
                        )}
                      </SettingList>
                    </>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </AnimatedHeight>

            <p role="status" className="sr-only">
              {verdict !== 'working'
                ? ''
                : version === null
                  ? say('screens.adminArea.downloadClientDialog.itAnsweredAndIsWorking')
                  : say('screens.adminArea.downloadClientDialog.itAnsweredAndIsVersion', {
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
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={revealTransition(prefersReducedMotion)}
              >
                <DialogFooter
                  note={problem ?? form.problem ?? form.errorOf('categories') ?? null}
                  {...(client === null
                    ? {
                        dismiss: {
                          label: say('common.back'),
                          onChoose: back,
                          isDisabled: isWorking,
                        },
                      }
                    : {})}
                  confirm={{
                    label:
                      client === null
                        ? say('screens.adminArea.downloadClientDialog.addClient')
                        : say('common.save'),
                    isSubmit: true,
                    isLoading: form.isSubmitting,
                    isDisabled:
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
    </DialogCompanion>
  );
};

DownloadClientDialog.displayName = 'DownloadClientDialog';

export { DownloadClientDialog };
