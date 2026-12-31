import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Shapes as ShapesIcon } from "@keyline-icons/react/fill";
import { FolderField } from "@ValenceScreens/components/FolderField/FolderField";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { SELECTABLE_LIBRARY_KINDS } from "@ValenceContracts/schemas/Library";
import { LIBRARY_PRESETS } from "@ValenceScreens/components/AddLibraryDialog/LIBRARY_PRESETS";
import { createLibrary } from "@ValenceClient/library/fetchLibrary";
import { AddLibraryFormSchema } from "@ValenceScreens/components/AddLibraryDialog/AddLibraryFormSchema";
import { CUSTOM_PRESET } from "@ValenceScreens/components/AddLibraryDialog/CUSTOM_PRESET";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import { ChoiceRow } from "@ValenceScreens/components/ChoiceRow/ChoiceRow";
import { ChosenChoice } from "@ValenceScreens/components/ChosenChoice/ChosenChoice";
import type { z } from "zod";
import type { IconGlyph } from "@ValenceLabs/core/components/Icon/Icon.types";
import type { AddLibraryDialogProps } from "@ValenceScreens/components/AddLibraryDialog/AddLibraryDialog.types";
import { t } from "@ValenceI18n/t";

const INITIAL: z.input<typeof AddLibraryFormSchema> = {
  name: "",
  preset: "movies",
  customKind: "shows",
  flavour: "",
  path: "",
};

const ABOUT: Readonly<Record<string, string>> = {
  movies: t("screens.adminArea.addLibraryDialog.aboutMovies"),
  shows: t("screens.adminArea.addLibraryDialog.aboutShows"),
  anime: t("screens.adminArea.addLibraryDialog.aboutAnime"),
  music: t("screens.adminArea.addLibraryDialog.aboutMusic"),
  books: t("screens.adminArea.addLibraryDialog.aboutBooks"),
  audiobooks: t("screens.adminArea.addLibraryDialog.aboutAudiobooks"),
  manga: t("screens.adminArea.addLibraryDialog.aboutManga"),
};

const TYPES: readonly {
  id: string;
  label: string;
  about: string;
  icon: IconGlyph;
  colour: string | null;
}[] = [
  ...LIBRARY_PRESETS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    about: ABOUT[preset.id] ?? "",
    icon: libraryLookOf(preset.kind, preset.flavour).icon,
    colour: libraryLookOf(preset.kind, preset.flavour).colour,
  })),
  {
    id: CUSTOM_PRESET,
    label: t("screens.adminArea.addLibraryDialog.custom"),
    about: t("screens.adminArea.addLibraryDialog.aboutCustom"),
    icon: ShapesIcon,
    colour: null,
  },
];

const BASED_ON = SELECTABLE_LIBRARY_KINDS.map((kind) => ({
  id: kind,
  label: LIBRARY_KIND_NAMES[kind].label,
}));

/**
 * Adds a library in two steps, the way the Live TV source dialog does: first which type of library,
 * from a list saying what each is for, then what to call it and the folder on the machine running
 * Valence that holds it. Does not scan it — adding is quick and scanning is not, so the two are
 * separate gestures.
 *
 * The folder can be typed or found: browsing walks the server's own folders, since a path typed from
 * memory on a machine somebody is not sitting at is the easiest thing here to get wrong.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Called when it is dismissed.
 * @param onCreated - Called with the library once the server has made it.
 */
