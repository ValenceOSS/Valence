import { useState } from 'react';
import {
  Inbox as InboxIcon,
  Server as ServerIcon,
  Sparkles as SparklesIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { t } from '@ValenceI18n/t';
import { ImportWizard } from '@ValenceScreens/components/ImportWizard/ImportWizard';
import { ArrImportStep } from '@ValenceScreens/components/ImportWizard/components/ArrImportStep/ArrImportStep';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import type { ImportedFrom } from '@ValenceScreens/components/SetupWizard/SetupWizard.types';
import type { ImportFromStepProps } from '@ValenceScreens/components/SetupWizard/components/ImportFromStep/ImportFromStep.types';

type Stage = 'choosing' | 'server' | 'requests';

/**
 * Whether anything comes across from another server, and if it does, the bringing across itself,
 * followed here rather than on a page of its own: Jellyfin, Emby or Plex through the whole import,
 * or only the requesting apps. Starting fresh is as good an answer as either.
 *
 * @param onBack - Told to go back a step.
 * @param onDone - Told what came across, once it has.
 */
const ImportFromStep = ({ onBack, onDone }: ImportFromStepProps) => {
  const [chosen, setChosen] = useState<ImportedFrom>('fresh');
  const [stage, setStage] = useState<Stage>('choosing');

  if (stage === 'server') {
    return (
      <SetupStepFrame
        title={t('screens.setupWizard.importStep.fromJellyfinEmbyOrPlex')}
        lead={
          <span className="flex flex-col items-start gap-3">
            {t('screens.setupWizard.importStep.nothingOnTheOldServerChanges')}
            <span className="flex flex-wrap gap-2">
              <Button
                morph={false}
                onClick={() => {
                  setStage('choosing');
                }}
              >
                {t('screens.setupWizard.importStep.chooseAgain')}
              </Button>
              <Button
                morph={false}
                onClick={() => {
                  onDone('fresh');
                }}
              >
                {t('screens.setupWizard.importStep.finishWithoutImporting')}
              </Button>
            </span>
          </span>
        }
      >
        <ImportWizard
          onFinished={() => {
            onDone('server');
          }}
        />
      </SetupStepFrame>
    );
  }

  if (stage === 'requests') {
    return (
      <SetupStepFrame
        title={t('screens.setupWizard.importStep.yourRequestingApps')}
        lead={t('screens.setupWizard.importStep.radarrSonarrLidarrProwlarrAndSeerr')}
      >
        <ArrImportStep
          onDone={() => {
            onDone('requests');
          }}
          onSkip={() => {
            setStage('choosing');
          }}
        />
      </SetupStepFrame>
    );
  }

  return (
    <SetupStepFrame
      title={t('screens.setupWizard.steps.importFromAnotherServer')}
      lead={t('screens.setupWizard.importStep.comingFromAnotherServer')}
      onBack={onBack}
      actions={
        <Button
          variant="primary"
          morph={false}
          onClick={() => {
            if (chosen === 'fresh') {
              onDone('fresh');

              return;
            }

            setStage(chosen);
          }}
        >
          {chosen === 'fresh'
            ? t('screens.setupWizard.importStep.startFresh')
            : t('common.continue')}
        </Button>
      }
    >
      <RadioGroup
        look="tiles"
        label={t('screens.setupWizard.steps.importFromAnotherServer')}
        hideLabel
        value={chosen}
        onValueChange={(id) => {
          setChosen(id === 'server' || id === 'requests' ? id : 'fresh');
        }}
      >
        <Radio
          value="fresh"
          picture={<Icon of={SparklesIcon} />}
          label={t('screens.setupWizard.importStep.startFresh')}
          description={t('screens.setupWizard.importStep.nothingToImport')}
        />
        <Radio
          value="server"
          picture={<Icon of={ServerIcon} />}
          label={t('screens.setupWizard.importStep.fromJellyfinEmbyOrPlex')}
          description={t('screens.setupWizard.importStep.peopleWatchingAndLibraries')}
        />
        <Radio
          value="requests"
          picture={<Icon of={InboxIcon} />}
          label={t('screens.setupWizard.importStep.onlyMyRequestingApps')}
          description={t('screens.setupWizard.importStep.radarrSonarrLidarrProwlarrAndSeerr')}
        />
      </RadioGroup>
    </SetupStepFrame>
  );
};

ImportFromStep.displayName = 'ImportFromStep';

export { ImportFromStep };
