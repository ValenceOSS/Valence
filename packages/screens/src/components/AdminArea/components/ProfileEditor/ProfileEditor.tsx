import { isVideoKind } from "@ValenceContracts/functions/isVideoKind";
import { accountHandleOf } from "@ValenceClient/accounts/accountHandleOf";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { ShieldUser as ShieldUserIcon, Users as UsersIcon } from "@keyline-icons/react/fill";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { SwitchList } from "@ValenceScreens/components/AdminArea/components/SwitchList/SwitchList";
import { LibraryUseList } from "@ValenceScreens/components/AdminArea/components/LibraryUseList/LibraryUseList";
import { AccountFace } from "@ValenceScreens/components/AdminArea/components/AccountFace/AccountFace";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { ADMINISTRATOR } from "@ValenceContracts/schemas/Permission";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { profileFormSchema } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/profileFormSchema";
import { useQuery } from "@tanstack/react-query";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ANIME_AUDIO_POLICIES } from "@ValenceContracts/schemas/AnimeAudioPolicy";
import { ANIME_AUDIO_NAMES } from "@ValenceClient/requests/ANIME_AUDIO_NAMES";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { MUSIC_QUALITIES } from "@ValenceContracts/schemas/ParsedRelease";
import { LANGUAGE_NAMES } from "@ValenceCore/functions/describeTrack";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { addProfile, changeProfile } from "@ValenceClient/requests/fetchProfiles";
import { QualitySizes } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/components/QualitySizes/QualitySizes";
import { RankedChoices } from "@ValenceScreens/components/AdminArea/components/RankedChoices/RankedChoices";
import { QUALITY_NAMES } from "@ValenceScreens/components/AdminArea/QUALITY_NAMES";
import { formFor } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/readProfileForm";
import { ChoiceRow } from "@ValenceScreens/components/ChoiceRow/ChoiceRow";
import type { ProfileKind, ReleaseWait } from "@ValenceContracts/schemas/QualityProfile";
import type { ProfileTab } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/readProfileForm";
import type { ProfileEditorProps } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/ProfileEditor.types";
import { t } from "@ValenceI18n/t";
import { nameVideoQuality } from "@ValenceScreens/components/AdminArea/nameVideoQuality";
import { VIDEO_QUALITY_IDS } from "@ValenceContracts/schemas/QualityProfile";
import { CustomFormats } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/components/CustomFormats/CustomFormats";

const TABS: readonly { id: ProfileTab; label: string }[] = [
  { id: "quality", label: t("common.quality") },
  { id: "matching", label: t("screens.adminArea.profileEditor.matching") },
  { id: "access", label: t("common.access") },
];

/**
 * Whether a tab name is one of this dialog's.
 *
 * @param value - What the tabs said.
 * @returns Whether it names a tab.
 */
const isProfileTab = (value: string): value is ProfileTab => TABS.some((tab) => tab.id === value);

const KINDS: readonly { id: ProfileKind; label: string }[] = [
  { id: "video", label: t("common.filmsAndSeries") },
  { id: "music", label: t("common.music") },
];

const LANGUAGES: readonly { id: string; label: string }[] = Object.entries(LANGUAGE_NAMES)
  .map(([id, label]) => ({ id, label }))
  .toSorted((left, right) => left.label.localeCompare(right.label));

