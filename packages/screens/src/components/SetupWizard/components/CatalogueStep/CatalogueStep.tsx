import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheck as CircleCheckIcon } from '@keyline-icons/react';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { saveCatalogueKey } from '@ValenceClient/admin/fetchAdmin';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { t } from '@ValenceI18n/t';
import { Sentence } from '@ValenceScreens/components/Sentence/Sentence';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import type { CatalogueStepProps } from '@ValenceScreens/components/SetupWizard/components/CatalogueStep/CatalogueStep.types';

const CATALOGUE_KEY_PAGE = 'https://www.themoviedb.org/settings/api';

/**
 * The key titles, artwork, years and ratings are looked up with. Without one a library is a list of
 * file names, so it is asked for before the first library is read; a key the server was started
 * with already counts, and it can be left for later.
 *
 * @param onBack - Told to go back to the household.
 * @param onSaved - Told once a key is saved, or one was there already.
 * @param onSkip - Told to go on without one.
 */
const CatalogueStep = ({ onBack, onSaved, onSkip }: CatalogueStepProps) => {
  const cache = useQueryClient();
  const overview = useQuery(adminQueries.overview());
  const [key, setKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const hasKey = overview.data?.settings.hasCatalogueKey === true;

  const save = async () => {
    setIsSaving(true);
    setProblem(null);

    const saved = await saveCatalogueKey(key.trim());

    setIsSaving(false);

    if (!saved) {
      setProblem(t('screens.adminArea.settingsPanel.theCatalogueKeyCouldNotBe'));

      return;
    }

    await cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
    onSaved();
  };

  return (
    <SetupStepFrame
      title={t('screens.setupWizard.catalogueStep.titlesAndArtwork')}
      lead={t('screens.setupWizard.catalogueStep.valenceLooksTitlesUpInTmdb')}
      onBack={onBack}
      actions={
        hasKey ? (
          <Button variant="primary" morph={false} onClick={onSaved}>
            {t('common.continue')}
          </Button>
        ) : (
          <>
            <Button
              variant="primary"
              morph={false}
              loading={isSaving}
              disabled={key.trim() === ''}
              onClick={() => {
                void save();
              }}
            >
              {t('screens.setupWizard.catalogueStep.saveAndContinue')}
            </Button>

            <Button morph={false} disabled={isSaving} onClick={onSkip}>
              {t('screens.setupWizard.skipForNow')}
            </Button>
          </>
        )
      }
    >
      {overview.isPending ? (
        <Spinner label={t('screens.setupWizard.catalogueStep.checkingForAKey')} />
      ) : hasKey ? (
        <Alert
          tone="success"
          icon={CircleCheckIcon}
          title={t('screens.setupWizard.catalogueStep.aKeyIsAlreadySet')}
        >
          {t('screens.setupWizard.catalogueStep.itCanBeChangedInSettings')}
        </Alert>
      ) : (
        <form
          noValidate
          className="flex w-full flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();

            if (key.trim() !== '') {
              void save();
            }
          }}
        >
          <Field
            label={t('screens.adminArea.settingsPanel.catalogueKey')}
            description={
              <Sentence
                words="screens.setupWizard.catalogueStep.getAFreeKeyFromTmdb"
                fillings={{
                  link: <Link href={CATALOGUE_KEY_PAGE}>{t('common.getAFreeKey')}</Link>,
                }}
              />
            }
            {...(problem === null ? {} : { error: problem })}
          >
            <Input
              type="password"
              value={key}
              onValueChange={setKey}
              placeholder={t('screens.adminArea.settingsPanel.pasteAKey')}
              autoComplete="off"
            />
          </Field>
        </form>
      )}
    </SetupStepFrame>
  );
};

CatalogueStep.displayName = 'CatalogueStep';

export { CatalogueStep };
