import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@ValenceUI/Dialog';
import { Form } from '@ValenceUI/Form';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { PinField } from '@ValenceUI/PinField';
import { TextField } from '@ValenceUI/TextField';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import { checkThePassword } from '@ValenceClient/profiles/checkThePassword';
import { letGoOfTheProfile } from '@ValenceClient/profiles/letGoOfTheProfile';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { PIN_DIGITS } from '@ValenceContracts/constants/PIN_DIGITS';
import { useChoosingAPin } from '@ValenceClient/profiles/useChoosingAPin';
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
 * password and a new PIN, twice, where parental controls need it to have one and it has none. The
 * PIN goes the moment its last digit is in.
 *
 * @param profile - The profile being switched to, or nothing while none is.
 * @param onClose - Told to put it away, once switched or given up on.
 */
const SwitchProfileDialog = ({ profile, onClose }: SwitchProfileDialogProps) => {
  const cache = useQueryClient();
  const [asking, setAsking] = useState<Asking>(() => firstAskOf(profile));
  const [pin, setPin] = useState('');
  const choosing = useChoosingAPin();
  const [password, setPassword] = useState('');
  const [hasThePassword, setHasThePassword] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [wrongs, setWrongs] = useState(0);
  const { reset, startAfresh } = choosing;
  const passwordTurn = useRef(0);

  useEffect(() => {
    passwordTurn.current += 1;
    setIsAsking(false);
    setAsking(firstAskOf(profile));
    setPin('');
    startAfresh();
    setWrongs(0);
    setPassword('');
    setHasThePassword(false);
    setProblem(null);
  }, [profile, startAfresh]);

  if (profile === null) {
    return null;
  }

  const isNew = asking.kind !== 'pin';
  const asksThePassword = asking.kind === 'password' && !hasThePassword;
  const title = say('screens.appShell.switchToName', { name: profile.name });
  const detail =
    asking.kind === 'pin' || (asking.kind === 'password' && hasThePassword)
      ? undefined
      : (asking.why ??
        (asking.kind === 'password'
          ? say('screens.whoIsWatching.enterThePasswordToChoose', { name: profile.name })
          : undefined));
  const shown =
    problem ?? (choosing.isMismatched ? say('screens.whoIsWatching.thosePinsDoNotMatch') : null);

  /**
   * Checks the PIN or password first, letting go of what the current profile was doing only once
   * the server will take the choice, so a wrong PIN leaves everything as it was.
   *
   * @param typed - The PIN, or the new PIN once it has been typed twice alike.
   */
  const ask = async (typed: string) => {
    setIsAsking(true);
    setProblem(null);

    const proof =
      asking.kind === 'pin'
        ? { pin: typed }
        : asking.kind === 'password'
          ? { password, newPin: typed }
          : { newPin: typed };
    const checked = await chooseProfile(profile.id, proof, true);

    if (checked.kind === 'chosen') {
      await letGoOfTheProfile();
    }

    const choice = checked.kind === 'chosen' ? await chooseProfile(profile.id, proof) : checked;

    setIsAsking(false);

    if (choice.kind !== 'chosen') {
      setPin('');
      reset();
    }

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
        } else {
          setProblem(choice.reason);
          setWrongs((made) => made + 1);
          setHasThePassword(false);
        }
        break;
      case 'needsPin':
        setProblem(choice.reason ?? say('error.profiles.thatPinIsWrong'));
        setWrongs((made) => made + 1);
        break;
      case 'waiting':
      case 'refused':
        setProblem(choice.reason);
        setWrongs((made) => made + 1);

        if (asking.kind === 'password') {
          setPassword('');
          setHasThePassword(false);
        }
        break;
    }
  };

  /**
   * Checks the account's password before the new PIN is asked for, so a wrong one is said at once.
   */
  const takeThePassword = async () => {
    const turn = passwordTurn.current;

    setIsAsking(true);
    setProblem(null);

    const why = await checkThePassword(profile.id, password);

    if (turn !== passwordTurn.current) {
      return;
    }

    setIsAsking(false);

    if (why === null) {
      setHasThePassword(true);
    } else {
      setProblem(why);
    }
  };

  return (
    <Dialog label={title} isOpen onClose={onClose}>
      <DialogTitle
        size="compact"
        title={title}
        {...(detail === undefined ? {} : { detail, isDetailWrapped: true })}
      />

      {asksThePassword ? (
        <Form
          label={title}
          isDialog
          onSubmit={(event) => {
            event.preventDefault();

            if (password !== '' && !isAsking) {
              void takeThePassword();
            }
          }}
        >
          <DialogContent>
            <TextField
              label={say('common.password')}
              type="password"
              value={password}
              onValueChange={(typed) => {
                setProblem(null);
                setPassword(typed);
              }}
              autoComplete="current-password"
              hasFocusOnMount
              {...(problem === null ? {} : { error: problem })}
            />
          </DialogContent>

          <DialogFooter
            dismiss={{ label: say('common.cancel'), onChoose: onClose }}
            confirm={{
              label: say('common.continue'),
              isSubmit: true,
              isDisabled: password === '',
              isLoading: isAsking,
            }}
          />
        </Form>
      ) : (
        <>
          <DialogContent>
            <PinField
              label={
                !isNew
                  ? say('screens.whoIsWatching.pin')
                  : choosing.isAgain
                    ? say('screens.whoIsWatching.typeThePinAgain')
                    : say('screens.whoIsWatching.newPin')
              }
              digits={PIN_DIGITS}
              isNew={isNew}
              value={isNew ? choosing.typed : pin}
              onValueChange={(typed) => {
                setProblem(null);

                if (isNew) {
                  choosing.type(typed);
                } else {
                  setPin(typed);
                }
              }}
              onFull={(typed) => {
                const sent = isNew ? choosing.full(typed) : typed;

                if (sent !== null) {
                  void ask(sent);
                }
              }}
              {...(shown === null ? {} : { error: shown })}
              wrongs={wrongs + choosing.misses}
              isDisabled={isAsking}
              hasFocusOnMount
            />
          </DialogContent>

          <DialogFooter dismiss={{ label: say('common.cancel'), onChoose: onClose }} />
        </>
      )}
    </Dialog>
  );
};

SwitchProfileDialog.displayName = 'SwitchProfileDialog';

export { SwitchProfileDialog };
