import { sayAgainIfAny } from '@ValenceI18n/sayAgainIfAny';
import { notify } from '@ValenceUI/notify';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Globe as GlobeIcon, Plug as PlugIcon, X as XIcon } from '@keyline-icons/react/fill';
import { AnimatedHeight } from '@ValenceUI/AnimatedHeight';
import { stepSlide } from '@ValenceUI/animations/stepSlide';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { TabRow } from '@ValenceUI/TabRow';
import { Tabs } from '@ValenceUI/Tabs';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { Form } from '@ValenceUI/Form';
import { indexerFormSchema } from './indexerFormSchema';
import { useQuery } from '@tanstack/react-query';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { FormField } from '@ValenceUI/FormField';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { TextField } from '@ValenceUI/TextField';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { LibraryUseList } from '@ValenceScreens/components/AdminArea/components/LibraryUseList/LibraryUseList';
import { addIndexer, changeIndexer, tryIndexer } from '@ValenceClient/requests/fetchIndexers';
import { TryItButton } from '@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton';
import { DefinitionSettingsFields } from './components/DefinitionSettingsFields/DefinitionSettingsFields';
import { CategoryPicker } from './components/CategoryPicker/CategoryPicker';
import { formFor } from './readIndexerForm';
import type { IndexerCategory, IndexerTest } from '@ValenceContracts/schemas/Indexer';
import type { IndexerForm } from './readIndexerForm';
import type { IndexerDialogProps } from './IndexerDialog.types';
import type { TryVerdict } from '@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton.types';
import { say } from '@ValenceI18n/say';

const CUSTOM_URL = 'custom';

const KEEPING: readonly { id: IndexerForm['removesWhenDone']; label: string }[] = [
  { id: 'tracker', label: say('screens.adminArea.indexerDialog.followTheTracker') },
  { id: 'always', label: say('screens.adminArea.indexerDialog.alwaysDelete') },
  { id: 'never', label: say('screens.adminArea.indexerDialog.neverDelete') },
];

const KINDS = [
  { id: 'torznab', label: say('common.torznab') },
  { id: 'newznab', label: say('common.newznab') },
  { id: 'opds', label: say('screens.adminArea.indexerDialog.oPDS') },
  { id: 'annas', label: say('screens.adminArea.indexerDialog.annasArchive') },
] as const;

const TABS = ['site', 'searching', 'downloads'] as const;

