import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@ValenceUI/Dialog';
import { Form } from '@ValenceUI/Form';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { PinField } from '@ValenceUI/PinField';
import { TextField } from '@ValenceUI/TextField';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import { letGoOfTheProfile } from '@ValenceClient/profiles/letGoOfTheProfile';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { isAPin } from '@ValenceContracts/functions/isAPin';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { SwitchProfileDialogProps } from './SwitchProfileDialog.types';
import { say } from '@ValenceI18n/say';

type Asking = { kind: 'pin' } | { kind: 'newPin' | 'password'; why: string | null };

/**
 * What a profile is first asked for: the account's password and a new PIN where parental controls
 * need it to have one, otherwise its PIN.
 *
 * @param profile - The profile being switched to.
 * @returns What to ask for.
 */
const firstAskOf = (profile: ViewerProfile | null): Asking =>
  profile?.needsAPin === true ? { kind: 'password', why: null } : { kind: 'pin' };

/**
 * Asks for what a profile needs over whatever is showing and switches to it once that is right, so
 * moving between profiles never goes back by the wall: its PIN where it has one, or the account's
 * password and a new PIN, twice, where parental controls need it to have one and it has none.
 *
 * @param profile - The profile being switched to, or nothing while none is.
 * @param onClose - Told to put it away, once switched or given up on.
 */
const SwitchProfileDialog = ({ profile, onClose }: SwitchProfileDialogProps) => {
  const cache = useQueryClient();
  const [asking, setAsking] = useState<Asking>(() => firstAskOf(profile));
  const [pin, setPin] = useState('');
  const [again, setAgain] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    setAsking(firstAskOf(profile));
    setPin('');
    setAgain('');
    setPassword('');
    setProblem(null);
  }, [profile]);

  if (profile === null) {
    return null;
  }

  const isNew = asking.kind !== 'pin';
  const isReady =
    isAPin(pin) &&
    (!isNew || pin === again) &&
    (asking.kind !== 'password' || password !== '') &&
    !isAsking;
  const title = say('screens.appShell.switchToName', { name: profile.name });
  const detail =
    asking.kind === 'pin'
      ? undefined
      : (asking.why ??
        (asking.kind === 'password'
          ? say('screens.whoIsWatching.enterThePasswordToChoose', { name: profile.name })
          : undefined));

  /**
   * Checks the PIN or password first, letting go of what the current profile was doing only once
   * the server will take the choice, so a wrong PIN leaves everything as it was.
   */
  const ask = async () => {
    setIsAsking(true);
    setProblem(null);

    const proof =
      asking.kind === 'pin'
        ? { pin }
        : asking.kind === 'password'
          ? { password, newPin: pin }
          : { newPin: pin };
    const checked = await chooseProfile(profile.id, proof, true);

    if (checked.kind === 'chosen') {
      await letGoOfTheProfile();
    }

    const choice = checked.kind === 'chosen' ? await chooseProfile(profile.id, proof) : checked;

    setIsAsking(false);

    switch (choice.kind) {
      case 'chosen':
        await cache.invalidateQueries({ queryKey: profileQueries.key });
        onClose();
        break;
      case 'needsNewPin':
      case 'needsPassword':
        if (asking.kind === 'pin') {
          setAsking({
            kind: choice.kind === 'needsNewPin' ? 'newPin' : 'password',
            why: choice.reason,
          });
          setPin('');
          setAgain('');
        } else {
          setProblem(choice.reason);
        }
        break;
      case 'needsPin':
        setPin('');
        setProblem(choice.reason ?? say('error.profiles.thatPinIsWrong'));
        break;
      case 'waiting':
      case 'refused':
        setProblem(choice.reason);
        break;
    }
  };

  return (
    <Dialog label={title} isOpen onClose={onClose}>
      <DialogTitle
        size="compact"
        title={title}
        {...(detail === undefined ? {} : { detail, isDetailWrapped: true })}
      />

      <Form
        label={title}
        isDialog
        onSubmit={(event) => {
          event.preventDefault();

          if (isReady) {
            void ask();
          }
        }}
      >
        <DialogContent className="flex flex-col gap-4">
          {asking.kind === 'password' ? (
            <TextField
              label={say('common.password')}
              type="password"
              value={password}
              onValueChange={setPassword}
              autoComplete="current-password"
              hasFocusOnMount
              {...(problem === null ? {} : { error: problem })}
            />
          ) : null}

          <PinField
            label={isNew ? say('screens.whoIsWatching.newPin') : say('screens.whoIsWatching.pin')}
            {...(isNew ? { description: say('screens.whoIsWatching.fourToEightDigits') } : {})}
            isNew={isNew}
            value={pin}
            onValueChange={setPin}
            hasFocusOnMount={asking.kind !== 'password'}
            {...(problem === null || isNew ? {} : { error: problem })}
          />

          {isNew ? (
            <PinField
              label={say('screens.whoIsWatching.typeThePinAgain')}
              isNew
              value={again}
              onValueChange={setAgain}
              {...(again !== '' && again !== pin
                ? { error: say('screens.whoIsWatching.thosePinsDoNotMatch') }
                : problem === null || asking.kind === 'password'
                  ? {}
                  : { error: problem })}
            />
          ) : null}
        </DialogContent>

        <DialogFooter
          dismiss={{ label: say('common.cancel'), onChoose: onClose }}
          confirm={{
            label: say('common.continue'),
            isSubmit: true,
            isLoading: isAsking,
            isDisabled: !isReady,
          }}
        />
      </Form>
    </Dialog>
  );
};

SwitchProfileDialog.displayName = 'SwitchProfileDialog';

export { SwitchProfileDialog };
