import { setAddingAProfile, useAddingAProfile } from '@ValenceClient/profiles/addingAProfile';
import { useEffect, useRef, useState } from 'react';
import {
  Plus as PlusFilledIcon,
  TriangleAlert as TriangleAlertFilledIcon,
} from '@keyline-icons/react/fill';
import { EasedSwap } from '@ValenceUI/EasedSwap';
import { cn } from '@ValenceUI/cn';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { TextField } from '@ValenceUI/TextField';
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
      <ul className="flex flex-col overflow-hidden rounded-xl bg-[var(--surface-hover)] in-[.valence-card-face]:rounded-none in-[.valence-card-face]:bg-transparent">
        {profiles.map((profile) => (
          <li
            key={profile.id}
            className={cn(
              'flex items-center gap-x-3.5 border-b border-[var(--surface-line)] py-3 ps-3 last:border-b-0 in-[.valence-card-face]:border-[var(--surface-card-line)] in-[.valence-card-face]:ps-4 in-[.valence-card-face]:last:border-b',
              menuFor === undefined ? 'pe-3' : 'pe-1.5',
            )}
          >
            <ProfileFace profile={profile} showsPin className="size-12 shrink-0 text-base" />

            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-[0.9375rem] font-medium text-text">
                {profile.name}
              </span>

              <span className="flex min-w-0 items-center gap-1 text-xs text-text-muted">
                <span className="truncate">{marksOf(profile).join(' · ')}</span>

                {profile.needsAPin === true ? (
                  <span
                    aria-hidden
                    className="flex shrink-0 items-center gap-1 font-medium text-warning"
                  >
                    <span aria-hidden className="font-normal text-text-muted">
                      ·
                    </span>
                    {say('screens.profileFace.pinSetupRequired')}
                    <Icon of={TriangleAlertFilledIcon} size={12} />
                  </span>
                ) : null}
              </span>
            </span>

            {menuFor?.(profile)}
          </li>
        ))}
      </ul>

      {profiles.length >= MOST_PROFILES ? (
        <p className="text-xs text-text-muted in-[.valence-card-face]:px-4 in-[.valence-card-face]:pb-4 in-[.valence-card-face]:pt-1">
          {say('screens.householdProfiles.anAccountHoldsSixProfiles')}
        </p>
      ) : (
        <EasedSwap showing={isOpen ? 'form' : 'button'}>
          {isOpen ? (
            <form
              noValidate
              className="flex flex-col gap-3 in-[.valence-card-face]:px-3 in-[.valence-card-face]:pb-3 in-[.valence-card-face]:pt-1"
              onSubmit={(event) => {
                event.preventDefault();
                void add();
              }}
            >
              <div className="flex items-center gap-2">
                <TextField
                  label={say('screens.setupWizard.householdStep.addSomebody')}
                  isLabelHidden
                  value={newcomer}
                  onValueChange={setNewcomer}
                  placeholder={say('common.name')}
                  autoComplete="off"
                  hasFocusOnMount
                  size="lg"
                  className="min-w-0 flex-1"
                />

                {mayMakeKids ? (
                  <SegmentedRow
                    label={say('screens.householdProfiles.ageGroup')}
                    size="sm"
                    items={[
                      { id: 'adult', label: say('screens.householdProfiles.adult') },
                      { id: 'child', label: say('screens.householdProfiles.child') },
                    ]}
                    value={isKids ? 'child' : 'adult'}
                    onSelect={(id) => {
                      setIsKids(id === 'child');
                    }}
                    className="h-9 p-1"
                  />
                ) : null}
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={close}>
                  {say('common.cancel')}
                </Button>

                <Button
                  type="submit"
                  variant="secondary"
                  isLoading={isAdding}
                  disabled={newcomer.trim() === ''}
                >
                  {say('common.add')}
                  <Icon of={PlusFilledIcon} size={16} />
                </Button>
              </div>
            </form>
          ) : (
            <div className="in-[.valence-card-face]:px-3 in-[.valence-card-face]:pb-3 in-[.valence-card-face]:pt-1">
              <Button
                ref={(button) => {
                  if (button !== null && isComingBack.current) {
                    isComingBack.current = false;
                    button.focus();
                  }
                }}
                variant="secondary"
                onClick={() => {
                  setIsOpen(true);
                }}
              >
                {say('screens.setupWizard.householdStep.addSomebody')}
                <Icon of={PlusFilledIcon} size={16} />
              </Button>
            </div>
          )}
        </EasedSwap>
      )}
    </div>
  );
};

ProfileRoster.displayName = 'ProfileRoster';

export { ProfileRoster };
