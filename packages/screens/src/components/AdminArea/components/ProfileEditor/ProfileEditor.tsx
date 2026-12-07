import { isVideoKind } from '@ValenceContracts/functions/isVideoKind';
import { accountHandleOf } from '@ValenceClient/accounts/accountHandleOf';
import { notify } from '@ValenceUI/notify';
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import {
  ChevronRight as ChevronRightIcon,
  ShieldUser as ShieldUserIcon,
  Users as UsersIcon,
  X as XIcon,
} from '@keyline-icons/react/fill';
import { AnimatedHeight } from '@ValenceUI/AnimatedHeight';
import { stepSlide } from '@ValenceUI/animations/stepSlide';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { SwitchList } from '@ValenceScreens/components/AdminArea/components/SwitchList/SwitchList';
import { LibraryUseList } from '@ValenceScreens/components/AdminArea/components/LibraryUseList/LibraryUseList';
import { AccountFace } from '@ValenceScreens/components/AdminArea/components/AccountFace/AccountFace';
import { LIBRARY_KIND_NAMES } from '@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES';
import { ADMINISTRATOR } from '@ValenceContracts/schemas/Permission';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { Form } from '@ValenceUI/Form';
import { profileFormSchema } from './profileFormSchema';
import { useQuery } from '@tanstack/react-query';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { ANIME_AUDIO_POLICIES } from '@ValenceContracts/schemas/AnimeAudioPolicy';
import { ANIME_AUDIO_NAMES } from '@ValenceClient/requests/ANIME_AUDIO_NAMES';
import { Switch } from '@ValenceUI/Switch';
import { TabRow } from '@ValenceUI/TabRow';
import { Tabs } from '@ValenceUI/Tabs';
import { TextField } from '@ValenceUI/TextField';
import { MUSIC_QUALITIES } from '@ValenceContracts/schemas/ParsedRelease';
import { LANGUAGE_NAMES } from '@ValenceCore/functions/describeTrack';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { addProfile, changeProfile } from '@ValenceClient/requests/fetchProfiles';
import { QualitySizes } from '@ValenceScreens/components/AdminArea/components/ProfileEditor/components/QualitySizes/QualitySizes';
import { RankedChoices } from '@ValenceScreens/components/AdminArea/components/RankedChoices/RankedChoices';
import { QUALITY_NAMES } from '@ValenceScreens/components/AdminArea/QUALITY_NAMES';
import { formFor } from './readProfileForm';
import type { ProfileKind, ReleaseWait } from '@ValenceContracts/schemas/QualityProfile';
import type { ProfileTab } from './readProfileForm';
import type { ProfileEditorProps } from './ProfileEditor.types';
import { say } from '@ValenceI18n/say';
import { nameVideoQuality } from '@ValenceScreens/components/AdminArea/nameVideoQuality';
import { VIDEO_QUALITY_IDS } from '@ValenceContracts/schemas/QualityProfile';
import { CustomFormats } from '@ValenceScreens/components/AdminArea/components/ProfileEditor/components/CustomFormats/CustomFormats';

const TABS: readonly { id: ProfileTab; label: string }[] = [
  { id: 'quality', label: say('common.quality') },
  { id: 'matching', label: say('screens.adminArea.profileEditor.matching') },
  { id: 'access', label: say('common.access') },
];

/**
 * Whether a tab name is one of this dialog's.
 *
 * @param value - What the tabs said.
 * @returns Whether it names a tab.
 */
const isProfileTab = (value: string): value is ProfileTab => TABS.some((tab) => tab.id === value);

const KINDS: readonly { id: ProfileKind; label: string }[] = [
  { id: 'video', label: say('common.filmsAndSeries') },
  { id: 'music', label: say('common.music') },
];

const LANGUAGES: readonly { id: string; label: string }[] = Object.entries(LANGUAGE_NAMES)
  .map(([id, label]) => ({ id, label }))
  .toSorted((left, right) => left.label.localeCompare(right.label));

