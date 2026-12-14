import { useQuery } from '@tanstack/react-query';
import { ArrowRight as ArrowRightIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SettingList } from '@ValenceUI/SettingList';
import { Spinner } from '@ValenceUI/Spinner';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { say } from '@ValenceI18n/say';
import { IdentityRows } from '@ValenceScreens/components/IdentityRows/IdentityRows';
import { LanguageRow } from '@ValenceScreens/components/LanguageRow/LanguageRow';
import { DeviceLookRows } from '@ValenceScreens/components/DeviceLookRows/DeviceLookRows';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import type { ProfileStepProps } from './ProfileStep.types';

/**
 * The administrator's own profile, edited with the same rows their account offers: the name
 * everybody sees, their face and its colour, the language they speak, and how Valence looks and
 * moves for them. Each is kept the moment it is changed, to the very profile the account section
 * edits later, so going on only moves to the next step.
 *
 * @param onContinue - Told to go on.
 */
const ProfileStep = ({ onContinue }: ProfileStepProps) => {
  const asked = useQuery(profileQueries.watching());

  return (
    <SetupStepFrame
      title={say('screens.setupWizard.profileStep.yourProfile')}
      lead={say('screens.setupWizard.profileStep.howYouAppearHere')}
      actions={
        <Button variant="confirm" size="lg" disabled={asked.isPending} onClick={onContinue}>
          {say('common.continue')}
          <Icon of={ArrowRightIcon} size={16} />
        </Button>
      }
    >
      {asked.isPending ? (
        <Spinner size="sm" label={say('screens.setupWizard.profileStep.readingYourProfile')} />
      ) : (
        <SettingList>
          <IdentityRows />
          <LanguageRow />
          <DeviceLookRows />
        </SettingList>
      )}
    </SetupStepFrame>
  );
};

ProfileStep.displayName = 'ProfileStep';

export { ProfileStep };
