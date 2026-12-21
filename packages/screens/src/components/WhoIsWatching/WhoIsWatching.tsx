import { useRef, useState } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  LogOut as LogOutIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import { PinField } from '@ValenceUI/PinField';
import { TextField } from '@ValenceUI/TextField';
import { Form } from '@ValenceUI/Form';
import {
  liquidSpring,
  revealTransition,
  revealVariants,
  staggerVariants,
  stillTransition,
} from '@ValenceUI/animations/reveal';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import { checkThePassword } from '@ValenceClient/profiles/checkThePassword';
import { sayWhoseProfiles } from '@ValenceClient/profiles/sayWhoseProfiles';
import type { ProfileChoice } from '@ValenceClient/profiles/chooseProfile';
import { lightsOfAColour } from '@ValenceScreens/library/lightsOfAColour';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { ChoosingStep } from '@ValenceClient/profiles/ChoosingStep';
import { WayInMark } from '@ValenceScreens/components/WayInMark/WayInMark';
import type { WhoIsWatchingProps } from './WhoIsWatching.types';
import { say } from '@ValenceI18n/say';
import { PIN_DIGITS } from '@ValenceContracts/constants/PIN_DIGITS';
import { useChoosingAPin } from '@ValenceClient/profiles/useChoosingAPin';

const ARRIVING = '[html[data-face-arriving]_&]:opacity-0';

/**
 * Asks who is watching on this device, once somebody has signed in to an account more than one
 * person shares: the account's profiles, and then a profile's PIN where it has one. The owner of an
 * account that can do more than watch is asked to choose a PIN the first time others share it, and
 * anybody who forgot a PIN can choose a new one with the account's password. Whoever is holding the
 * device can sign the account out from here, without knowing anybody's PIN.
 *
 * @param name - What this server calls itself, shown as the mark above the faces.
 * @param profiles - The profiles on the account.
 * @param askingFor - A profile somebody already picked elsewhere, whose PIN is asked for first.
 * @param arriving - The profile whose face is flying in from the way in, which lands on its own face
 *   here and keeps that face hidden until it does.
 * @param onChosen - Called with the profile once it is chosen.
 * @param onSignOut - Told to sign the account out of this device.
 */