const AddLibraryDialog = ({ isOpen, onClose, onCreated }: AddLibraryDialogProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const [isChoosing, setIsChoosing] = useState(true);
  const [direction, setDirection] = useState(1);
  const form = useZodForm(AddLibraryFormSchema, INITIAL, async (answers, { reset }) => {
    const isCustom = answers.preset === CUSTOM_PRESET;
    const chosen = LIBRARY_PRESETS.find((entry) => entry.id === answers.preset);

    try {
      const library = await createLibrary(
        isCustom
          ? {
              name: answers.name,
              kind: answers.customKind,
              flavour: answers.flavour,
              path: answers.path,
            }
          : {
              name: answers.name,
              kind: chosen?.kind ?? "movies",
              ...(chosen?.flavour === null || chosen === undefined
                ? {}
                : { flavour: chosen.flavour }),
              path: answers.path,
            },
      );

      onCreated(library);
      tellOutcome(t("common.addedName", { name: library.name }), null);
      reset(INITIAL);
      setIsChoosing(true);

      return null;
    } catch (error) {
      const said =
        error instanceof Error
          ? error.message
          : t("screens.adminArea.addLibraryDialog.theLibraryCouldNotBeAdded");

      tellOutcome("", said);

      return said;
    }
  });
  const chosenType = TYPES.find((one) => one.id === form.values.preset) ?? TYPES[0];

  const close = () => {
    form.reset(INITIAL);
    setIsChoosing(true);
    setDirection(1);
    onClose();
  };

  const choose = (id: string, label: string) => {
    const named = form.values.name.trim();

    if (named === "" || TYPES.some((one) => one.label === named)) {
      form.set("name", id === CUSTOM_PRESET ? "" : label);
    }

    form.set("preset", id);
    setDirection(1);
    setIsChoosing(false);
  };

  const back = () => {
    setDirection(-1);
    setIsChoosing(true);
  };

  return (
    <Dialog
      label={t("common.addALibrary")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{t("common.addALibrary")}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={t("common.addALibrary")}
        onSubmit={(event) => {
          if (isChoosing) {
            event.preventDefault();

            return;
          }

          form.submit(event);
        }}
        noValidate
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <AnimatedHeight>
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={isChoosing ? "choosing" : "details"}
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
                    aria-label={t("screens.adminArea.addLibraryDialog.whatToAdd")}
                    className="flex flex-col gap-1"
                  >
                    {TYPES.map((one) => (
                      <ChoiceRow
                        key={one.id}
                        label={one.label}
                        about={one.about}
                        lead={<IconTile of={one.icon} colour={one.colour} />}
                        onChoose={() => {
                          choose(one.id, one.label);
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    {chosenType === undefined ? null : (
                      <ChosenChoice
                        label={chosenType.label}
                        about={chosenType.about}
                        lead={<IconTile of={chosenType.icon} colour={chosenType.colour} />}
                      />
                    )}

                    <div
                      className={
                        form.values.preset === CUSTOM_PRESET
                          ? "grid items-start gap-4 sm:grid-cols-2"
                          : "flex flex-col"
                      }
                    >
                      <Field label={t("common.name")} error={form.text("name").error}>
                        <Input {...form.text("name")} autoFocus />
                      </Field>
                      {form.values.preset === CUSTOM_PRESET ? (
                        <Field
                          label={t("screens.adminArea.addLibraryDialog.typeName")}
                          error={form.text("flavour").error}
                        >
                          <Input
                            {...form.text("flavour")}
                            placeholder={t("screens.adminArea.addLibraryDialog.documentaries")}
                          />
                        </Field>
                      ) : null}
                    </div>

                    {form.values.preset === CUSTOM_PRESET ? (
                      <>
                        <Field
                          label={t("screens.adminArea.addLibraryDialog.readsLike")}
                          description={t(
                            "screens.adminArea.addLibraryDialog.whichOfTheBuiltInKinds",
                          )}
                        >
                          <SettingChoice
                            label={t("screens.adminArea.addLibraryDialog.readsLike")}
                            options={BASED_ON}
                            selectedId={form.values.customKind}
                            onSelect={(kind) => {
                              const found = SELECTABLE_LIBRARY_KINDS.find((one) => one === kind);

                              if (found !== undefined) {
                                form.set("customKind", found);
                              }
                            }}
                          />
                        </Field>
                      </>
                    ) : null}

                    <FolderField
                      label={t("screens.adminArea.addLibraryDialog.path")}
                      {...form.text("path")}
                      placeholder="/media/movies"
                      description={t(
                        "screens.adminArea.addLibraryDialog.aFolderOnTheMachineRunning",
                      )}
                    />
                  </div>
                )}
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
                note={form.problem ?? undefined}
                dismiss={{
                  label: t("common.back"),
                  onChoose: back,
                  disabled: form.isSubmitting,
                }}
                confirm={{
                  label: t("common.addLibrary"),
                  submit: true,
                  loading: form.isSubmitting,
                  disabled: !form.isValid,
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </Form>
    </Dialog>
  );
};

AddLibraryDialog.displayName = "AddLibraryDialog";

export { AddLibraryDialog };
