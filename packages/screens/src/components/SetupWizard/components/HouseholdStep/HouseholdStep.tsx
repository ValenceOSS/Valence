import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { createProfile } from '@ValenceClient/profiles/fetchProfiles';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { t } from '@ValenceI18n/t';
import { ForgetProfileButton } from '@ValenceScreens/components/ForgetProfileButton/ForgetProfileButton';
import { PasskeyOffer } from '@ValenceScreens/components/PasskeyOffer/PasskeyOffer';
import { ProfileRoster } from '@ValenceScreens/components/ProfileRoster/ProfileRoster';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import type { ProfileColour } from '@ValenceContracts/schemas/ViewerProfile';
import type { HouseholdStepProps } from '@ValenceScreens/components/SetupWizard/components/HouseholdStep/HouseholdStep.types';

/**
 * The people who watch on this account, each with a profile of their own, and a passkey for
 * signing in. The person setting up already chose their own name and picture on the step before,
 * and the account goes by those until somebody gives it its own. The same list, added to and taken
 * from the same way, as the first sign-in of any other account.
 *
 * @param onBack - Told to go back to the profile.
 * @param onContinue - Told to go on.
 */
const HouseholdStep = ({ onBack, onContinue }: HouseholdStepProps) => {
  const cache = useQueryClient();
  const people = useQuery(profileQueries.list());
  const [problem, setProblem] = useState<string | null>(null);

  const readPeople = async () => {
    await cache.invalidateQueries({ queryKey: profileQueries.key });
    await cache.invalidateQueries({ queryKey: sessionQueries.key });
  };

  const add = async (name: string, colour: ProfileColour): Promise<boolean> => {
    setProblem(null);

    const isAdded = await createProfile(name, colour);

    if (!isAdded) {
      setProblem(t('screens.setupWizard.householdStep.thatPersonCouldNotBeAdded'));

      return false;
    }

    await readPeople();

    return true;
  };

  return (
    <SetupStepFrame
      title={t('screens.setupWizard.householdStep.whoWatchesHereHeading')}
      lead={t('screens.setupWizard.householdStep.eachPersonGetsAProfile')}
      onBack={onBack}
      actions={
        <Button variant="primary" morph={false} disabled={people.isPending} onClick={onContinue}>
          {t('common.continue')}
        </Button>
      }
    >
      {people.isPending ? (
        <Spinner label={t('screens.profileGate.readingWhoIsHere')} />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <ProfileRoster
              profiles={people.data?.profiles ?? []}
              menuFor={(profile) => (
                <ForgetProfileButton
                  profile={profile}
                  onForgotten={() => {
                    void readPeople();
                  }}
                />
              )}
              onAdd={add}
            />

            {problem === null ? null : <Alert tone="error" title={problem} />}
          </div>

          <Section title={t('screens.householdOnboarding.passkey')}>
            <p className="text-sm text-muted">
              {t('screens.householdOnboarding.aPasskeyIsOptional')}
            </p>

            <PasskeyOffer />
          </Section>
        </>
      )}
    </SetupStepFrame>
  );
};

HouseholdStep.displayName = 'HouseholdStep';

export { HouseholdStep };
