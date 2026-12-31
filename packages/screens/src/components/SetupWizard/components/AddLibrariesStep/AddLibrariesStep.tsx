import { useEffect, useState } from 'react';
import { Plus as PlusIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { fetchLibraries, scanLibrary } from '@ValenceClient/library/fetchLibrary';
import { t } from '@ValenceI18n/t';
import { AddLibraryDialog } from '@ValenceScreens/components/AddLibraryDialog/AddLibraryDialog';
import { LIBRARY_KIND_NAMES } from '@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES';
import { ScanFollower } from '@ValenceScreens/components/ScanFollower/ScanFollower';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import type { AddLibrariesStepProps } from '@ValenceScreens/components/SetupWizard/components/AddLibrariesStep/AddLibrariesStep.types';

/**
 * Where the media is: each library added the way the admin area adds one, then read straight away,
 * with each read followed live. It can be left empty, since bringing a server across makes its
 * libraries for it, and reading carries on while setup moves on.
 *
 * @param libraries - The libraries there are, once read.
 * @param scans - The scan started for each library added here, by library.
 * @param onRead - Told the libraries already on the server.
 * @param onAdded - Told each library added, with the scan started for it.
 * @param onBack - Told to go back a step.
 * @param onContinue - Told to go on.
 */
const AddLibrariesStep = ({
  libraries,
  scans,
  onRead,
  onAdded,
  onBack,
  onContinue,
}: AddLibrariesStepProps) => {
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (libraries !== null) {
      return;
    }

    void fetchLibraries()
      .then(onRead)
      .catch(() => {
        onRead([]);
      });
  }, [libraries, onRead]);

  const hasAny = libraries !== null && libraries.length > 0;

  return (
    <SetupStepFrame
      title={t('screens.setupWizard.addLibrariesStep.yourLibraries')}
      lead={t('screens.setupWizard.addLibrariesStep.aLibraryIsAFolderOfOneKind')}
      onBack={onBack}
      actions={
        <>
          <Button variant="primary" morph={false} disabled={!hasAny} onClick={onContinue}>
            {t('common.continue')}
          </Button>

          {hasAny ? null : (
            <Button morph={false} onClick={onContinue}>
              {t('screens.setupWizard.skipForNow')}
            </Button>
          )}
        </>
      }
    >
      {libraries === null ? (
        <Spinner label={t('screens.importWizard.librariesStep.readingTheLibraries')} />
      ) : (
        <div className="flex flex-col gap-3">
          {hasAny ? (
            <Card padding="none">
              <List inset>
                {libraries.map((library) => {
                  const jobId = scans.get(library.id) ?? null;

                  return (
                    <ListRow key={library.id} title={library.name} description={library.path}>
                      <Badge>{LIBRARY_KIND_NAMES[library.kind].label}</Badge>

                      {jobId === null ? (
                        <span className="text-sm text-muted">
                          {t('common.count.items', { count: library.itemCount })}
                        </span>
                      ) : (
                        <ScanFollower
                          jobId={jobId}
                          name={library.name}
                          onSettled={() => undefined}
                        />
                      )}
                    </ListRow>
                  );
                })}
              </List>
            </Card>
          ) : null}

          <span className="flex">
            <Button
              icon={PlusIcon}
              onClick={() => {
                setIsAdding(true);
              }}
            >
              {hasAny
                ? t('screens.setupWizard.addLibrariesStep.addAnother')
                : t('common.addALibrary')}
            </Button>
          </span>
        </div>
      )}

      {hasAny ? (
        <p className="text-sm text-muted">
          {t('screens.setupWizard.addLibrariesStep.readingCarriesOn')}
        </p>
      ) : (
        <p className="text-sm text-muted">
          {t('screens.setupWizard.addLibrariesStep.comingFromAnotherServer')}
        </p>
      )}

      <AddLibraryDialog
        isOpen={isAdding}
        onClose={() => {
          setIsAdding(false);
        }}
        onCreated={(library) => {
          setIsAdding(false);

          void scanLibrary(library.id).then((scan) => {
            onAdded(library, scan?.jobId ?? null);
          });
        }}
      />
    </SetupStepFrame>
  );
};

AddLibrariesStep.displayName = 'AddLibrariesStep';

export { AddLibrariesStep };