const WhoIsWatching = ({
  name,
  profiles,
  askingFor,
  arriving,
  onChosen,
  onSignOut,
}: WhoIsWatchingProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const move = prefersReducedMotion === true ? stillTransition : liquidSpring;
  const [step, setStep] = useState<ChoosingStep>(() => {
    const picked = profiles.find((profile) => profile.id === askingFor);

    return picked?.hasPin === true ? { kind: 'pin', profile: picked } : { kind: 'faces' };
  });
  const [pin, setPin] = useState('');
  const choosing = useChoosingAPin();
  const [wrongs, setWrongs] = useState(0);
  const [password, setPassword] = useState('');
  const [hasThePassword, setHasThePassword] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [round, setRound] = useState(0);
  const passwordTurn = useRef(0);

  const clear = () => {
    passwordTurn.current += 1;
    setIsAsking(false);
    setPin('');
    choosing.reset();
    setPassword('');
    setHasThePassword(false);
    setProblem(null);
  };

  const settle = (profile: ViewerProfile, choice: ProfileChoice, hadAPin: boolean) => {
    setIsAsking(false);

    if (choice.kind !== 'chosen' && hadAPin) {
      setWrongs((made) => made + 1);
      choosing.reset();
    }

    switch (choice.kind) {
      case 'chosen':
        onChosen(choice.profile);
        break;
      case 'needsPin':
        setStep({ kind: 'pin', profile });
        setPin('');
        setProblem(choice.reason);
        break;
      case 'needsNewPin':
        clear();
        setStep({ kind: 'newPin', profile, why: choice.reason });
        break;
      case 'needsPassword':
        clear();
        setStep({ kind: 'forgot', profile, why: choice.reason });
        break;
      case 'waiting':
      case 'refused':
        setPin('');
        setProblem(choice.reason);

        if (step.kind === 'forgot') {
          setPassword('');
          setHasThePassword(false);
        }
        break;
    }
  };

  const ask = async (profile: ViewerProfile, proof: Parameters<typeof chooseProfile>[1]) => {
    setIsAsking(true);
    setProblem(null);
    settle(
      profile,
      await chooseProfile(profile.id, proof),
      proof?.pin !== undefined || proof?.newPin !== undefined,
    );
  };

  /**
   * Checks the account's password before the new PIN is asked for, so a wrong one is said at once.
   *
   * @param profile - Whose PIN was forgotten.
   */
  const takeThePassword = async (profile: ViewerProfile) => {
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

  const pick = (profile: ViewerProfile) => {
    clear();
    choosing.startAfresh();
    setWrongs(0);

    if (profile.hasPin) {
      setStep({ kind: 'pin', profile });

      return;
    }

    void ask(profile, {});
  };

  const chosen = step.kind === 'faces' ? null : step.profile;
  const isSettingAPin = step.kind === 'newPin' || step.kind === 'forgot';
  const asksThePassword = step.kind === 'forgot' && !hasThePassword;
  const shown =
    problem ?? (choosing.isMismatched ? say('screens.whoIsWatching.thosePinsDoNotMatch') : null);

  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center gap-8 overflow-y-auto px-6 pb-28 pt-16">
      <WayInBackground lights={chosen === null ? [] : lightsOfAColour(chosen.colour)} />

      {chosen === null ? (
        <motion.div
          key="faces"
          variants={staggerVariants}
          initial="hidden"
          animate="shown"
          className="flex w-full flex-col items-center gap-12"
        >
          <WayInMark name={name} isSmall />

          <motion.h1
            variants={revealVariants(prefersReducedMotion)}
            transition={revealTransition(prefersReducedMotion, 'heavy')}
            className="text-[clamp(1.75rem,5vw,3rem)] font-semibold tracking-[-0.04em] text-text"
          >
            {sayWhoseProfiles(profiles)}
          </motion.h1>

          <motion.ul
            variants={staggerVariants}
            className="flex w-full max-w-4xl flex-wrap items-start justify-center gap-6 sm:gap-10"
          >
            {profiles.map((profile) => (
              <motion.li
                key={profile.id}
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion)}
              >
                <motion.button
                  type="button"
                  layoutId={`chosen-${round.toString()}-${profile.id}`}
                  transition={move}
                  disabled={isAsking}
                  onClick={() => {
                    pick(profile);
                  }}
                  {...(prefersReducedMotion === true
                    ? {}
                    : { whileHover: { y: -8 }, whileTap: { scale: 0.97 } })}
                  className="flex w-24 flex-col-reverse items-center gap-3 sm:w-32"
                >
                  <span className="flex w-full flex-col items-center gap-0.5">
                    <span className="w-full truncate text-center text-sm text-text-muted">
                      {profile.name}
                    </span>

                    {profile.needsAPin === true ? (
                      <span aria-hidden className="text-xs text-text-muted">
                        {say('screens.profileFace.pinSetupRequired')}
                      </span>
                    ) : null}
                  </span>

                  <span
                    data-face-lands={profile.id === arriving ? true : undefined}
                    className={cn('relative w-full', profile.id === arriving ? ARRIVING : '')}
                  >
                    <ProfileFace
                      profile={profile}
                      isLifted
                      showsPin
                      className="aspect-square w-full text-4xl sm:text-5xl"
                    />
                  </span>
                </motion.button>
              </motion.li>
            ))}
          </motion.ul>

          {problem === null ? null : (
            <p role="alert" className="max-w-sm text-center text-sm text-danger">
              {problem}
            </p>
          )}

          <motion.div
            variants={revealVariants(prefersReducedMotion)}
            transition={revealTransition(prefersReducedMotion)}
          >
            <Button variant="ghost" size="sm" disabled={isAsking} onClick={onSignOut}>
              <Icon of={LogOutIcon} size={16} />
              {say('common.signOut')}
            </Button>
          </motion.div>
        </motion.div>
      ) : (
        <div key="proof" className="flex w-full max-w-sm flex-col items-center gap-6">
          <motion.span
            layoutId={`chosen-${round.toString()}-${chosen.id}`}
            transition={move}
            data-face-lands={chosen.id === arriving ? true : undefined}
            className={chosen.id === arriving ? ARRIVING : undefined}
          >
            <ProfileFace
              profile={chosen}
              isLifted
              showsPin
              className="size-32 text-5xl sm:size-36"
            />
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="text-2xl font-semibold tracking-tight text-text"
          >
            {step.kind === 'newPin' ? say('screens.whoIsWatching.choosePin') : chosen.name}
          </motion.h1>

          {step.kind === 'newPin' ? (
            <p className="text-center text-sm text-text-muted">{step.why}</p>
          ) : asksThePassword ? (
            <p className="text-center text-sm text-text-muted">
              {step.why ??
                say('screens.whoIsWatching.enterThePasswordToChoose', { name: chosen.name })}
            </p>
          ) : null}

          <motion.div
            key={asksThePassword ? 'password' : step.kind}
            initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.35, ease: [0.2, 0, 0, 1] }}
            className="flex w-full flex-col gap-4"
          >
            {asksThePassword ? (
              <Form
                label={say('common.password')}
                className="flex w-full flex-col gap-4"
                onSubmit={(event) => {
                  event.preventDefault();

                  if (password !== '' && !isAsking) {
                    void takeThePassword(chosen);
                  }
                }}
              >
                <TextField
                  label={say('common.password')}
                  type="password"
                  size="lg"
                  value={password}
                  onValueChange={(typed) => {
                    setProblem(null);
                    setPassword(typed);
                  }}
                  autoComplete="current-password"
                  hasFocusOnMount
                  {...(problem === null ? {} : { error: problem })}
                />

                <Button
                  type="submit"
                  variant="confirm"
                  size="lg"
                  disabled={password === ''}
                  isLoading={isAsking}
                >
                  {say('common.continue')}
                  <Icon of={ChevronRightIcon} size={18} />
                </Button>
              </Form>
            ) : (
              <PinField
                label={
                  !isSettingAPin
                    ? say('screens.whoIsWatching.pin')
                    : choosing.isAgain
                      ? say('screens.whoIsWatching.typeThePinAgain')
                      : say('screens.whoIsWatching.newPin')
                }
                digits={PIN_DIGITS}
                isNew={isSettingAPin}
                value={isSettingAPin ? choosing.typed : pin}
                onValueChange={(typed) => {
                  setProblem(null);

                  if (isSettingAPin) {
                    choosing.type(typed);
                  } else {
                    setPin(typed);
                  }
                }}
                onFull={(typed) => {
                  if (!isSettingAPin) {
                    void ask(chosen, { pin: typed });

                    return;
                  }

                  const newPin = choosing.full(typed);

                  if (newPin !== null) {
                    void ask(chosen, step.kind === 'forgot' ? { password, newPin } : { newPin });
                  }
                }}
                {...(shown === null ? {} : { error: shown })}
                wrongs={wrongs + choosing.misses}
                isDisabled={isAsking}
                hasFocusOnMount
              />
            )}
          </motion.div>

          {step.kind === 'pin' ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clear();
                setStep({ kind: 'forgot', profile: chosen });
              }}
            >
              {say('screens.whoIsWatching.forgotThePin')}
            </Button>
          ) : null}

          <Button
            isIconOnly
            variant="ghost"
            label={say('common.somebodyElse')}
            onClick={() => {
              clear();
              setRound((was) => was + 1);
              setStep({ kind: 'faces' });
            }}
          >
            <Icon of={ChevronLeftIcon} size={18} />
          </Button>
        </div>
      )}
    </main>
  );
};

WhoIsWatching.displayName = 'WhoIsWatching';

export { WhoIsWatching };
