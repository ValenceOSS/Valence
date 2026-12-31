import { Check as CheckIcon, X as CrossIcon } from '@keyline-icons/react';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { cn } from '@ValenceLabs/core/functions/cn';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { t } from '@ValenceI18n/t';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import type { DoneStepProps } from '@ValenceScreens/components/SetupWizard/components/DoneStep/DoneStep.types';

const ROW_ARRIVES = [
  '[animation-delay:0.3s]',
  '[animation-delay:0.65s]',
  '[animation-delay:1s]',
  '[animation-delay:1.35s]',
  '[animation-delay:1.7s]',
] as const;

const MARK_ARRIVES = [
  '[animation-delay:0.5s]',
  '[animation-delay:0.85s]',
  '[animation-delay:1.2s]',
  '[animation-delay:1.55s]',
  '[animation-delay:1.9s]',
] as const;

/**
 * The last step of setting up, welcoming them to Valence, and under it what came of setting up: the account, the addresses trusted, the catalogue key, the libraries and
 * anything imported, each said as done or as left for later, arriving one row after another with a
 * tick or a cross, and the way into Valence. Where
 * the HTTPS choice needs the server started again, it says so before anybody finds out the hard way.
 *
 * @param username - The administrator's username, where this visit made it.
 * @param origins - The addresses trusted, where this visit set them.
 * @param hasCatalogueKey - Whether a catalogue key is set, where that is known.
 * @param libraryCount - How many libraries there are.
 * @param imported - What came across from another server, where that was asked.
 * @param restartRequired - Whether the server must be started again for the HTTPS choice to hold.
 * @param onFinish - Told to close setup and open Valence.
 */
const DoneStep = ({
  username,
  origins,
  hasCatalogueKey,
  libraryCount,
  imported,
  restartRequired,
  onFinish,
}: DoneStepProps) => {
  const lines: { id: string; isDone: boolean; text: string }[] = [
    ...(username === null
      ? []
      : [
          {
            id: 'account',
            isDone: true,
            text: t('screens.setupWizard.doneStep.yourAccountUsername', { username }),
          },
        ]),
    ...(origins.length === 0
      ? []
      : [
          {
            id: 'access',
            isDone: true,
            text: t('screens.setupWizard.doneStep.countTrustedAddresses', {
              count: origins.length,
            }),
          },
        ]),
    ...(hasCatalogueKey === null
      ? []
      : [
          {
            id: 'catalogue',
            isDone: hasCatalogueKey,
            text: hasCatalogueKey
              ? t('screens.setupWizard.doneStep.aCatalogueKeyIsSet')
              : t('screens.setupWizard.doneStep.noCatalogueKeyYet'),
          },
        ]),
    {
      id: 'libraries',
      isDone: libraryCount > 0,
      text:
        libraryCount > 0
          ? t('common.count.libraries', { count: libraryCount })
          : t('screens.setupWizard.doneStep.noLibrariesYet'),
    },
    ...(imported === null
      ? []
      : [
          {
            id: 'import',
            isDone: true,
            text:
              imported === 'server'
                ? t('screens.setupWizard.doneStep.importedFromYourOldServer')
                : imported === 'requests'
                  ? t('screens.setupWizard.doneStep.yourRequestingAppsAreConnected')
                  : t('screens.setupWizard.doneStep.startedFresh'),
          },
        ]),
  ];

  return (
    <SetupStepFrame
      title={t('common.welcomeToName', { name: t('common.valence') })}
      lead={t('screens.welcomeToValence.youAreAllSetYouCanChange')}
      actions={
        <Button variant="primary" morph={false} onClick={onFinish}>
          {t('screens.welcomeToValence.startWatching')}
        </Button>
      }
    >
      <Card padding="none">
        <List inset>
          {lines.map((line, at) => (
            <ListRow
              key={line.id}
              title={line.text}
              className={cn(
                'animate-[v-letter-fade_0.4s_ease-out_both]',
                ROW_ARRIVES[at] ?? ROW_ARRIVES[4],
              )}
              media={
                <span
                  className={cn(
                    'flex origin-center animate-[v-letter-bubble_0.5s_var(--ease-bounce)_both] motion-reduce:animate-[v-letter-fade_0.2s_ease-out_both]',
                    line.isDone ? 'text-text' : 'text-muted',
                    MARK_ARRIVES[at] ?? MARK_ARRIVES[4],
                  )}
                >
                  <Icon of={line.isDone ? CheckIcon : CrossIcon} />
                </span>
              }
            />
          ))}
        </List>
      </Card>

      {restartRequired ? (
        <Alert tone="warning" title={t('screens.setupWizard.doneStep.startValenceAgain')}>
          {t('screens.setupWizard.doneStep.theHttpsChoiceHoldsOnceItStartsAgain')}
        </Alert>
      ) : null}
    </SetupStepFrame>
  );
};

DoneStep.displayName = 'DoneStep';

export { DoneStep };