const WAITS: readonly { id: ReleaseWait; label: string; note: string }[] = [
  {
    id: "cinemas",
    label: t("common.inCinemas"),
    note: t("screens.adminArea.profileEditor.fromTheDayItOpensInCinemas"),
  },
  {
    id: "digital",
    label: t("screens.adminArea.profileEditor.digitally"),
    note: t("screens.adminArea.profileEditor.onceItCanBeBoughtOrStreamed"),
  },
  {
    id: "physical",
    label: t("common.onDisc"),
    note: t("screens.adminArea.profileEditor.onceItIsOutOnBluRayOrDvd"),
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

const ANY = "any";

const WHO = [
  { id: "anyone", label: t("common.anybody") },
  { id: "some", label: t("screens.adminArea.profileEditor.onlySomeRolesAndPeople") },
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
 * each time it opens, so adding another never opens on the last one added. Music has one profile,
 * which every music request uses, so music is offered only where there is none yet, and the music
 * profile has no say over who may ask with it or which libraries it is for.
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
  const [tab, setTab] = useState<ProfileTab>("quality");
  const hasMusic = (profiles.data ?? []).some(
    (one) => one.kind === "music" && one.id !== profile?.id,
  );
  const [isChoosing, setIsChoosing] = useState(profile === null && !hasMusic);
  const [direction, setDirection] = useState(1);
  const [isForSome, setIsForSome] = useState(
    formFor(profile).roleIds.length > 0 || formFor(profile).accountIds.length > 0,
  );

  const form = useZodForm(profileFormSchema, formFor(profile), async (draft) => {
    const { value, refusal } = await (profile === null
      ? addProfile(draft)
      : changeProfile(profile.id, draft));

    if (value === null) {
      return refusal?.message ?? t("common.thatCouldNotBeSaved");
    }

    worked(
      profile === null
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

  if (shownFor !== profile || isJustOpened) {
    const opened = formFor(profile);

    setShownFor(profile);
    form.reset(opened);
    setTab("quality");
    setIsChoosing(profile === null && !hasMusic);
    setDirection(1);
    setIsForSome(opened.roleIds.length > 0 || opened.accountIds.length > 0);
  }

  const change = form.assign;

  const isVideo = values.kind === "video";
  const kinds = KINDS.filter((one) => one.id === "video" || !hasMusic);
  const tabs = TABS.filter((one) => isVideo || one.id !== "access");
  const forKind = (libraries.data ?? []).filter((library) =>
    isVideo ? isVideoKind(library.kind) : library.kind === "music",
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

  const title = profile === null ? t("common.addMediaProfile") : profile.name;
  const look = isVideo ? LIBRARY_KIND_NAMES.movies : LIBRARY_KIND_NAMES.music;

  const textRow = (
    key:
      | "preferredWords"
      | "requiredWords"
      | "bannedWords"
      | "minFormatScore"
      | "upgradeUntilFormatScore"
      | "smallestMb"
      | "largestMb",
    label: string,
    detail: string,
    shape: { type?: "number"; min?: number; placeholder?: string; width: string },
  ) => (
    <ListRow title={label} info={<SettingInfo name={label} detail={detail} />}>
      <Field label={label} hideLabel className={shape.width} error={form.text(key).error}>
        <Input
          size="sm"
          {...form.text(key)}
          {...(shape.type === undefined ? {} : { type: shape.type })}
          {...(shape.min === undefined ? {} : { min: shape.min })}
          {...(shape.placeholder === undefined ? {} : { placeholder: shape.placeholder })}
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
          if (isProfileTab(next)) {
            goTo(next);
          }
        }}
      >
        <DialogHeader
          compact
          close
          closeLabel={t("common.close")}
          {...(isChoosing
            ? {}
            : {
                below: (
                  <TabList
                    label={t("screens.adminArea.profileEditor.whichPartOfTheProfileTo")}
                    look="underline"
                    size="sm"
                  >
                    {tabs.map(({ id, label }) => (
                      <Tab key={id} value={id}>
                        {label}
                      </Tab>
                    ))}
                  </TabList>
                ),
              })}
        >
          <div className="flex items-center gap-3">
            {isChoosing ? null : <IconTile of={look.icon} colour={look.colour} />}
            <div className="flex min-w-0 flex-col">
              <DialogTitle>{title}</DialogTitle>
              <DialogSubtitle>
                {t("screens.adminArea.profileEditor.everyReleaseASearchFindsIs")}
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
                >
                  {isChoosing ? (
                    <div
                      role="group"
                      aria-label={t("screens.adminArea.profileEditor.whatToAdd")}
                      className="flex flex-col gap-1"
                    >
                      {kinds.map((one) => {
                        const shown =
                          one.id === "video" ? LIBRARY_KIND_NAMES.movies : LIBRARY_KIND_NAMES.music;

                        return (
                          <ChoiceRow
                            key={one.id}
                            label={one.label}
                            about={
                              one.id === "video"
                                ? t("screens.adminArea.profileEditor.aboutVideoProfile")
                                : t("screens.adminArea.profileEditor.aboutMusicProfile")
                            }
                            lead={<IconTile of={shown.icon} colour={shown.colour} />}
                            onChoose={() => {
                              change({ kind: one.id, libraryIds: [] });
                              setDirection(1);
                              setIsChoosing(false);
                            }}
                          />
                        );
                      })}
                    </div>
                  ) : null}

                  {!isChoosing && tab === "quality" ? (
                    <List>
                      <ListRow title={t("common.name")}>
                        <Field
                          label={t("common.name")}
                          hideLabel
                          className="w-56"
                          error={form.text("name").error}
                        >
                          <Input
                            size="sm"
                            {...form.text("name")}
                            placeholder={
                              isVideo
                                ? t("screens.adminArea.profileEditor.hD")
                                : t("common.lossless")
                            }
                            required
                          />
                        </Field>
                      </ListRow>

                      {profile === null || profile.kind === "music" || kinds.length < 2 ? null : (
                        <ListRow title={t("screens.adminArea.profileEditor.for")}>
                          <SettingChoice
                            label={t("screens.adminArea.profileEditor.for")}
                            options={kinds}
                            selectedId={values.kind}
                            onSelect={(next) => {
                              const kind = KINDS.find((one) => one.id === next)?.id;

                              if (kind !== undefined) {
                                change({ kind, libraryIds: [] });
                              }
                            }}
                          />
                        </ListRow>
                      )}

                      {isVideo ? (
                        <RankedChoices
                          label={t("screens.adminArea.profileEditor.qualities")}
                          detail={`${t("screens.adminArea.profileEditor.tickWhatMayBeTakenBest")}\n\n${t("screens.adminArea.profileEditor.releasesThatDoNotSayTheirSource")}`}
                          options={VIDEO_QUALITY_OPTIONS}
                          chosen={values.qualities}
                          onChange={(qualities) => {
                            change({ qualities });
                          }}
                        />
                      ) : (
                        <RankedChoices
                          label={t("screens.adminArea.profileEditor.formats")}
                          detail={t(
                            "screens.adminArea.profileEditor.selectTheAllowedFormatsBestFirst",
                          )}
                          options={optionsOf(MUSIC_QUALITIES)}
                          chosen={values.musicQualities}
                          onChange={(musicQualities) => {
                            change({ musicQualities });
                          }}
                        />
                      )}

                      {isVideo ? (
                        <QualitySizes
                          label={t("screens.adminArea.profileEditor.sizes")}
                          detail={t("screens.adminArea.profileEditor.howLargeAReleaseOfEach")}
                          qualities={values.qualities}
                          sizes={values.sizes}
                          onChange={(sizes) => {
                            change({ sizes });
                          }}
                        />
                      ) : (
                        <>
                          {textRow(
                            "smallestMb",
                            t("screens.adminArea.profileEditor.smallestMBAnAlbum"),
                            t("screens.adminArea.profileEditor.howLargeAnAlbumMayBe"),
                            {
                              type: "number",
                              min: 0,
                              placeholder: t("common.noLimit"),
                              width: "w-36",
                            },
                          )}
                          {textRow(
                            "largestMb",
                            t("screens.adminArea.profileEditor.largestMBAnAlbum"),
                            t("screens.adminArea.profileEditor.howLargeAnAlbumMayBe"),
                            {
                              type: "number",
                              min: 1,
                              placeholder: t("common.noLimit"),
                              width: "w-36",
                            },
                          )}
                        </>
                      )}
                    </List>
                  ) : null}

                  {!isChoosing && tab === "matching" ? (
                    <List>
                      {isVideo ? (
                        <ListRow
                          title={t("screens.adminArea.profileEditor.searchFilmsOnceTheyAreOut")}
                          info={
                            <SettingInfo
                              name={t("screens.adminArea.profileEditor.searchFilmsOnceTheyAreOut")}
                              detail={WAITS.map((one) => `${one.label}: ${one.note}`).join("\n")}
                            />
                          }
                        >
                          <SettingChoice
                            label={t("screens.adminArea.profileEditor.searchFilmsOnceTheyAreOut")}
                            options={WAITS}
                            selectedId={values.releaseWait}
                            onSelect={(next) => {
                              const releaseWait = WAITS.find((one) => one.id === next)?.id;

                              if (releaseWait !== undefined) {
                                change({ releaseWait });
                              }
                            }}
                          />
                        </ListRow>
                      ) : null}

                      {textRow(
                        "preferredWords",
                        t("screens.adminArea.profileEditor.preferredWords"),
                        t("screens.adminArea.profileEditor.eachOneAReleaseHasAdds"),
                        { width: "w-64" },
                      )}
                      {textRow(
                        "requiredWords",
                        t("screens.adminArea.profileEditor.requiredWords"),
                        t("screens.adminArea.profileEditor.aReleaseNeedsAtLeastOne"),
                        { width: "w-64" },
                      )}
                      {textRow(
                        "bannedWords",
                        t("screens.adminArea.profileEditor.bannedWords"),
                        t("screens.adminArea.profileEditor.aReleaseWithAnyIsRefused"),
                        { width: "w-64" },
                      )}

                      <CustomFormats
                        label={t("screens.profileEditor.customFormats.customFormats")}
                        detail={t("screens.profileEditor.customFormats.eachFormatAddsItsScore")}
                        formats={values.formats}
                        onChange={(formats) => {
                          change({ formats });
                        }}
                      />

                      {textRow(
                        "minFormatScore",
                        t("screens.profileEditor.customFormats.leastFormatScore"),
                        t("screens.profileEditor.customFormats.releasesUnderItAreRefused"),
                        { type: "number", width: "w-28" },
                      )}

                      <ListRow
                        title={t("screens.adminArea.profileEditor.upgradeToABetterReleaseLater")}
                      >
                        <Switch
                          label={t("screens.adminArea.profileEditor.upgradeToABetterReleaseLater")}
                          hideLabel
                          checked={values.isUpgrading}
                          onCheckedChange={() => {
                            change({ isUpgrading: !values.isUpgrading });
                          }}
                        />
                      </ListRow>

                      {!values.isUpgrading ? null : isVideo ? (
                        <>
                          <ListRow title={t("screens.adminArea.profileEditor.untilTheQualityIs")}>
                            <SettingChoice
                              label={t("screens.adminArea.profileEditor.untilTheQualityIs")}
                              options={anyOr(
                                values.qualities.map((id) => ({ id, label: nameVideoQuality(id) })),
                                t("screens.adminArea.profileEditor.theBestThereIs"),
                              )}
                              selectedId={values.cutoff ?? ANY}
                              onSelect={(next) => {
                                change({
                                  cutoff: values.qualities.find((id) => id === next) ?? null,
                                });
                              }}
                            />
                          </ListRow>
                          {textRow(
                            "upgradeUntilFormatScore",
                            t("screens.profileEditor.customFormats.untilTheFormatScoreIs"),
                            t("screens.profileEditor.customFormats.eachFormatAddsItsScore"),
                            {
                              type: "number",
                              placeholder: t("screens.profileEditor.customFormats.anyFormatScore"),
                              width: "w-40",
                            },
                          )}
                        </>
                      ) : (
                        <ListRow title={t("screens.adminArea.profileEditor.untilTheFormatIs")}>
                          <SettingChoice
                            label={t("screens.adminArea.profileEditor.untilTheFormatIs")}
                            options={anyOr(
                              optionsOf(values.musicQualities),
                              t("screens.adminArea.profileEditor.theBestThereIs"),
                            )}
                            selectedId={values.upgradeUntilMusicQuality ?? ANY}
                            onSelect={(next) => {
                              change({
                                upgradeUntilMusicQuality:
                                  values.musicQualities.find((id) => id === next) ?? null,
                              });
                            }}
                          />
                        </ListRow>
                      )}

                      <ListRow
                        title={t("screens.adminArea.profileEditor.preferredLanguage")}
                        info={
                          <SettingInfo
                            name={t("screens.adminArea.profileEditor.preferredLanguage")}
                            detail={t(
                              "screens.adminArea.profileEditor.prefersReleasesThatSayTheyAre",
                            )}
                          />
                        }
                      >
                        <SettingChoice
                          label={t("screens.adminArea.profileEditor.preferredLanguage")}
                          options={anyOr(
                            LANGUAGES,
                            t("screens.adminArea.profileEditor.useTheLibrarysLanguage"),
                          )}
                          selectedId={values.preferredLanguage ?? ANY}
                          onSelect={(next) => {
                            change({
                              preferredLanguage:
                                LANGUAGES.find((one) => one.id === next)?.id ?? null,
                            });
                          }}
                        />
                      </ListRow>

                      {isVideo ? (
                        <ListRow
                          title={t("screens.adminArea.profileEditor.animeSpeech")}
                          info={
                            <SettingInfo
                              name={t("screens.adminArea.profileEditor.animeSpeech")}
                              detail={t("screens.adminArea.profileEditor.howAnimeIsFetchedWhen")}
                            />
                          }
                        >
                          <SettingChoice
                            label={t("screens.adminArea.profileEditor.animeSpeech")}
                            options={ANIME_AUDIO_POLICIES.map((policy) => ({
                              id: policy,
                              label: ANIME_AUDIO_NAMES[policy],
                            }))}
                            selectedId={values.animeAudio}
                            onSelect={(next) => {
                              change({
                                animeAudio:
                                  ANIME_AUDIO_POLICIES.find((policy) => policy === next) ??
                                  "subbed",
                              });
                            }}
                          />
                        </ListRow>
                      ) : null}
                    </List>
                  ) : null}

                  {!isChoosing && tab === "access" && isVideo ? (
                    <List>
                      <ListRow
                        title={t("screens.adminArea.profileEditor.alwaysUseThisProfile")}
                        info={
                          <SettingInfo
                            name={t("screens.adminArea.profileEditor.alwaysUseThisProfile")}
                            detail={`${t("screens.adminArea.profileEditor.everyFilmAndSeriesRequestUsesThis")}\n\n${t("screens.adminArea.profileEditor.leaveOffToLetPeoplePick")}`}
                          />
                        }
                        {...(holdsDefault === undefined || values.isDefault
                          ? {}
                          : {
                              description: t("screens.adminArea.profileEditor.nameHasThisNow", {
                                name: holdsDefault.name,
                              }),
                            })}
                      >
                        <Switch
                          label={t("screens.adminArea.profileEditor.alwaysUseThisProfile")}
                          hideLabel
                          checked={values.isDefault}
                          onCheckedChange={() => {
                            change({ isDefault: !values.isDefault });
                          }}
                        />
                      </ListRow>

                      {values.isDefault ? null : (
                        <ListRow
                          title={t("screens.adminArea.profileEditor.useWhenNoQualityIsChosen")}
                          info={
                            <SettingInfo
                              name={t("screens.adminArea.profileEditor.useWhenNoQualityIsChosen")}
                              detail={t(
                                "screens.adminArea.profileEditor.videoRequestsThatChooseNoQuality",
                              )}
                            />
                          }
                          {...(holdsFallback === undefined || values.isFallback
                            ? {}
                            : {
                                description: t("screens.adminArea.profileEditor.nameHasThisNow", {
                                  name: holdsFallback.name,
                                }),
                              })}
                        >
                          <Switch
                            label={t("screens.adminArea.profileEditor.useWhenNoQualityIsChosen")}
                            hideLabel
                            checked={values.isFallback}
                            onCheckedChange={() => {
                              change({ isFallback: !values.isFallback });
                            }}
                          />
                        </ListRow>
                      )}

                      {values.isDefault ? null : (
                        <div className="flex flex-col">
                          <ListRow
                            title={t("common.whoCanUseIt")}
                            info={
                              <SettingInfo
                                name={t("common.whoCanUseIt")}
                                detail={t(
                                  "screens.adminArea.profileEditor.leaveBothEmptyAndAnyoneCan",
                                )}
                              />
                            }
                          >
                            <SettingChoice
                              label={t("common.whoCanUseIt")}
                              options={WHO}
                              selectedId={isForSome ? "some" : "anyone"}
                              onSelect={(next) => {
                                setIsForSome(next === "some");

                                if (next !== "some") {
                                  change({ roleIds: [], accountIds: [] });
                                }
                              }}
                            />
                          </ListRow>

                          {isForSome ? (
                            <>
                              <SwitchList
                                label={t("common.roles")}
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
                                label={t("common.people")}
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
                        <ListRow
                          title={t("common.usedFor")}
                          info={
                            <SettingInfo
                              name={t("common.usedFor")}
                              detail={t(
                                "screens.adminArea.profileEditor.whichLibrariesOfferThisProfileWhen",
                              )}
                            />
                          }
                        >
                          <span className="text-sm text-muted tabular-nums">
                            {forKind.length === 0
                              ? t("screens.adminArea.profileEditor.thereAreNoFilmOrSeriesLibraries")
                              : values.libraryIds.length === 0
                                ? t("common.everyLibrary2")
                                : t("common.doneOfTotal", {
                                    done: values.libraryIds.length.toString(),
                                    total: forKind.length.toString(),
                                  })}
                          </span>
                        </ListRow>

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
                    </List>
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
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={revealTransition(prefersReducedMotion)}
              >
                <DialogFooter
                  {...(profile === null && !hasMusic
                    ? {
                        dismiss: {
                          label: t("common.back"),
                          onChoose: () => {
                            setDirection(-1);
                            setIsChoosing(true);
                          },
                        },
                      }
                    : {})}
                  note={
                    form.problem ??
                    form.errorOf("qualities") ??
                    form.errorOf("musicQualities") ??
                    form.errorOf("formats") ??
                    form.errorOf("sizes") ??
                    undefined
                  }
                  confirm={{
                    label:
                      profile === null
                        ? t("screens.adminArea.profileEditor.addProfile")
                        : t("common.save"),
                    submit: true,
                    loading: form.isSubmitting,
                    disabled: !form.isValid || (profile !== null && !isChanged),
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

ProfileEditor.displayName = "ProfileEditor";

export { ProfileEditor };