const WAITS: readonly { id: ReleaseWait; label: string; note: string }[] = [
  {
    id: 'cinemas',
    label: say('common.inCinemas'),
    note: say('screens.adminArea.profileEditor.fromTheDayItOpensInCinemas'),
  },
  {
    id: 'digital',
    label: say('screens.adminArea.profileEditor.digitally'),
    note: say('screens.adminArea.profileEditor.onceItCanBeBoughtOrStreamed'),
  },
  {
    id: 'physical',
    label: say('common.onDisc'),
    note: say('screens.adminArea.profileEditor.onceItIsOutOnBluRayOrDvd'),
  },
];

/**
 * Names each value the way the form shows it.
 *
 * @param values - The values.
 * @returns The options.
 */
const optionsOf = <Value extends keyof typeof QUALITY_NAMES>(values: readonly Value[]) =>
  values.map((id) => ({ id, label: QUALITY_NAMES[id] }));

const VIDEO_QUALITY_OPTIONS = VIDEO_QUALITY_IDS.map((id) => ({ id, label: nameVideoQuality(id) }));

const ANY = 'any';

const WHO = [
  { id: 'anyone', label: say('common.anybody') },
  { id: 'some', label: say('screens.adminArea.profileEditor.onlySomeRolesAndPeople') },
];

/**
 * The options of a choice that can also be left to whatever is best, with that first.
 *
 * @param options - What can be chosen.
 * @param anything - What leaving it is called.
 * @returns The options, leaving it first.
 */
const anyOr = (options: readonly { id: string; label: string }[], anything: string) => [
  { id: ANY, label: anything },
  ...options,
];

/**
 * The dialog for adding a quality profile, or changing one already kept, set out over three tabs —
 * what it takes, how it matches, and who it is for — a row to a setting, with what each does a press
 * away beside its name. For films and series: which qualities may be taken, best first, how large a
 * release of each quality may be an hour, and whether a film is held until it is out digitally or
 * on disc; for music, which formats, and how large an album. Words can be preferred, required or
 * banned, a language can be preferred, anime can be fetched with subtitles, dubbed or in dual audio,
 * it can say whether to upgrade later and up to what, who may ask with it, and which libraries it is
 * for.
 *
 * Adding one starts by asking what it is for, films and series or music, the way adding a library
 * asks its type, and goes on to the tabs from there, with a way back to the choice. It starts afresh
 * each time it opens, so adding another never opens on the last one added.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param profile - The profile being changed, or null to add one.
 * @param onClose - Called when the dialog is dismissed.
 * @param onSaved - Called with the profile as kept.
 */
