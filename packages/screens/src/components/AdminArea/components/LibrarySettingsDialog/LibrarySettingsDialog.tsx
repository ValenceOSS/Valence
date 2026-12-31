import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { isEpisodicKind } from "@ValenceContracts/functions/isEpisodicKind";
import { isVideoKind } from "@ValenceContracts/functions/isVideoKind";
import { ARTIST_SEPARATORS } from "@ValenceContracts/schemas/ArtistSeparators";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import type { CoverShape } from "@ValenceContracts/schemas/CoverShape";
import type { ArtistSeparators } from "@ValenceContracts/schemas/ArtistSeparators";
import type { HigherProfileAsks } from "@ValenceContracts/schemas/HigherProfileAsks";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { FolderField } from "@ValenceScreens/components/FolderField/FolderField";
import { useHeldWhileClosing } from "@ValenceLabs/core/components/Dialog/useHeldWhileClosing";
import { readLanguage, LANGUAGE_NAMES } from "@ValenceCore/functions/describeTrack";
import { updateLibrary } from "@ValenceClient/library/fetchLibrary";
import { arrKindOf } from "@ValenceContracts/functions/arrKindOf";
import type { Library } from "@ValenceContracts/schemas/Library";
import { FulfilmentFields } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/FulfilmentFields/FulfilmentFields";
import {
  VALENCE,
  fulfilmentFormOf,
  readFulfilmentForm,
} from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/readFulfilmentForm";
import type { FulfilmentForm } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/readFulfilmentForm";
import type { LibrarySettingsDialogProps } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/LibrarySettingsDialog.types";
import { LeftOutList } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LeftOutList/LeftOutList";
import { LibraryLockRow } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LibraryLockRow/LibraryLockRow";
import { t } from "@ValenceI18n/t";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { CUSTOM_PRESET } from "@ValenceScreens/components/AddLibraryDialog/CUSTOM_PRESET";
import { describeItemCount } from "@ValenceScreens/components/AdminArea/components/LibrariesPanel/describeItemCount";
import { flavourOf } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/flavourOf";
import { libraryTypeOf } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/libraryTypeOf";
import { LibraryTypeRows } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LibraryTypeRows/LibraryTypeRows";
import type { ChosenLibraryType } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LibraryTypeRows/LibraryTypeRows.types";

const HIGHER_PROFILE_ASK_CHOICES: readonly { id: HigherProfileAsks; label: string }[] = [
  { id: "ask", label: t("screens.adminArea.librarySettingsDialog.askMe") },
  { id: "upgrade", label: t("screens.adminArea.librarySettingsDialog.switchToTheHigherProfile") },
  { id: "keep", label: t("screens.adminArea.librarySettingsDialog.keepTheProfileAskedFirst") },
  { id: "both", label: t("screens.adminArea.librarySettingsDialog.keepBothVersions") },
];

const NONE_ID = "none";

const SERVER_ID = "server";

const THE_BEST = "the-best";

const TMDB_DEFAULT = "en";

const TABS = ["library", "requests", "files"] as const;

const SEPARATOR_OPTIONS = [
  { id: "listed", label: t("screens.adminArea.librarySettingsDialog.semicolonsAndSlashes") },
  { id: "ampersands", label: t("screens.adminArea.librarySettingsDialog.alsoAmpersands") },
  {
    id: "ampersandsAndCommas",
    label: t("screens.adminArea.librarySettingsDialog.alsoAmpersandsAndCommas"),
  },
] satisfies { id: ArtistSeparators; label: string }[];
type LanguageOption = { id: string; label: string; detail?: string };

const AT_ONCE_OPTIONS = [
  {
    id: SERVER_ID,
    label: t("screens.adminArea.librarySettingsDialog.howeverManyTheServerAllows"),
    detail: t("screens.adminArea.librarySettingsDialog.rightForALocalDisk"),
  },
  {
    id: "1",
    label: t("screens.adminArea.librarySettingsDialog.oneAtATime"),
    detail: t("screens.adminArea.librarySettingsDialog.rightForANetworkShare"),
  },
  { id: "2", label: t("screens.adminArea.librarySettingsDialog.twoAtATime") },
  { id: "4", label: t("screens.adminArea.librarySettingsDialog.fourAtATime") },
];

