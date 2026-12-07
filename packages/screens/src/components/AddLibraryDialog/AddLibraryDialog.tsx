import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import {
  ChevronRight as ChevronRightIcon,
  Shapes as ShapesIcon,
  X as XIcon,
} from '@keyline-icons/react/fill';
import { FolderField } from '@ValenceScreens/components/FolderField/FolderField';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { LIBRARY_KIND_NAMES } from '@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { AnimatedHeight } from '@ValenceUI/AnimatedHeight';
import { stepSlide } from '@ValenceUI/animations/stepSlide';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { Button } from '@ValenceUI/Button';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { FormField } from '@ValenceUI/FormField';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { TextField } from '@ValenceUI/TextField';
import { SELECTABLE_LIBRARY_KINDS } from '@ValenceContracts/schemas/Library';
import { LIBRARY_PRESETS } from './LIBRARY_PRESETS';
import { createLibrary } from '@ValenceClient/library/fetchLibrary';
import { AddLibraryFormSchema } from './AddLibraryFormSchema';
import { CUSTOM_PRESET } from './CUSTOM_PRESET';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { Form } from '@ValenceUI/Form';
import { libraryLookOf } from '@ValenceScreens/components/AdminArea/libraryLookOf';
import type { z } from 'zod';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import type { AddLibraryDialogProps } from './AddLibraryDialog.types';
import { say } from '@ValenceI18n/say';

const INITIAL: z.input<typeof AddLibraryFormSchema> = {
  name: '',
  preset: 'movies',
  customKind: 'shows',
  flavour: '',
  path: '',
};

const ABOUT: Readonly<Record<string, string>> = {
  movies: say('screens.adminArea.addLibraryDialog.aboutMovies'),
  shows: say('screens.adminArea.addLibraryDialog.aboutShows'),
  anime: say('screens.adminArea.addLibraryDialog.aboutAnime'),
  music: say('screens.adminArea.addLibraryDialog.aboutMusic'),
  books: say('screens.adminArea.addLibraryDialog.aboutBooks'),
  audiobooks: say('screens.adminArea.addLibraryDialog.aboutAudiobooks'),
  manga: say('screens.adminArea.addLibraryDialog.aboutManga'),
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
    about: ABOUT[preset.id] ?? '',
    icon: libraryLookOf(preset.kind, preset.flavour).icon,
    colour: libraryLookOf(preset.kind, preset.flavour).colour,
  })),
  {
    id: CUSTOM_PRESET,
    label: say('screens.adminArea.addLibraryDialog.custom'),
    about: say('screens.adminArea.addLibraryDialog.aboutCustom'),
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
              kind: chosen?.kind ?? 'movies',
              ...(chosen?.flavour === null || chosen === undefined
                ? {}
                : { flavour: chosen.flavour }),
              path: answers.path,
            },
      );

      onCreated(library);
      tellOutcome(say('common.addedName', { name: library.name }), null);
      reset(INITIAL);
      setIsChoosing(true);

      return null;
    } catch (error) {
      const said =
        error instanceof Error
          ? error.message
          : say('screens.adminArea.addLibraryDialog.theLibraryCouldNotBeAdded');

      tellOutcome('', said);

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

    if (named === '' || TYPES.some((one) => one.label === named)) {
      form.set('name', id === CUSTOM_PRESET ? '' : label);
    }

    form.set('preset', id);
    setDirection(1);
    setIsChoosing(false);
  };

  const back = () => {
    setDirection(-1);
    setIsChoosing(true);
  };

  return (
    <DialogCompanion label={say('common.addALibrary')} isOpen={isOpen} onClose={close}>
      <DialogTitle title={say('common.addALibrary')}>
        <Button
          isIconOnly
          variant="ghost"
          label={say('common.close')}
          size="sm"
          disabled={form.isSubmitting}
          onClick={close}
        >
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <Form
        label={say('common.addALibrary')}
        onSubmit={(event) => {
          if (isChoosing) {
            event.preventDefault();

            return;
          }

          form.submit(event);
        }}
        isDialog
      >
        <DialogContent>
          <AnimatedHeight>
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={isChoosing ? 'choosing' : 'details'}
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
                    aria-label={say('screens.adminArea.addLibraryDialog.whatToAdd')}
                    className="flex flex-col gap-1"
                  >
                    {TYPES.map((one) => (
                      <Button
                        key={one.id}
                        variant="row"
                        size="none"
                        label={one.label}
                        className="items-center gap-3.5 px-3 py-3"
                        onClick={() => {
                          choose(one.id, one.label);
                        }}
                      >
                        <IconTile of={one.icon} colour={one.colour} />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-sm font-medium text-text">{one.label}</span>
                          <span className="text-xs text-text-muted">{one.about}</span>
                        </span>
                        <Icon of={ChevronRightIcon} size={15} tone="muted" className="shrink-0" />
                      </Button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    {chosenType === undefined ? null : (
                      <div className="flex items-center gap-3 rounded-xl bg-[var(--surface-hover)] px-3 py-2.5">
                        <IconTile of={chosenType.icon} colour={chosenType.colour} />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-sm font-medium text-text">{chosenType.label}</span>
                          <span className="text-xs text-text-muted">{chosenType.about}</span>
                        </span>
                      </div>
                    )}

                    <div
                      className={
                        form.values.preset === CUSTOM_PRESET
                          ? 'grid items-start gap-4 sm:grid-cols-2'
                          : 'flex flex-col'
                      }
                    >
                      <TextField
                        label={say('common.name')}
                        {...form.text('name')}
                        hasFocusOnMount
                      />
                      {form.values.preset === CUSTOM_PRESET ? (
                        <TextField
                          label={say('screens.adminArea.addLibraryDialog.typeName')}
                          {...form.text('flavour')}
                          placeholder={say('screens.adminArea.addLibraryDialog.documentaries')}
                        />
                      ) : null}
                    </div>

                    {form.values.preset === CUSTOM_PRESET ? (
                      <>
                        <FormField
                          label={say('screens.adminArea.addLibraryDialog.readsLike')}
                          description={say(
                            'screens.adminArea.addLibraryDialog.whichOfTheBuiltInKinds',
                          )}
                        >
                          <SettingChoice
                            label={say('screens.adminArea.addLibraryDialog.readsLike')}
                            options={BASED_ON}
                            selectedId={form.values.customKind}
                            onSelect={(kind) => {
                              const found = SELECTABLE_LIBRARY_KINDS.find((one) => one === kind);

                              if (found !== undefined) {
                                form.set('customKind', found);
                              }
                            }}
                          />
                        </FormField>
                      </>
                    ) : null}

                    <FolderField
                      label={say('screens.adminArea.addLibraryDialog.path')}
                      {...form.text('path')}
                      placeholder="/media/movies"
                      description={say(
                        'screens.adminArea.addLibraryDialog.aFolderOnTheMachineRunning',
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
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={revealTransition(prefersReducedMotion)}
            >
              <DialogFooter
                note={form.problem}
                dismiss={{
                  label: say('common.back'),
                  onChoose: back,
                  isDisabled: form.isSubmitting,
                }}
                confirm={{
                  label: say('common.addLibrary'),
                  isSubmit: true,
                  isLoading: form.isSubmitting,
                  isDisabled: !form.isValid,
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </Form>
    </DialogCompanion>
  );
};

AddLibraryDialog.displayName = 'AddLibraryDialog';

export { AddLibraryDialog };
