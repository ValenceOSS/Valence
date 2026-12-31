import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import type { ArrLibraryChoice } from '@ValenceContracts/schemas/ArrImport';
import { t } from '@ValenceI18n/t';
import type { ArrLibraryChoiceRowProps } from '@ValenceScreens/components/ImportWizard/components/ArrImportStep/components/ArrImportPlanView/components/ArrLibraryChoiceRow/ArrLibraryChoiceRow.types';

/**
 * One library an app fills, and who fulfils its requests from now on: the app, which keeps doing
 * the downloading while it keeps running and is the default; Valence's own downloader, with the
 * clients, indexers and profile brought in, for when the app is to be switched off; or nothing
 * changed — each said in a sentence under the choice.
 *
 * @param library - The library, and the app that fills it.
 * @param choice - What is chosen.
 * @param isDisabled - Whether the choice is locked while the setup is brought in.
 * @param onChoose - Called with the choice made.
 */
const ArrLibraryChoiceRow = ({
  library,
  choice,
  isDisabled,
  onChoose,
}: ArrLibraryChoiceRowProps) => {
  const app = library.appName;
  const items: { id: ArrLibraryChoice; label: string }[] = [
    { id: 'handOff', label: t('screens.importWizard.arrImportStep.handToApp', { app }) },
    { id: 'takeOver', label: t('screens.importWizard.arrImportStep.valenceDownloads') },
    { id: 'leave', label: t('screens.importWizard.arrImportStep.leaveAsItIs') },
  ];

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-text">{library.libraryName}</span>
        <span className="text-xs text-muted">
          {t('screens.importWizard.arrImportStep.filledByAppFrom', {
            app,
            folders: library.rootFolders.join(', '),
          })}
        </span>
        {library.isGuessed ? (
          <Badge tone="warning">{t('screens.importWizard.arrImportStep.matchedByNameOnly')}</Badge>
        ) : null}
      </div>

      <ToggleGroup
        label={t('screens.importWizard.arrImportStep.whoFulfilsLibrary', {
          library: library.libraryName,
        })}
        value={choice}
        disabled={isDisabled}
        className="self-start"
        onValueChange={(id) => {
          onChoose(id === 'takeOver' || id === 'leave' ? id : 'handOff');
        }}
      >
        {items.map((item) => (
          <Toggle key={item.id} value={item.id}>
            {item.label}
          </Toggle>
        ))}
      </ToggleGroup>

      <p className="text-xs text-muted">
        {choice === 'handOff'
          ? t('screens.importWizard.arrImportStep.handOffExplained', { app })
          : choice === 'takeOver'
            ? library.profileName === null
              ? t('screens.importWizard.arrImportStep.takeOverExplained', { app })
              : t('screens.importWizard.arrImportStep.takeOverWithProfileExplained', {
                  app,
                  profile: library.profileName,
                })
            : t('screens.importWizard.arrImportStep.leaveExplained')}
      </p>
    </div>
  );
};

ArrLibraryChoiceRow.displayName = 'ArrLibraryChoiceRow';

export { ArrLibraryChoiceRow };