/**
 * The language picker's options, with the browser's own language pinned to the top when it is one
 * Valence recognises.
 */
const buildLanguageOptions = (): LanguageOption[] => {
  const primarySubtag =
    typeof navigator === "undefined" ? null : (navigator.language.split("-")[0] ?? null);
  const browserLanguage = readLanguage(primarySubtag);
  const entries = Object.entries(LANGUAGE_NAMES).sort((a, b) => a[1].localeCompare(b[1]));
  const browserEntry = entries.find(([code]) => code === browserLanguage);
  const rest = entries.filter(([code]) => code !== browserLanguage);
  const ordered = browserEntry === undefined ? rest : [browserEntry, ...rest];

  return [
    { id: NONE_ID, label: t("screens.adminArea.librarySettingsDialog.eachFilesOwnDefault") },
    ...ordered.map(([code, label]) => ({
      id: code,
      label,
      ...(code === browserLanguage
        ? { detail: t("screens.adminArea.librarySettingsDialog.yourBrowser") }
        : {}),
    })),
  ];
};

/**
 * Which metadata language a library opens on: TMDB's own default where it has none or has English,
 * since English is what TMDB answers in anyway, so the same choice is never offered twice.
 *
 * @param library - The library, or nothing.
 * @returns The choice's id.
 */
const metadataChoiceOf = (library: Library | null): string =>
  library?.metadataLanguage === null ||
  library?.metadataLanguage === undefined ||
  library.metadataLanguage === TMDB_DEFAULT
    ? NONE_ID
    : library.metadataLanguage;

/**
 * The type a library opens on, as the dialog holds it while it is being changed.
 *
 * @param library - The library, or nothing.
 * @returns Its type, what it holds and the name it was given.
 */
const chosenTypeOf = (library: Library | null): ChosenLibraryType => {
  const kind = library?.kind ?? "movies";
  const type = libraryTypeOf(kind, library?.flavour);

  return { type, kind, typeName: type === CUSTOM_PRESET ? (library?.flavour ?? "") : "" };
};

/**
 * A library's own settings: what it is called, where it reads from, how many files it converts at
 * once, and which language its previews are made in, set out over three tabs — the library itself,
 * its requests, and its files — a row to a setting, with what each does a press away. Changing the preview language offers to remake
 * the previews already there, since the setting alone would leave the library in two languages.
 *
 * @param library - The library being changed, or null when the dialog is closed.
 * @param isOpen - Whether the dialog is showing.
 * @param profiles - The quality profiles one of them may be judged by, where requesting is on.
 * @param arrApps - The connected apps its requests may be handed to, where requesting is on.
 * @param onClose - Called when it is dismissed.
 * @param onUpdated - Called with the library once its settings have been written.
 * @param onRegenerate - Called with the library whose previews are to be remade.
 */
