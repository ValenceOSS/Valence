import { setAddingAProfile, useAddingAProfile } from '@ValenceClient/profiles/addingAProfile';
import { useEffect, useRef, useState } from 'react';
import {
  Plus as PlusFilledIcon,
  TriangleAlert as TriangleAlertFilledIcon,
} from '@keyline-icons/react/fill';
import { AnimatedHeight } from '@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { MOST_PROFILES } from '@ValenceContracts/constants/MOST_PROFILES';
import { colourOfTheNextProfile } from '@ValenceContracts/functions/colourOfTheNextProfile';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import type { ProfileRosterProps } from './ProfileRoster.types';
import { marksOf } from '@ValenceClient/profiles/marksOf';
import { say } from '@ValenceI18n/say';

/**
 * The profiles on an account, each with what it is — a child or an adult, the owner, a PIN, no
 * requests, or that it needs a PIN — said quietly under its name, and a
 * button that opens a way to add another until the account is full, already open where somebody asked
 * to add one from elsewhere, and given the focus back once the way is put away; wherever profiles
 * are listed, they read the same.
 *
 * @param profiles - The profiles, owner first.
 * @param menuFor - What may be done to a profile, drawn at the end of its row, where anything may.
 * @param mayMakeKids - Whether a profile may be made a kids' one as it is added.
 * @param onAdd - Adds a profile with the name and colour given, and whether it is a kids' one,
 *   saying whether it was added.
 */
const ProfileRoster = ({ profiles, menuFor, mayMakeKids = false, onAdd }: ProfileRosterProps) => {
  const [newcomer, setNewcomer] = useState('');
  const [isKids, setIsKids] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const isAsked = useAddingAProfile();
  const isComingBack = useRef(false);

  useEffect(() => {
    if (isAsked) {
      setIsOpen(true);
      setAddingAProfile(false);
    }
  }, [isAsked]);

  const close = () => {
    isComingBack.current = true;
    setNewcomer('');
    setIsKids(false);
    setIsOpen(false);
  };

  const add = async () => {
    const wanted = newcomer.trim();

    if (wanted === '') {
      return;
    }

    setIsAdding(true);

    const isAdded = await onAdd(wanted, colourOfTheNextProfile(profiles.length), isKids);

    setIsAdding(false);

    if (isAdded) {
      close();
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border">
        {profiles.map((profile) => (
          <li key={profile.id}>
            <ListRow
              inline
              title={profile.name}
              media={<ProfileFace profile={profile} showsPin className="size-12 text-base" />}
              description={
                <span className="flex min-w-0 items-center gap-1">
                  <span className="truncate">{marksOf(profile).join(' · ')}</span>

                  {profile.needsAPin === true ? (
                    <span
                      aria-hidden
                      className="flex shrink-0 items-center gap-1 font-medium text-warning-ink"
                    >
                      <span aria-hidden className="font-normal text-muted">
                        ·
                      </span>
                      {say('screens.profileFace.pinSetupRequired')}
                      <Icon of={TriangleAlertFilledIcon} size={12} />
                    </span>
                  ) : null}
                </span>
              }
            >
              {menuFor?.(profile)}
            </ListRow>
          </li>
        ))}
      </ul>

      {profiles.length >= MOST_PROFILES ? (
        <p className="text-xs text-muted">
          {say('screens.householdProfiles.anAccountHoldsSixProfiles')}
        </p>
      ) : (
        <AnimatedHeight>
          {isOpen ? (
            <form
              noValidate
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void add();
              }}
            >
              <div className="flex items-center gap-2">
                <Field
                  label={say('screens.setupWizard.householdStep.addSomebody')}
                  hideLabel
                  className="min-w-0 flex-1"
                >
                  <Input
                    value={newcomer}
                    onValueChange={setNewcomer}
                    placeholder={say('common.name')}
                    autoComplete="off"
                    autoFocus
                  />
                </Field>

                {mayMakeKids ? (
                  <ToggleGroup
                    label={say('screens.householdProfiles.ageGroup')}
                    size="sm"
                    value={isKids ? 'child' : 'adult'}
                    onValueChange={(id) => {
                      setIsKids(id === 'child');
                    }}
                  >
                    <Toggle value="adult">{say('screens.householdProfiles.adult')}</Toggle>
                    <Toggle value="child">{say('screens.householdProfiles.child')}</Toggle>
                  </ToggleGroup>
                ) : null}
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={close}>
                  {say('common.cancel')}
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  icon={PlusFilledIcon}
                  loading={isAdding}
                  disabled={newcomer.trim() === ''}
                >
                  {say('common.add')}
                </Button>
              </div>
            </form>
          ) : (
            <Button
              ref={(button) => {
                if (button !== null && isComingBack.current) {
                  isComingBack.current = false;
                  button.focus();
                }
              }}
              variant="secondary"
              icon={PlusFilledIcon}
              onClick={() => {
                setIsOpen(true);
              }}
            >
              {say('screens.setupWizard.householdStep.addSomebody')}
            </Button>
          )}
        </AnimatedHeight>
      )}
    </div>
  );
};

ProfileRoster.displayName = 'ProfileRoster';

export { ProfileRoster };