const INDEXER_FORM_KEYS = [
  'kind',
  'name',
  'url',
  'apiKey',
  'priority',
  'requestsPerMinute',
  'timeoutSeconds',
  'isEnabled',
  'categories',
  'definitionId',
  'settings',
  'removesWhenDone',
  'seedSeconds',
  'seedRatio',
  'libraryIds',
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
  const [tab, setTab] = useState<(typeof TABS)[number]>('site');
  const [direction, setDirection] = useState(1);
  const [isCustomUrl, setIsCustomUrl] = useState(false);
  const prefersReducedMotion = useReducedMotionConfig();

  const isSite = kindShown === 'cardigann';
  const detail = useQuery(requestsQueries.definition(isSite && isOpen ? definitionId : null));
  const libraries = useQuery({ ...libraryQueries.all(), enabled: isOpen });
  const asking = (libraries.data ?? []).filter((library) => library.takesRequests);
  const definition = detail.data ?? null;
  const fallbackUrl = definition?.links[0] ?? '';
  const schema = useMemo(
    () =>
      indexerFormSchema(
        fallbackUrl,
        Object.fromEntries(
          (definition?.settings ?? [])
            .filter((setting) => setting.kind !== 'info' && setting.default !== null)
            .map((setting) => [setting.name, setting.default ?? '']),
        ),
      ),
    [fallbackUrl, definition],
  );

  const form = useZodForm(schema, formFor(indexer, start), async (draft) => {
    const { apiKey, ...rest } = draft;
    const { value, refusal } = await (indexer === null
      ? addIndexer(draft)
      : changeIndexer(indexer.id, apiKey === '' ? rest : draft));

    if (value === null) {
      return refusal?.message ?? say('common.thatCouldNotBeSaved');
    }

    notify.worked(
      indexer === null
        ? say('common.addedName', { name: value.name })
        : say('common.savedName', { name: value.name }),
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
    setTab('site');
    setDirection(1);
    setTried(null);
    setVerdict(null);
    setProblem(null);
    setIsCustomUrl(false);
  }

  const url = values.url === '' && definition !== null ? (definition.links[0] ?? '') : values.url;
  const isOwnUrl =
    isCustomUrl || (definition !== null && url !== '' && !definition.links.includes(url));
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
    form.set('settings', { ...values.settings, [name]: value });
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
          setVerdict('failing');
          setProblem(refusal?.message ?? say('common.itCouldNotBeTried'));

          return;
        }

        if (value.captcha !== null) {
          setProblem(null);

          return;
        }

        setVerdict(value.isWorking ? 'working' : 'failing');
        setProblem(
          value.isWorking ? null : (sayAgainIfAny(value.problem) ?? say('common.itDidNotAnswer')),
        );
        form.update('settings', (settings) => ({ ...settings, CAPTCHA: '' }));
      })
      .finally(() => {
        setIsTrying(false);
      });
  };

  const isWorking = isTrying || form.isSubmitting;

  const title =
    indexer !== null
      ? say('common.editName', { name: indexer.name })
      : start?.kind === 'cardigann'
        ? say('screens.adminArea.indexerDialog.addName', { name: start.name })
        : say('common.addAnIndexer');

  const isChanged = JSON.stringify(values) !== JSON.stringify(formFor(indexer, start));

  const enabledRow = (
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
  );

  const nameRow = (
    <SettingRow title={say('common.name')}>
      <TextField
        label={say('common.name')}
        isLabelHidden
        size="sm"
        className="w-56"
        {...field('name')}
        placeholder={say('screens.adminArea.indexerDialog.myIndexer')}
        required
      />
    </SettingRow>
  );

  return (
    <DialogCompanion label={title} isOpen={isOpen} onClose={onClose}>
      <Tabs
        value={tab}
        onValueChange={(next) => {
          const chosen = TABS.find((one) => one === next) ?? 'site';

          setDirection(TABS.indexOf(chosen) > TABS.indexOf(tab) ? 1 : -1);
          setTab(chosen);
        }}
      >
        <DialogTitle
          size="compact"
          className="border-b-0 pb-0"
          title={title}
          detail={
            isSite
              ? (definition?.description ??
                say('screens.adminArea.indexerDialog.readingWhatThisSiteNeeds2'))
              : say('screens.adminArea.indexerDialog.anyTorznabOrNewznabIndexerA')
          }
          icon={<IconTile of={isSite ? GlobeIcon : PlugIcon} colour={null} />}
          below={
            <TabRow
              tone="underlined"
              size="sm"
              label={say('common.whatToChange')}
              groups={[
                {
                  items: [
                    {
                      id: 'site',
                      label: isSite ? say('common.site') : say('common.connection'),
                    },
                    { id: 'searching', label: say('common.searching') },
                    {
                      id: 'downloads',
                      label: say('screens.adminArea.indexerDialog.afterDownloading'),
                    },
                  ],
                },
              ]}
              value={tab}
              className="-mx-5 px-5"
            />
          }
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
                  key={tab}
                  custom={direction}
                  variants={stepSlide(prefersReducedMotion)}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={revealTransition(prefersReducedMotion)}
                  className="flex flex-col gap-5"
                >
                  {tab === 'site' ? (
                    isSite ? (
                      detail.isPending ? (
                        <>
                          <SettingList>
                            {enabledRow}
                            {nameRow}
                          </SettingList>
                          <Spinner
                            isCentered
                            label={say('screens.adminArea.indexerDialog.readingWhatThisSiteNeeds')}
                            size="sm"
                          />
                        </>
                      ) : definition === null ? (
                        <>
                          <SettingList>
                            {enabledRow}
                            {nameRow}
                          </SettingList>
                          <p role="alert" className="text-sm text-danger">
                            {say('screens.adminArea.indexerDialog.thisSitesDefinitionIsNoLonger')}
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
                          <SettingRow
                            title={say('common.address')}
                            info={
                              <SettingInfo
                                name={say('common.address')}
                                detail={say(
                                  'screens.adminArea.indexerDialog.whichOfTheSitesAddressesTo',
                                )}
                              />
                            }
                          >
                            <SettingChoice
                              label={say('common.address')}
                              options={[
                                ...definition.links.map((link) => ({ id: link, label: link })),
                                {
                                  id: CUSTOM_URL,
                                  label: say('screens.adminArea.indexerDialog.customAddress'),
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
                          </SettingRow>
                          {isOwnUrl ? (
                            <SettingRow
                              title={say('screens.adminArea.indexerDialog.customAddress')}
                              description={say(
                                'screens.adminArea.indexerDialog.theSitesAddressWhenItIsNotListed',
                              )}
                            >
                              <TextField
                                label={say('screens.adminArea.indexerDialog.customAddress')}
                                isLabelHidden
                                size="sm"
                                className="w-56"
                                type="url"
                                value={values.url}
                                onValueChange={(next) => {
                                  change({ url: next });
                                }}
                                placeholder={definition.links[0] ?? ''}
                                autoComplete="off"
                              />
                            </SettingRow>
                          ) : null}
                        </DefinitionSettingsFields>
                      )
                    ) : (
                      <>
                        <SettingList>
                          {enabledRow}
                          {nameRow}
                          <SettingRow
                            title={say('common.kind')}
                            info={
                              <SettingInfo
                                name={say('common.kind')}
                                detail={say(
                                  'screens.adminArea.indexerDialog.torznabForTorrentsNewznabForUsenet',
                                )}
                              />
                            }
                          >
                            <SettingChoice
                              label={say('common.kind')}
                              options={KINDS}
                              selectedId={values.kind}
                              onSelect={(next) => {
                                const kind = KINDS.find((one) => one.id === next)?.id;

                                if (kind !== undefined) {
                                  change({ kind });
                                }
                              }}
                            />
                          </SettingRow>
                        </SettingList>

                        <TextField
                          label={say('common.address')}
                          type="url"
                          value={values.url}
                          onValueChange={(next) => {
                            change({ url: next });
                          }}
                          placeholder={
                            values.kind === 'opds'
                              ? 'https://www.gutenberg.org/ebooks.opds/'
                              : values.kind === 'annas'
                                ? 'https://annas-archive.gd/'
                                : 'http://jackett:9117/api/v2.0/indexers/all/results/torznab/'
                          }
                          description={
                            values.kind === 'opds'
                              ? say('screens.adminArea.indexerDialog.theCataloguesOPDSFeed')
                              : values.kind === 'annas'
                                ? say('screens.adminArea.indexerDialog.theAddressOfAnAnnasArchive')
                                : say('screens.adminArea.indexerDialog.theIndexersSiteOrTheTorznab')
                          }
                          required
                        />

                        {values.kind === 'opds' ? null : (
                          <TextField
                            label={
                              values.kind === 'annas'
                                ? say('screens.adminArea.indexerDialog.accountKey')
                                : say('common.aPIKey')
                            }
                            type="password"
                            {...field('apiKey')}
                            description={
                              indexer?.hasApiKey === true
                                ? say('screens.adminArea.indexerDialog.aKeyIsKeptTypeA')
                                : values.kind === 'annas'
                                  ? say('screens.adminArea.indexerDialog.theSecretKeyOnYourAnnas')
                                  : say(
                                      'screens.adminArea.indexerDialog.leaveThisEmptyForAnIndexer',
                                    )
                            }
                            autoComplete="off"
                          />
                        )}
                      </>
                    )
                  ) : null}

                  {tab === 'site' && tried?.captcha !== null && tried?.captcha !== undefined ? (
                    <FormField
                      label={say('screens.adminArea.indexerDialog.captcha')}
                      description={say(
                        'screens.adminArea.indexerDialog.typeTheCharactersInThePicture',
                      )}
                    >
                      <div className="flex flex-col items-start gap-2">
                        <img
                          src={tried.captcha.image}
                          alt={say('screens.adminArea.indexerDialog.theCharactersToType')}
                          className="rounded border border-[var(--surface-line)]"
                        />
                        <TextField
                          label={say('screens.adminArea.indexerDialog.charactersInThePicture')}
                          isLabelHidden
                          value={
                            typeof values.settings['CAPTCHA'] === 'string'
                              ? values.settings['CAPTCHA']
                              : ''
                          }
                          onValueChange={(next) => {
                            setSetting('CAPTCHA', next);
                          }}
                          autoComplete="off"
                        />
                      </div>
                    </FormField>
                  ) : null}

                  {tab === 'searching' ? (
                    <>
                      <SettingList>
                        <SettingRow
                          title={say('common.priority')}
                          info={
                            <SettingInfo
                              name={say('common.priority')}
                              detail={say('screens.adminArea.indexerDialog.n1IsSearchedFirst')}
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
                        <SettingRow
                          title={say('screens.adminArea.indexerDialog.searchesPerMinute')}
                          info={
                            <SettingInfo
                              name={say('screens.adminArea.indexerDialog.searchesPerMinute')}
                              detail={say('screens.adminArea.indexerDialog.leaveEmptyForNoLimit')}
                            />
                          }
                        >
                          <TextField
                            label={say('screens.adminArea.indexerDialog.searchesPerMinute')}
                            isLabelHidden
                            size="sm"
                            className="w-28"
                            type="number"
                            min={1}
                            max={600}
                            {...field('requestsPerMinute')}
                            placeholder={say('common.noLimit')}
                          />
                        </SettingRow>
                        <SettingRow
                          title={say('screens.adminArea.indexerDialog.timeoutSeconds')}
                          info={
                            <SettingInfo
                              name={say('screens.adminArea.indexerDialog.timeoutSeconds')}
                              detail={say('screens.adminArea.indexerDialog.howLongToWaitForAn')}
                            />
                          }
                        >
                          <TextField
                            label={say('screens.adminArea.indexerDialog.timeoutSeconds')}
                            isLabelHidden
                            size="sm"
                            className="w-28"
                            type="number"
                            min={5}
                            max={120}
                            {...field('timeoutSeconds')}
                          />
                        </SettingRow>

                        {categories.length === 0 ? null : (
                          <CategoryPicker
                            categories={categories}
                            chosen={values.categories}
                            onChange={(next) => {
                              form.set('categories', next);
                            }}
                          />
                        )}

                        {asking.length === 0 ? null : (
                          <div className="flex flex-col">
                            <SettingRow
                              title={say('common.usedFor')}
                              info={
                                <SettingInfo
                                  name={say('common.usedFor')}
                                  detail={say(
                                    'screens.adminArea.indexerDialog.searchItOnlyForWhatIsAsked',
                                  )}
                                />
                              }
                            >
                              <span className="text-sm text-text-muted tabular-nums">
                                {values.libraryIds.length === 0
                                  ? say('common.everyLibrary2')
                                  : say('common.doneOfTotal', {
                                      done: values.libraryIds.length.toString(),
                                      total: asking.length.toString(),
                                    })}
                              </span>
                            </SettingRow>

                            <LibraryUseList
                              libraries={asking}
                              chosen={values.libraryIds}
                              onChange={(next) => {
                                change({ libraryIds: next });
                              }}
                            />
                          </div>
                        )}
                      </SettingList>
                    </>
                  ) : null}

                  {tab === 'downloads' ? (
                    <SettingList>
                      <SettingRow
                        title={say('screens.adminArea.indexerDialog.whenADownloadIsDone')}
                        info={
                          <SettingInfo
                            name={say('screens.adminArea.indexerDialog.whenADownloadIsDone')}
                            detail={say(
                              'screens.adminArea.indexerDialog.publicTrackersDefaultToDeletingThe',
                            )}
                          />
                        }
                      >
                        <SettingChoice
                          label={say('screens.adminArea.indexerDialog.whenADownloadIsDone')}
                          options={KEEPING}
                          selectedId={values.removesWhenDone}
                          onSelect={(next) => {
                            const chosen = KEEPING.find((one) => one.id === next)?.id;

                            if (chosen !== undefined) {
                              change({ removesWhenDone: chosen });
                            }
                          }}
                        />
                      </SettingRow>

                      {values.removesWhenDone === 'never' ? null : (
                        <>
                          <SettingRow
                            title={say('screens.adminArea.indexerDialog.seedTimeSeconds')}
                            info={
                              <SettingInfo
                                name={say('screens.adminArea.indexerDialog.seedTimeSeconds')}
                                detail={say(
                                  'screens.adminArea.indexerDialog.keepsSeedingUntilThisOrThe',
                                )}
                              />
                            }
                          >
                            <TextField
                              label={say('screens.adminArea.indexerDialog.seedTimeSeconds')}
                              isLabelHidden
                              size="sm"
                              className="w-56"
                              type="number"
                              min={0}
                              {...field('seedSeconds')}
                              placeholder={say(
                                'screens.adminArea.indexerDialog.whatTheTrackerAsks',
                              )}
                            />
                          </SettingRow>
                          <SettingRow
                            title={say('screens.adminArea.indexerDialog.seedRatio')}
                            info={
                              <SettingInfo
                                name={say('screens.adminArea.indexerDialog.seedRatio')}
                                detail={say(
                                  'screens.adminArea.indexerDialog.keepsSeedingUntilThisOrThe',
                                )}
                              />
                            }
                          >
                            <TextField
                              label={say('screens.adminArea.indexerDialog.seedRatio')}
                              isLabelHidden
                              size="sm"
                              className="w-56"
                              type="number"
                              min={0}
                              {...field('seedRatio')}
                              placeholder={say(
                                'screens.adminArea.indexerDialog.whatTheTrackerAsks',
                              )}
                            />
                          </SettingRow>
                        </>
                      )}
                    </SettingList>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </AnimatedHeight>

            <p role="status" className="sr-only">
              {verdict === 'working' && tried !== null
                ? (tried.capabilities?.modes ?? []).length === 0
                  ? say('screens.adminArea.indexerDialog.itAnsweredAndCanSearchByWords')
                  : say('screens.adminArea.indexerDialog.itAnsweredAndCanSearchValue', {
                      value: (tried.capabilities?.modes ?? []).map((one) => one.mode).join(', '),
                    })
                : ''}
            </p>
          </DialogContent>

          <DialogFooter
            note={problem ?? form.problem}
            {...(onBack === undefined
              ? {}
              : { dismiss: { label: say('common.back'), onChoose: onBack } })}
            confirm={{
              label:
                indexer === null
                  ? say('screens.adminArea.indexerDialog.addIndexer')
                  : say('common.save'),
              isSubmit: true,
              isLoading: form.isSubmitting,
              isDisabled:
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
    </DialogCompanion>
  );
};

IndexerDialog.displayName = 'IndexerDialog';

export { IndexerDialog };