const LibrarySettingsDialog = ({
  library: requested,
  isOpen,
  profiles = [],
  arrApps = [],
  onClose,
  onUpdated,
  onRegenerate,
}: LibrarySettingsDialogProps) => {
  const library = useHeldWhileClosing(requested, isOpen);
  const languageOptions = buildLanguageOptions();

  const [chosenType, setChosenType] = useState(() => chosenTypeOf(library));
  const [isConfirmingType, setIsConfirmingType] = useState(false);
  const [selected, setSelected] = useState(library?.defaultAudioLanguage ?? NONE_ID);
  const [atOnce, setAtOnce] = useState(library?.filesAtOnce?.toString() ?? SERVER_ID);
  const [takesRequests, setTakesRequests] = useState(library?.takesRequests ?? true);
  const [requestProfileId, setRequestProfileId] = useState(library?.requestProfileId ?? THE_BEST);
  const [requestPath, setRequestPath] = useState(library?.requestPath ?? "");
  const [keepsShowsTogether, setKeepsShowsTogether] = useState(library?.keepsShowsTogether ?? true);
  const [metadataLanguage, setMetadataLanguage] = useState(metadataChoiceOf(library));
  const [usesOriginalTitle, setUsesOriginalTitle] = useState(library?.usesOriginalTitle ?? false);
  const [writesNfo, setWritesNfo] = useState(library?.writesNfo ?? false);
  const [looksUpArtwork, setLooksUpArtwork] = useState(library?.looksUpArtwork ?? true);
  const [splitsArtistsOn, setSplitsArtistsOn] = useState<ArtistSeparators>(
    library?.splitsArtistsOn ?? "listed",
  );
  const [measuresLoudness, setMeasuresLoudness] = useState(library?.measuresLoudness ?? true);
  const [coverShape, setCoverShape] = useState<CoverShape>(library?.coverShape ?? "square");
  const [higherProfileAsks, setHigherProfileAsks] = useState<HigherProfileAsks>(
    library?.higherProfileAsks ?? "ask",
  );
  const [fulfilment, setFulfilment] = useState<FulfilmentForm>(() => fulfilmentFormOf(library));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<{ saved: Library; label: string } | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("library");
  const [direction, setDirection] = useState(1);
  const prefersReducedMotion = useReducedMotionConfig();

  const reset = () => {
    setChosenType(chosenTypeOf(library));
    setIsConfirmingType(false);
    setSelected(library?.defaultAudioLanguage ?? NONE_ID);
    setAtOnce(library?.filesAtOnce?.toString() ?? SERVER_ID);
    setTakesRequests(library?.takesRequests ?? true);
    setRequestProfileId(library?.requestProfileId ?? THE_BEST);
    setRequestPath(library?.requestPath ?? "");
    setKeepsShowsTogether(library?.keepsShowsTogether ?? true);
    setMetadataLanguage(metadataChoiceOf(library));
    setUsesOriginalTitle(library?.usesOriginalTitle ?? false);
    setWritesNfo(library?.writesNfo ?? false);
    setLooksUpArtwork(library?.looksUpArtwork ?? true);
    setSplitsArtistsOn(library?.splitsArtistsOn ?? "listed");
    setMeasuresLoudness(library?.measuresLoudness ?? true);
    setCoverShape(library?.coverShape ?? "square");
    setHigherProfileAsks(library?.higherProfileAsks ?? "ask");
    setFulfilment(fulfilmentFormOf(library));
    setError(null);
    setConfirming(null);
    setTab("library");
  };

  const close = () => {
    reset();
    onClose();
  };

  const finish = (updated: Library) => {
    tellOutcome(
      t("screens.adminArea.librarySettingsDialog.savedTheSettingsOfName", { name: updated.name }),
      null,
    );
    onUpdated(updated);
    reset();
    onClose();
  };

  const problemOfSaving = (): string | null =>
    chosenType.type === CUSTOM_PRESET && chosenType.typeName.trim() === ""
      ? t("screens.addLibraryDialog.validateAddLibraryForm.sayWhatKindOfLibraryThis")
      : readFulfilmentForm(fulfilment, arrKindOf(chosenType.kind)).problem;

  const save = async () => {
    if (library === null) {
      return;
    }

    const { kind } = chosenType;
    const flavour = flavourOf(chosenType);
    const handedTo = readFulfilmentForm(fulfilment, arrKindOf(kind));
    const problem = problemOfSaving();

    if (problem !== null) {
      setError(problem);

      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const defaultAudioLanguage = selected === NONE_ID ? null : selected;
      const changed = defaultAudioLanguage !== (library.defaultAudioLanguage ?? null);
      const updated = await updateLibrary(library.id, {
        ...(kind === library.kind ? {} : { kind }),
        ...(flavour === (library.flavour ?? null) ? {} : { flavour }),
        defaultAudioLanguage,
        filesAtOnce: atOnce === SERVER_ID ? null : Number.parseInt(atOnce, 10),
        takesRequests,
        requestProfileId: requestProfileId === THE_BEST ? null : requestProfileId,
        requestPath: requestPath.trim() === "" ? null : requestPath.trim(),
        keepsShowsTogether,
        metadataLanguage: metadataLanguage === NONE_ID ? null : metadataLanguage,
        usesOriginalTitle,
        writesNfo,
        ...(library.kind === "music" ? { looksUpArtwork, splitsArtistsOn, measuresLoudness } : {}),
        ...(kind === "audiobooks" ? { coverShape } : {}),
        higherProfileAsks:
          higherProfileAsks === "both" && kind !== "movies" ? "ask" : higherProfileAsks,
        fulfilment: handedTo.fulfilment,
      });

      if (changed && kind === library.kind && library.itemCount > 0) {
        const label = languageOptions.find((option) => option.id === selected)?.label ?? selected;

        setConfirming({ saved: updated, label });
      } else {
        finish(updated);
      }
    } catch (thrown) {
      const said =
        thrown instanceof Error
          ? thrown.message
          : t("screens.adminArea.librarySettingsDialog.theLibraryCouldNotBeUpdated");

      setError(said);
      tellOutcome("", said);
    } finally {
      setIsSaving(false);
      setIsConfirmingType(false);
    }
  };

  const askOrSave = () => {
    const problem = problemOfSaving();

    if (problem === null && chosenType.kind !== library?.kind) {
      setIsConfirmingType(true);

      return;
    }

    void save();
  };

  const regenerate = () => {
    if (confirming === null) {
      return;
    }

    onRegenerate(confirming.saved.id);
    finish(confirming.saved);
  };

  if (library === null) {
    return null;
  }

  const isChanged =
    chosenType.kind !== library.kind ||
    flavourOf(chosenType) !== (library.flavour ?? null) ||
    selected !== (library.defaultAudioLanguage ?? NONE_ID) ||
    atOnce !== (library.filesAtOnce?.toString() ?? SERVER_ID) ||
    takesRequests !== library.takesRequests ||
    requestProfileId !== (library.requestProfileId ?? THE_BEST) ||
    requestPath.trim() !== (library.requestPath ?? "") ||
    keepsShowsTogether !== library.keepsShowsTogether ||
    metadataLanguage !== metadataChoiceOf(library) ||
    usesOriginalTitle !== (library.usesOriginalTitle ?? false) ||
    writesNfo !== (library.writesNfo ?? false) ||
    looksUpArtwork !== (library.looksUpArtwork ?? true) ||
    splitsArtistsOn !== (library.splitsArtistsOn ?? "listed") ||
    measuresLoudness !== (library.measuresLoudness ?? true) ||
    coverShape !== library.coverShape ||
    higherProfileAsks !== library.higherProfileAsks ||
    JSON.stringify(fulfilment) !== JSON.stringify(fulfilmentFormOf(library));
  const arrKind = arrKindOf(chosenType.kind);
  const canHandOff = arrApps.some((app) => app.kind === arrKind);
  const isHandedOff = arrKind !== null && fulfilment.appId !== VALENCE;
  const metadataOptions = [
    { id: NONE_ID, label: t("screens.adminArea.librarySettingsDialog.tmdbsDefault") },
    ...languageOptions.filter((option) => option.id !== NONE_ID && option.id !== TMDB_DEFAULT),
  ];

  return (
    <Dialog
      label={t("common.nameSettings", { name: library.name })}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <Tabs
        value={tab}
        onValueChange={(next) => {
          const chosen = next === "requests" || next === "files" ? next : "library";

          setDirection(TABS.indexOf(chosen) > TABS.indexOf(tab) ? 1 : -1);
          setTab(chosen);
        }}
      >
        <DialogHeader
          close
          closeLabel={t("common.close")}
          below={
            confirming === null ? (
              <TabList label={t("common.whatToChange")} look="underline">
                <Tab value="library">{t("common.library")}</Tab>
                <Tab value="requests">{t("common.requests")}</Tab>
                <Tab value="files">{t("common.files")}</Tab>
              </TabList>
            ) : null
          }
        >
          <div className="flex items-center gap-3">
            <IconTile
              of={libraryLookOf(chosenType.kind, flavourOf(chosenType)).icon}
              colour={libraryLookOf(chosenType.kind, flavourOf(chosenType)).colour}
            />
            <div className="flex min-w-0 flex-col">
              <DialogTitle>{library.name}</DialogTitle>
              <DialogSubtitle>{library.path}</DialogSubtitle>
            </div>
          </div>
        </DialogHeader>

        {confirming === null ? (
          <>
            <DialogContent>
              <div className="flex flex-col gap-4">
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
                      className="flex flex-col gap-4"
                    >
                      {tab === "library" ? (
                        <List>
                          {library.linkedServerId === null ||
                          library.linkedServerId === undefined ? (
                            <LibraryTypeRows
                              held={library.kind}
                              chosen={chosenType}
                              onChange={(next) => {
                                if (arrKindOf(next.kind) !== arrKindOf(chosenType.kind)) {
                                  setFulfilment(
                                    arrKindOf(next.kind) === arrKindOf(library.kind)
                                      ? fulfilmentFormOf(library)
                                      : fulfilmentFormOf(null),
                                  );
                                }

                                setChosenType(next);
                                setError(null);
                              }}
                            />
                          ) : null}

                          {chosenType.kind === "audiobooks" ? (
                            <ListRow
                              title={t("screens.adminArea.librarySettingsDialog.coverShape")}
                              info={
                                <SettingInfo
                                  name={t("screens.adminArea.librarySettingsDialog.coverShape")}
                                  detail={t(
                                    "screens.adminArea.librarySettingsDialog.coversAreDrawnInThisShape",
                                  )}
                                />
                              }
                            >
                              <SettingChoice
                                label={t("screens.adminArea.librarySettingsDialog.coverShape")}
                                selectedId={coverShape}
                                onSelect={(chosen) => {
                                  setCoverShape(chosen === "book" ? "book" : "square");
                                }}
                                options={[
                                  {
                                    id: "square",
                                    label: t("screens.adminArea.librarySettingsDialog.square"),
                                  },
                                  { id: "book", label: t("common.book") },
                                ]}
                              />
                            </ListRow>
                          ) : null}

                          {library.kind === "music" || isBookKind(library.kind) ? null : (
                            <>
                              <ListRow
                                title={t(
                                  "screens.adminArea.librarySettingsDialog.metadataLanguage",
                                )}
                                info={
                                  <SettingInfo
                                    name={t(
                                      "screens.adminArea.librarySettingsDialog.metadataLanguage",
                                    )}
                                    detail={t(
                                      "screens.adminArea.librarySettingsDialog.tmdbIsAskedInThisLanguage",
                                    )}
                                  />
                                }
                              >
                                <SettingChoice
                                  label={t(
                                    "screens.adminArea.librarySettingsDialog.metadataLanguage",
                                  )}
                                  selectedId={metadataLanguage}
                                  onSelect={setMetadataLanguage}
                                  options={metadataOptions}
                                />
                              </ListRow>

                              {chosenType.kind === "shows" ? null : (
                                <ListRow
                                  title={t(
                                    "screens.adminArea.librarySettingsDialog.useOriginalTitles",
                                  )}
                                  info={
                                    <SettingInfo
                                      name={t(
                                        "screens.adminArea.librarySettingsDialog.useOriginalTitles",
                                      )}
                                      detail={
                                        chosenType.kind === "anime"
                                          ? t(
                                              "screens.adminArea.librarySettingsDialog.namesEachSeriesByItsOriginal",
                                            )
                                          : t(
                                              "screens.adminArea.librarySettingsDialog.namesEachTitleByItsOriginal",
                                            )
                                      }
                                    />
                                  }
                                >
                                  <Switch
                                    label={t(
                                      "screens.adminArea.librarySettingsDialog.useOriginalTitles",
                                    )}
                                    hideLabel
                                    checked={usesOriginalTitle}
                                    onCheckedChange={() => {
                                      setUsesOriginalTitle(!usesOriginalTitle);
                                    }}
                                  />
                                </ListRow>
                              )}
                            </>
                          )}

                          {library.kind === "music" ? (
                            <>
                              <ListRow
                                title={t(
                                  "screens.adminArea.librarySettingsDialog.lookUpArtworkOnline",
                                )}
                                info={
                                  <SettingInfo
                                    name={t(
                                      "screens.adminArea.librarySettingsDialog.lookUpArtworkOnline",
                                    )}
                                    detail={t(
                                      "screens.adminArea.librarySettingsDialog.looksForCoversAndPhotos",
                                    )}
                                  />
                                }
                              >
                                <Switch
                                  label={t(
                                    "screens.adminArea.librarySettingsDialog.lookUpArtworkOnline",
                                  )}
                                  hideLabel
                                  checked={looksUpArtwork}
                                  onCheckedChange={() => {
                                    setLooksUpArtwork(!looksUpArtwork);
                                  }}
                                />
                              </ListRow>
                              <ListRow
                                title={t("screens.adminArea.librarySettingsDialog.splitArtistsOn")}
                                info={
                                  <SettingInfo
                                    name={t(
                                      "screens.adminArea.librarySettingsDialog.splitArtistsOn",
                                    )}
                                    detail={t(
                                      "screens.adminArea.librarySettingsDialog.splitsArtistsDetail",
                                    )}
                                  />
                                }
                              >
                                <SettingChoice
                                  label={t(
                                    "screens.adminArea.librarySettingsDialog.splitArtistsOn",
                                  )}
                                  selectedId={splitsArtistsOn}
                                  onSelect={(chosen) => {
                                    setSplitsArtistsOn(
                                      ARTIST_SEPARATORS.find((one) => one === chosen) ?? "listed",
                                    );
                                  }}
                                  options={SEPARATOR_OPTIONS}
                                />
                              </ListRow>
                            </>
                          ) : null}

                          {isVideoKind(library.kind) ? (
                            <ListRow
                              title={t(
                                "screens.adminArea.librarySettingsDialog.forceDefaultAudioTrack",
                              )}
                              info={
                                <SettingInfo
                                  name={t(
                                    "screens.adminArea.librarySettingsDialog.forceDefaultAudioTrack",
                                  )}
                                  detail={t(
                                    "screens.adminArea.librarySettingsDialog.previewsAndPlaybackPreferThisLanguage",
                                  )}
                                />
                              }
                            >
                              <SettingChoice
                                label={t(
                                  "screens.adminArea.librarySettingsDialog.forceDefaultAudioTrack",
                                )}
                                selectedId={selected}
                                onSelect={setSelected}
                                options={languageOptions}
                              />
                            </ListRow>
                          ) : null}
                          <LibraryLockRow
                            libraryId={library.id}
                            hasLock={library.hasLock === true}
                          />
                        </List>
                      ) : null}

                      {tab === "requests" ? (
                        <>
                          <List>
                            <ListRow
                              title={t("screens.adminArea.librarySettingsDialog.takesRequests")}
                              info={
                                <SettingInfo
                                  name={t("screens.adminArea.librarySettingsDialog.takesRequests")}
                                  detail={t(
                                    "screens.adminArea.librarySettingsDialog.whetherWhatPeopleAskForCan",
                                  )}
                                />
                              }
                            >
                              <Switch
                                label={t("screens.adminArea.librarySettingsDialog.takesRequests")}
                                hideLabel
                                checked={takesRequests}
                                onCheckedChange={() => {
                                  setTakesRequests(!takesRequests);
                                }}
                              />
                            </ListRow>

                            {!takesRequests || isHandedOff || isBookKind(library.kind) ? null : (
                              <ListRow
                                title={t(
                                  "screens.adminArea.librarySettingsDialog.qualityProfileForRequests",
                                )}
                              >
                                <SettingChoice
                                  label={t(
                                    "screens.adminArea.librarySettingsDialog.qualityProfileForRequests",
                                  )}
                                  selectedId={requestProfileId}
                                  onSelect={setRequestProfileId}
                                  options={[
                                    {
                                      id: THE_BEST,
                                      label: t(
                                        "screens.adminArea.librarySettingsDialog.whicheverProfileNamesThisLibrary",
                                      ),
                                    },
                                    ...profiles
                                      .filter(
                                        (profile) =>
                                          profile.kind ===
                                          (library.kind === "music" ? "music" : "video"),
                                      )
                                      .map((profile) => ({ id: profile.id, label: profile.name })),
                                  ]}
                                />
                              </ListRow>
                            )}

                            {!takesRequests || isHandedOff || isBookKind(library.kind) ? null : (
                              <ListRow
                                title={t(
                                  "screens.adminArea.librarySettingsDialog.higherQualityRequests",
                                )}
                                info={
                                  <SettingInfo
                                    name={t(
                                      "screens.adminArea.librarySettingsDialog.higherQualityRequests",
                                    )}
                                    detail={t(
                                      "screens.adminArea.librarySettingsDialog.whenSomebodyAsksForATitle",
                                    )}
                                  />
                                }
                              >
                                <SettingChoice
                                  label={t(
                                    "screens.adminArea.librarySettingsDialog.higherQualityRequests",
                                  )}
                                  selectedId={higherProfileAsks}
                                  onSelect={(next) => {
                                    const chosen = HIGHER_PROFILE_ASK_CHOICES.find(
                                      (choice) => choice.id === next,
                                    );

                                    if (chosen !== undefined) {
                                      setHigherProfileAsks(chosen.id);
                                    }
                                  }}
                                  options={HIGHER_PROFILE_ASK_CHOICES.filter(
                                    (choice) =>
                                      choice.id !== "both" || chosenType.kind === "movies",
                                  ).map(({ id, label }) => ({ id, label }))}
                                />
                              </ListRow>
                            )}

                            {!takesRequests ||
                            isHandedOff ||
                            !isEpisodicKind(chosenType.kind) ? null : (
                              <ListRow
                                title={t(
                                  "screens.adminArea.librarySettingsDialog.keepNewEpisodesWithTheShow",
                                )}
                                info={
                                  <SettingInfo
                                    name={t(
                                      "screens.adminArea.librarySettingsDialog.keepNewEpisodesWithTheShow",
                                    )}
                                    detail={t(
                                      "screens.adminArea.librarySettingsDialog.putsNewSeasonsOfAShow",
                                    )}
                                  />
                                }
                              >
                                <Switch
                                  label={t(
                                    "screens.adminArea.librarySettingsDialog.keepNewEpisodesWithTheShow",
                                  )}
                                  hideLabel
                                  checked={keepsShowsTogether}
                                  onCheckedChange={() => {
                                    setKeepsShowsTogether(!keepsShowsTogether);
                                  }}
                                />
                              </ListRow>
                            )}
                          </List>

                          {!takesRequests ||
                          arrKind === null ||
                          (!canHandOff && !isHandedOff) ? null : (
                            <FulfilmentFields
                              kind={arrKind}
                              apps={arrApps}
                              form={fulfilment}
                              onChange={(next) => {
                                setFulfilment((current) => ({ ...current, ...next }));
                                setError(null);
                              }}
                            />
                          )}

                          {!takesRequests || isHandedOff ? null : (
                            <FolderField
                              label={t(
                                "screens.adminArea.librarySettingsDialog.whereRequestsAreFiled",
                              )}
                              description={t(
                                "screens.adminArea.librarySettingsDialog.aFolderOfItsOwnFor",
                              )}
                              value={requestPath}
                              onValueChange={setRequestPath}
                              placeholder={library.path}
                            />
                          )}
                        </>
                      ) : null}

                      {tab === "files" ? (
                        <>
                          <List>
                            <ListRow
                              title={t("screens.adminArea.librarySettingsDialog.filesAtOnce")}
                              info={
                                <SettingInfo
                                  name={t("screens.adminArea.librarySettingsDialog.filesAtOnce")}
                                  detail={t(
                                    "screens.adminArea.librarySettingsDialog.howManyOfThisLibrarysFiles",
                                  )}
                                />
                              }
                            >
                              <SettingChoice
                                label={t("screens.adminArea.librarySettingsDialog.filesAtOnce")}
                                selectedId={atOnce}
                                onSelect={setAtOnce}
                                options={AT_ONCE_OPTIONS}
                              />
                            </ListRow>

                            {library.kind === "music" ? (
                              <ListRow
                                title={t("screens.adminArea.librarySettingsDialog.measureLoudness")}
                                info={
                                  <SettingInfo
                                    name={t(
                                      "screens.adminArea.librarySettingsDialog.measureLoudness",
                                    )}
                                    detail={t(
                                      "screens.adminArea.librarySettingsDialog.measuresSongsWithoutReplayGain",
                                    )}
                                  />
                                }
                              >
                                <Switch
                                  label={t(
                                    "screens.adminArea.librarySettingsDialog.measureLoudness",
                                  )}
                                  hideLabel
                                  checked={measuresLoudness}
                                  onCheckedChange={() => {
                                    setMeasuresLoudness(!measuresLoudness);
                                  }}
                                />
                              </ListRow>
                            ) : null}
                            {library.kind === "music" || isBookKind(library.kind) ? null : (
                              <ListRow
                                title={t("screens.adminArea.librarySettingsDialog.writeNfoFiles")}
                                info={
                                  <SettingInfo
                                    name={t(
                                      "screens.adminArea.librarySettingsDialog.writeNfoFiles",
                                    )}
                                    detail={t(
                                      "screens.adminArea.librarySettingsDialog.writesWhatYouEditBeside",
                                    )}
                                  />
                                }
                              >
                                <Switch
                                  label={t("screens.adminArea.librarySettingsDialog.writeNfoFiles")}
                                  hideLabel
                                  checked={writesNfo}
                                  onCheckedChange={() => {
                                    setWritesNfo(!writesNfo);
                                  }}
                                />
                              </ListRow>
                            )}
                            <LeftOutList libraryId={library.id} libraryPath={library.path} />
                          </List>
                        </>
                      ) : null}
                    </motion.div>
                  </AnimatePresence>
                </AnimatedHeight>

                {error === null ? null : (
                  <p role="alert" className="text-sm text-error">
                    {error}
                  </p>
                )}
              </div>
            </DialogContent>

            <DialogFooter
              confirm={{
                label: t("common.save"),
                onChoose: askOrSave,
                loading: isSaving,
                disabled: !isChanged,
              }}
            />
          </>
        ) : (
          <>
            <DialogContent>
              <p className="text-sm text-muted">
                {t("screens.adminArea.librarySettingsDialog.thisWillStartAPreviewGeneration", {
                  name: library.name,
                  label: confirming.label,
                })}
              </p>
            </DialogContent>

            <DialogFooter
              dismiss={{
                label: t("common.notNow"),
                onChoose: () => {
                  finish(confirming.saved);
                },
              }}
              confirm={{
                label: t("screens.adminArea.librarySettingsDialog.regeneratePreviews"),
                onChoose: regenerate,
              }}
            />
          </>
        )}
      </Tabs>

      <AlertDialog
        title={t("screens.adminArea.librarySettingsDialog.changeTheTypeOfName", {
          name: library.name,
        })}
        detail={t("screens.adminArea.librarySettingsDialog.everyTitleIsReadAndMatchedAgain", {
          name: library.name,
          items: describeItemCount(library.kind, library.itemCount),
        })}
        confirmLabel={t("screens.adminArea.librarySettingsDialog.changeType")}
        dismissLabel={t("common.cancel")}
        open={isConfirmingType}
        busy={isSaving}
        onOpenChange={setIsConfirmingType}
        onConfirm={() => {
          void save();
        }}
      >
        {chosenType.kind === "audiobooks" ? (
          <p className="text-[13px] text-muted">
            {t("screens.adminArea.librarySettingsDialog.booksThatCanOnlyBeReadAreLeftOut")}
          </p>
        ) : null}
      </AlertDialog>
    </Dialog>
  );
};

LibrarySettingsDialog.displayName = "LibrarySettingsDialog";

export { LibrarySettingsDialog };