const ProfileEditor = ({ isOpen, profile, onClose, onSaved }: ProfileEditorProps) => {
  const libraries = useQuery(libraryQueries.all());
  const profiles = useQuery(requestsQueries.profiles());
  const roles = useQuery(adminQueries.roles());
  const accounts = useQuery(adminQueries.accounts());
  const prefersReducedMotion = useReducedMotionConfig();
  const [shownFor, setShownFor] = useState(profile);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [tab, setTab] = useState<ProfileTab>('quality');
  const [isChoosing, setIsChoosing] = useState(profile === null);
  const [direction, setDirection] = useState(1);
  const [isForSome, setIsForSome] = useState(
    formFor(profile).roleIds.length > 0 || formFor(profile).accountIds.length > 0,
  );

  const form = useZodForm(profileFormSchema, formFor(profile), async (draft) => {
    const { value, refusal } = await (profile === null
      ? addProfile(draft)
      : changeProfile(profile.id, draft));

    if (value === null) {
      return refusal?.message ?? say('common.thatCouldNotBeSaved');
    }

    notify.worked(
      profile === null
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

  if (shownFor !== profile || isJustOpened) {
    const opened = formFor(profile);

    setShownFor(profile);
    form.reset(opened);
    setTab('quality');
    setIsChoosing(profile === null);
    setDirection(1);
    setIsForSome(opened.roleIds.length > 0 || opened.accountIds.length > 0);
  }

  const change = form.assign;

  const isVideo = values.kind === 'video';
  const forKind = (libraries.data ?? []).filter((library) =>
    isVideo ? isVideoKind(library.kind) : library.kind === 'music',
  );
  const isChanged = JSON.stringify(values) !== JSON.stringify(formFor(profile));
  const others = (profiles.data ?? []).filter(
    (one) => one.id !== profile?.id && one.kind === values.kind,
  );
  const holdsDefault = others.find((one) => one.isDefault);
  const holdsFallback = others.find((one) => one.isFallback);

  const goTo = (next: ProfileTab) => {
    setDirection(
      TABS.findIndex((one) => one.id === next) > TABS.findIndex((one) => one.id === tab) ? 1 : -1,
    );
    setTab(next);
  };

  const title = profile === null ? say('common.addMediaProfile') : profile.name;
  const look = isVideo ? LIBRARY_KIND_NAMES.movies : LIBRARY_KIND_NAMES.music;

  const textRow = (
    key:
      | 'preferredWords'
      | 'requiredWords'
      | 'bannedWords'
      | 'minFormatScore'
      | 'upgradeUntilFormatScore'
      | 'smallestMb'
      | 'largestMb',
    label: string,
    detail: string,
    shape: { type?: 'number'; min?: number; placeholder?: string; width: string },
  ) => (
    <SettingRow title={label} info={<SettingInfo name={label} detail={detail} />}>
      <TextField
        label={label}
        isLabelHidden
        size="sm"
        className={shape.width}
        {...form.text(key)}
        {...(shape.type === undefined ? {} : { type: shape.type })}
        {...(shape.min === undefined ? {} : { min: shape.min })}
        {...(shape.placeholder === undefined ? {} : { placeholder: shape.placeholder })}
      />
    </SettingRow>
  );

  return (
    <Dialog label={title} isOpen={isOpen} onClose={onClose}>
      <Tabs
        value={tab}
        onValueChange={(next) => {
          if (isProfileTab(next)) {
            goTo(next);
          }
        }}
      >
        <DialogTitle
          size="compact"
          className={isChoosing ? '' : 'border-b-0 pb-0'}
          title={title}
          detail={say('screens.adminArea.profileEditor.everyReleaseASearchFindsIs')}
          {...(isChoosing ? {} : { icon: <IconTile of={look.icon} colour={look.colour} /> })}
          {...(isChoosing
            ? {}
            : {
                below: (
                  <TabRow
                    label={say('screens.adminArea.profileEditor.whichPartOfTheProfileTo')}
                    tone="underlined"
                    size="sm"
                    value={tab}
                    groups={[{ items: TABS.map(({ id, label }) => ({ id, label })) }]}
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
                >
                  {isChoosing ? (
                    <div
                      role="group"
                      aria-label={say('screens.adminArea.profileEditor.whatToAdd')}
                      className="flex flex-col gap-1"
                    >
                      {KINDS.map((one) => {
                        const shown =
                          one.id === 'video' ? LIBRARY_KIND_NAMES.movies : LIBRARY_KIND_NAMES.music;

                        return (
                          <Button
                            key={one.id}
                            variant="row"
                            size="none"
                            label={one.label}
                            className="items-center gap-3.5 px-3 py-3"
                            onClick={() => {
                              change({ kind: one.id, libraryIds: [] });
                              setDirection(1);
                              setIsChoosing(false);
                            }}
                          >
                            <IconTile of={shown.icon} colour={shown.colour} />
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-sm font-medium text-text">{one.label}</span>
                              <span className="text-xs text-text-muted">
                                {one.id === 'video'
                                  ? say('screens.adminArea.profileEditor.aboutVideoProfile')
                                  : say('screens.adminArea.profileEditor.aboutMusicProfile')}
                              </span>
                            </span>
                            <Icon
                              of={ChevronRightIcon}
                              size={15}
                              tone="muted"
                              className="shrink-0"
                            />
                          </Button>
                        );
                      })}
                    </div>
                  ) : null}

                  {!isChoosing && tab === 'quality' ? (
                    <SettingList>
                      <SettingRow title={say('common.name')}>
                        <TextField
                          label={say('common.name')}
                          isLabelHidden
                          size="sm"
                          className="w-56"
                          {...form.text('name')}
                          placeholder={
                            isVideo
                              ? say('screens.adminArea.profileEditor.hD')
                              : say('common.lossless')
                          }
                          required
                        />
                      </SettingRow>

                      {profile === null ? null : (
                        <SettingRow title={say('screens.adminArea.profileEditor.for')}>
                          <SettingChoice
                            label={say('screens.adminArea.profileEditor.for')}
                            options={KINDS}
                            selectedId={values.kind}
                            onSelect={(next) => {
                              const kind = KINDS.find((one) => one.id === next)?.id;

                              if (kind !== undefined) {
                                change({ kind, libraryIds: [] });
                              }
                            }}
                          />
                        </SettingRow>
                      )}

                      {isVideo ? (
                        <RankedChoices
                          label={say('screens.adminArea.profileEditor.qualities')}
                          detail={`${say('screens.adminArea.profileEditor.tickWhatMayBeTakenBest')}\n\n${say('screens.adminArea.profileEditor.releasesThatDoNotSayTheirSource')}`}
                          options={VIDEO_QUALITY_OPTIONS}
                          chosen={values.qualities}
                          onChange={(qualities) => {
                            change({ qualities });
                          }}
                        />
                      ) : (
                        <RankedChoices
                          label={say('screens.adminArea.profileEditor.formats')}
                          detail={say('screens.adminArea.profileEditor.tickWhatMayBeTakenBest')}
                          options={optionsOf(MUSIC_QUALITIES)}
                          chosen={values.musicQualities}
                          onChange={(musicQualities) => {
                            change({ musicQualities });
                          }}
                        />
                      )}

                      {isVideo ? (
                        <QualitySizes
                          label={say('screens.adminArea.profileEditor.sizes')}
                          detail={say('screens.adminArea.profileEditor.howLargeAReleaseOfEach')}
                          qualities={values.qualities}
                          sizes={values.sizes}
                          onChange={(sizes) => {
                            change({ sizes });
                          }}
                        />
                      ) : (
                        <>
                          {textRow(
                            'smallestMb',
                            say('screens.adminArea.profileEditor.smallestMBAnAlbum'),
                            say('screens.adminArea.profileEditor.howLargeAnAlbumMayBe'),
                            {
                              type: 'number',
                              min: 0,
                              placeholder: say('common.noLimit'),
                              width: 'w-36',
                            },
                          )}
                          {textRow(
                            'largestMb',
                            say('screens.adminArea.profileEditor.largestMBAnAlbum'),
                            say('screens.adminArea.profileEditor.howLargeAnAlbumMayBe'),
                            {
                              type: 'number',
                              min: 1,
                              placeholder: say('common.noLimit'),
                              width: 'w-36',
                            },
                          )}
                        </>
                      )}
                    </SettingList>
                  ) : null}

                  {!isChoosing && tab === 'matching' ? (
                    <SettingList>
                      {isVideo ? (
                        <SettingRow
                          title={say('screens.adminArea.profileEditor.searchFilmsOnceTheyAreOut')}
                          info={
                            <SettingInfo
                              name={say(
                                'screens.adminArea.profileEditor.searchFilmsOnceTheyAreOut',
                              )}
                              detail={WAITS.map((one) => `${one.label}: ${one.note}`).join('\n')}
                            />
                          }
                        >
                          <SettingChoice
                            label={say('screens.adminArea.profileEditor.searchFilmsOnceTheyAreOut')}
                            options={WAITS}
                            selectedId={values.releaseWait}
                            onSelect={(next) => {
                              const releaseWait = WAITS.find((one) => one.id === next)?.id;

                              if (releaseWait !== undefined) {
                                change({ releaseWait });
                              }
                            }}
                          />
                        </SettingRow>
                      ) : null}

                      {textRow(
                        'preferredWords',
                        say('screens.adminArea.profileEditor.preferredWords'),
                        say('screens.adminArea.profileEditor.eachOneAReleaseHasAdds'),
                        { width: 'w-64' },
                      )}
                      {textRow(
                        'requiredWords',
                        say('screens.adminArea.profileEditor.requiredWords'),
                        say('screens.adminArea.profileEditor.aReleaseNeedsAtLeastOne'),
                        { width: 'w-64' },
                      )}
                      {textRow(
                        'bannedWords',
                        say('screens.adminArea.profileEditor.bannedWords'),
                        say('screens.adminArea.profileEditor.aReleaseWithAnyIsRefused'),
                        { width: 'w-64' },
                      )}

                      <CustomFormats
                        label={say('screens.profileEditor.customFormats.customFormats')}
                        detail={say('screens.profileEditor.customFormats.eachFormatAddsItsScore')}
                        formats={values.formats}
                        onChange={(formats) => {
                          change({ formats });
                        }}
                      />

                      {textRow(
                        'minFormatScore',
                        say('screens.profileEditor.customFormats.leastFormatScore'),
                        say('screens.profileEditor.customFormats.releasesUnderItAreRefused'),
                        { type: 'number', width: 'w-28' },
                      )}

                      <SettingRow
                        title={say('screens.adminArea.profileEditor.upgradeToABetterReleaseLater')}
                      >
                        <Switch
                          label={say(
                            'screens.adminArea.profileEditor.upgradeToABetterReleaseLater',
                          )}
                          isLabelHidden
                          isOn={values.isUpgrading}
                          onToggle={() => {
                            change({ isUpgrading: !values.isUpgrading });
                          }}
                        />
                      </SettingRow>

                      {!values.isUpgrading ? null : isVideo ? (
                        <>
                          <SettingRow
                            title={say('screens.adminArea.profileEditor.untilTheQualityIs')}
                          >
                            <SettingChoice
                              label={say('screens.adminArea.profileEditor.untilTheQualityIs')}
                              options={anyOr(
                                values.qualities.map((id) => ({ id, label: nameVideoQuality(id) })),
                                say('screens.adminArea.profileEditor.theBestThereIs'),
                              )}
                              selectedId={values.cutoff ?? ANY}
                              onSelect={(next) => {
                                change({
                                  cutoff: values.qualities.find((id) => id === next) ?? null,
                                });
                              }}
                            />
                          </SettingRow>
                          {textRow(
                            'upgradeUntilFormatScore',
                            say('screens.profileEditor.customFormats.untilTheFormatScoreIs'),
                            say('screens.profileEditor.customFormats.eachFormatAddsItsScore'),
                            {
                              type: 'number',
                              placeholder: say(
                                'screens.profileEditor.customFormats.anyFormatScore',
                              ),
                              width: 'w-40',
                            },
                          )}
                        </>
                      ) : (
                        <SettingRow title={say('screens.adminArea.profileEditor.untilTheFormatIs')}>
                          <SettingChoice
                            label={say('screens.adminArea.profileEditor.untilTheFormatIs')}
                            options={anyOr(
                              optionsOf(values.musicQualities),
                              say('screens.adminArea.profileEditor.theBestThereIs'),
                            )}
                            selectedId={values.upgradeUntilMusicQuality ?? ANY}
                            onSelect={(next) => {
                              change({
                                upgradeUntilMusicQuality:
                                  values.musicQualities.find((id) => id === next) ?? null,
                              });
                            }}
                          />
                        </SettingRow>
                      )}

                      <SettingRow
                        title={say('screens.adminArea.profileEditor.preferredLanguage')}
                        info={
                          <SettingInfo
                            name={say('screens.adminArea.profileEditor.preferredLanguage')}
                            detail={say(
                              'screens.adminArea.profileEditor.prefersReleasesThatSayTheyAre',
                            )}
                          />
                        }
                      >
                        <SettingChoice
                          label={say('screens.adminArea.profileEditor.preferredLanguage')}
                          options={anyOr(
                            LANGUAGES,
                            say('screens.adminArea.profileEditor.useTheLibrarysLanguage'),
                          )}
                          selectedId={values.preferredLanguage ?? ANY}
                          onSelect={(next) => {
                            change({
                              preferredLanguage:
                                LANGUAGES.find((one) => one.id === next)?.id ?? null,
                            });
                          }}
                        />
                      </SettingRow>

                      {isVideo ? (
                        <SettingRow
                          title={say('screens.adminArea.profileEditor.animeSpeech')}
                          info={
                            <SettingInfo
                              name={say('screens.adminArea.profileEditor.animeSpeech')}
                              detail={say('screens.adminArea.profileEditor.howAnimeIsFetchedWhen')}
                            />
                          }
                        >
                          <SettingChoice
                            label={say('screens.adminArea.profileEditor.animeSpeech')}
                            options={ANIME_AUDIO_POLICIES.map((policy) => ({
                              id: policy,
                              label: ANIME_AUDIO_NAMES[policy],
                            }))}
                            selectedId={values.animeAudio}
                            onSelect={(next) => {
                              change({
                                animeAudio:
                                  ANIME_AUDIO_POLICIES.find((policy) => policy === next) ??
                                  'subbed',
                              });
                            }}
                          />
                        </SettingRow>
                      ) : null}
                    </SettingList>
                  ) : null}

                  {!isChoosing && tab === 'access' ? (
                    <SettingList>
                      <SettingRow
                        title={say('screens.adminArea.profileEditor.alwaysUseThisProfile')}
                        info={
                          <SettingInfo
                            name={say('screens.adminArea.profileEditor.alwaysUseThisProfile')}
                            detail={`${
                              isVideo
                                ? say(
                                    'screens.adminArea.profileEditor.everyFilmAndSeriesRequestUsesThis',
                                  )
                                : say('screens.adminArea.profileEditor.everyMusicRequestUsesThis')
                            }\n\n${say('screens.adminArea.profileEditor.leaveOffToLetPeoplePick')}`}
                          />
                        }
                        {...(holdsDefault === undefined || values.isDefault
                          ? {}
                          : {
                              description: say('screens.adminArea.profileEditor.nameHasThisNow', {
                                name: holdsDefault.name,
                              }),
                            })}
                      >
                        <Switch
                          label={say('screens.adminArea.profileEditor.alwaysUseThisProfile')}
                          isLabelHidden
                          isOn={values.isDefault}
                          onToggle={() => {
                            change({ isDefault: !values.isDefault });
                          }}
                        />
                      </SettingRow>

                      {values.isDefault ? null : (
                        <SettingRow
                          title={say('screens.adminArea.profileEditor.useWhenNoQualityIsChosen')}
                          info={
                            <SettingInfo
                              name={say('screens.adminArea.profileEditor.useWhenNoQualityIsChosen')}
                              detail={
                                isVideo
                                  ? say(
                                      'screens.adminArea.profileEditor.videoRequestsThatChooseNoQuality',
                                    )
                                  : say(
                                      'screens.adminArea.profileEditor.musicRequestsThatChooseNoQuality',
                                    )
                              }
                            />
                          }
                          {...(holdsFallback === undefined || values.isFallback
                            ? {}
                            : {
                                description: say('screens.adminArea.profileEditor.nameHasThisNow', {
                                  name: holdsFallback.name,
                                }),
                              })}
                        >
                          <Switch
                            label={say('screens.adminArea.profileEditor.useWhenNoQualityIsChosen')}
                            isLabelHidden
                            isOn={values.isFallback}
                            onToggle={() => {
                              change({ isFallback: !values.isFallback });
                            }}
                          />
                        </SettingRow>
                      )}

                      {values.isDefault ? null : (
                        <div className="flex flex-col">
                          <SettingRow
                            title={say('common.whoCanUseIt')}
                            info={
                              <SettingInfo
                                name={say('common.whoCanUseIt')}
                                detail={say(
                                  'screens.adminArea.profileEditor.leaveBothEmptyAndAnyoneCan',
                                )}
                              />
                            }
                          >
                            <SettingChoice
                              label={say('common.whoCanUseIt')}
                              options={WHO}
                              selectedId={isForSome ? 'some' : 'anyone'}
                              onSelect={(next) => {
                                setIsForSome(next === 'some');

                                if (next !== 'some') {
                                  change({ roleIds: [], accountIds: [] });
                                }
                              }}
                            />
                          </SettingRow>

                          {isForSome ? (
                            <>
                              <SwitchList
                                label={say('common.roles')}
                                items={(roles.data?.roles ?? []).map((role) => ({
                                  id: role.id,
                                  name: role.name,
                                  face: (
                                    <IconTile
                                      of={
                                        role.permissions.includes(ADMINISTRATOR)
                                          ? ShieldUserIcon
                                          : UsersIcon
                                      }
                                      colour={role.color}
                                    />
                                  ),
                                }))}
                                isOn={(id) => values.roleIds.includes(id)}
                                onToggle={(id) => {
                                  change({
                                    roleIds: values.roleIds.includes(id)
                                      ? values.roleIds.filter((one) => one !== id)
                                      : [...values.roleIds, id],
                                  });
                                }}
                              />
                              <SwitchList
                                label={say('common.people')}
                                items={(accounts.data ?? []).map((account) => ({
                                  id: account.id,
                                  name: account.name,
                                  detail: accountHandleOf(account),
                                  face: <AccountFace account={account} />,
                                }))}
                                isOn={(id) => values.accountIds.includes(id)}
                                onToggle={(id) => {
                                  change({
                                    accountIds: values.accountIds.includes(id)
                                      ? values.accountIds.filter((one) => one !== id)
                                      : [...values.accountIds, id],
                                  });
                                }}
                              />
                            </>
                          ) : null}
                        </div>
                      )}

                      <div className="flex flex-col">
                        <SettingRow
                          title={say('common.usedFor')}
                          info={
                            <SettingInfo
                              name={say('common.usedFor')}
                              detail={say(
                                'screens.adminArea.profileEditor.whichLibrariesOfferThisProfileWhen',
                              )}
                            />
                          }
                        >
                          <span className="text-sm text-text-muted tabular-nums">
                            {forKind.length === 0
                              ? isVideo
                                ? say(
                                    'screens.adminArea.profileEditor.thereAreNoFilmOrSeriesLibraries',
                                  )
                                : say('screens.adminArea.profileEditor.thereAreNoMusicLibraries')
                              : values.libraryIds.length === 0
                                ? say('common.everyLibrary2')
                                : say('common.doneOfTotal', {
                                    done: values.libraryIds.length.toString(),
                                    total: forKind.length.toString(),
                                  })}
                          </span>
                        </SettingRow>

                        {forKind.length === 0 ? null : (
                          <LibraryUseList
                            libraries={forKind}
                            chosen={values.libraryIds}
                            onChange={(libraryIds) => {
                              change({ libraryIds });
                            }}
                          />
                        )}
                      </div>
                    </SettingList>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </AnimatedHeight>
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
                  {...(profile === null
                    ? {
                        dismiss: {
                          label: say('common.back'),
                          onChoose: () => {
                            setDirection(-1);
                            setIsChoosing(true);
                          },
                        },
                      }
                    : {})}
                  note={
                    form.problem ??
                    form.errorOf('qualities') ??
                    form.errorOf('musicQualities') ??
                    form.errorOf('formats') ??
                    form.errorOf('sizes') ??
                    null
                  }
                  confirm={{
                    label:
                      profile === null
                        ? say('screens.adminArea.profileEditor.addProfile')
                        : say('common.save'),
                    isSubmit: true,
                    isLoading: form.isSubmitting,
                    isDisabled: !form.isValid || (profile !== null && !isChanged),
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </Form>
      </Tabs>
    </Dialog>
  );
};

ProfileEditor.displayName = 'ProfileEditor';

export { ProfileEditor };
