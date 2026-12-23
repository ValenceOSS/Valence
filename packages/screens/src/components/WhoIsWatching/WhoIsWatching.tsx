import { useRef, useState } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import {
  ArrowRight as ArrowRightIcon,
  ChevronLeft as ChevronLeftIcon,
  LogOut as LogOutIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { OtpInput } from '@ValenceLabs/core/components/OtpInput/OtpInput';
import { cn } from '@ValenceUI/cn';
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
  const [pointed, setPointed] = useState<string | null>(null);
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

  const misses = wrongs + choosing.misses;
  const pinLabel = !isSettingAPin
    ? say('screens.whoIsWatching.pin')
    : choosing.isAgain
      ? say('screens.whoIsWatching.typeThePinAgain')
      : say('screens.whoIsWatching.newPin');
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: prefersReducedMotion === true ? 0 : 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.6, ease: [0.23, 1, 0.32, 1] as const },
  });

  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-x-clip px-[clamp(1.5rem,6vw,6rem)] pt-[calc(1.5rem+var(--valence-window-bar))] pb-8 in-data-[valence-desktop=true]:pt-[calc(1rem+var(--valence-window-bar-height))]">
      <WayInBackground lights={chosen === null ? [] : lightsOfAColour(chosen.colour)} />

      <header className="flex min-h-11 items-center">
        <WayInMark name={name} isSmall />
      </header>

      <section className="mt-auto flex w-full flex-col items-start gap-8 pt-16">
        {chosen === null ? (
          <motion.div
            key="faces"
            variants={staggerVariants}
            initial="hidden"
            animate="shown"
            className="flex w-full flex-col items-start gap-8"
          >
            <motion.h1
              variants={revealVariants(prefersReducedMotion)}
              transition={revealTransition(prefersReducedMotion, 'heavy')}
              className="text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text"
            >
              {sayWhoseProfiles(profiles)}
            </motion.h1>

            <motion.ul
              variants={staggerVariants}
              className="flex w-full max-w-5xl flex-wrap items-start gap-x-[clamp(1rem,2.5vw,2rem)] gap-y-6"
            >
              {profiles.map((profile) => (
                <motion.li
                  key={profile.id}
                  variants={revealVariants(prefersReducedMotion)}
                  transition={revealTransition(prefersReducedMotion)}
                  className={cn(
                    'transition-opacity duration-300 ease-out',
                    pointed !== null && pointed !== profile.id ? 'opacity-45' : '',
                  )}
                >
                  <Button
                    variant="plain"
                    morph={false}
                    tooltip={false}
                    disabled={isAsking}
                    onPointerEnter={() => {
                      setPointed(profile.id);
                    }}
                    onPointerLeave={() => {
                      setPointed(null);
                    }}
                    onFocus={() => {
                      setPointed(profile.id);
                    }}
                    onBlur={() => {
                      setPointed(null);
                    }}
                    onClick={() => {
                      pick(profile);
                    }}
                    className="[&&]:h-auto [&&]:w-[clamp(5.5rem,9vw,8rem)] [&&]:rounded-3xl [&&]:bg-transparent [&&]:p-0 [&_.v-btn-text]:w-full [&_.v-btn-text]:flex-col-reverse [&_.v-btn-text]:items-start [&_.v-btn-text]:gap-3"
                  >
                    <span className="flex w-full flex-col items-start gap-0.5">
                      <span
                        className={cn(
                          'w-full truncate text-start text-sm font-medium transition-colors duration-300',
                          pointed === profile.id ? 'text-text' : 'text-muted',
                        )}
                      >
                        {profile.name}
                      </span>

                      {profile.needsAPin === true ? (
                        <span aria-hidden className="text-xs text-muted">
                          {say('screens.profileFace.pinSetupRequired')}
                        </span>
                      ) : null}
                    </span>

                    <motion.span
                      layoutId={`chosen-${round.toString()}-${profile.id}`}
                      transition={move}
                      {...(prefersReducedMotion === true
                        ? {}
                        : { whileHover: { y: -6 }, whileTap: { scale: 0.97 } })}
                      data-face-lands={profile.id === arriving ? true : undefined}
                      className={cn(
                        'relative block w-full',
                        profile.id === arriving ? ARRIVING : '',
                      )}
                    >
                      <ProfileFace
                        profile={profile}
                        isLifted
                        showsPin
                        className="aspect-square w-full text-4xl sm:text-5xl"
                      />
                    </motion.span>
                  </Button>
                </motion.li>
              ))}
            </motion.ul>

            {problem === null ? null : (
              <p role="alert" className="max-w-sm text-sm font-medium text-error-ink">
                {problem}
              </p>
            )}

            <motion.div
              variants={revealVariants(prefersReducedMotion)}
              transition={revealTransition(prefersReducedMotion)}
            >
              <Button
                variant="ghost"
                size="sm"
                icon={LogOutIcon}
                morph={false}
                className="[&&]:-ms-3"
                disabled={isAsking}
                onClick={onSignOut}
              >
                {say('common.signOut')}
              </Button>
            </motion.div>
          </motion.div>
        ) : (
          <div key="proof" className="flex w-full max-w-xl flex-col items-start gap-7">
            <motion.div {...rise(0.15)}>
              <Button
                variant="ghost"
                size="sm"
                icon={ChevronLeftIcon}
                morph={false}
                className="[&&]:-ms-3"
                onClick={() => {
                  clear();
                  setRound((was) => was + 1);
                  setStep({ kind: 'faces' });
                }}
              >
                {say('common.somebodyElse')}
              </Button>
            </motion.div>

            <div className="flex items-center gap-[clamp(1rem,3vw,2rem)]">
              <motion.span
                layoutId={`chosen-${round.toString()}-${chosen.id}`}
                transition={move}
                data-face-lands={chosen.id === arriving ? true : undefined}
                className={cn('block shrink-0', chosen.id === arriving ? ARRIVING : '')}
              >
                <ProfileFace
                  profile={chosen}
                  isLifted
                  showsPin
                  className="size-28 text-5xl sm:size-32"
                />
              </motion.span>

              <motion.h1
                {...rise(0.08)}
                className="min-w-0 text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] break-words text-text"
              >
                {step.kind === 'newPin' ? say('screens.whoIsWatching.choosePin') : chosen.name}
              </motion.h1>
            </div>

            {step.kind === 'newPin' ? (
              <p className="max-w-md text-base text-muted">{step.why}</p>
            ) : asksThePassword ? (
              <p className="max-w-md text-base text-muted">
                {step.why ??
                  say('screens.whoIsWatching.enterThePasswordToChoose', { name: chosen.name })}
              </p>
            ) : null}

            <motion.div
              key={
                asksThePassword
                  ? 'password'
                  : `${step.kind}-${choosing.isAgain ? 'again' : 'first'}`
              }
              {...rise(0.14)}
              className="flex w-full max-w-md flex-col gap-4"
            >
              {asksThePassword ? (
                <form
                  noValidate
                  aria-label={say('common.password')}
                  className="flex w-full flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();

                    if (password !== '' && !isAsking) {
                      void takeThePassword(chosen);
                    }
                  }}
                >
                  <Field
                    label={say('common.password')}
                    hideLabel
                    {...(problem === null ? {} : { error: problem })}
                  >
                    <Input
                      type="password"
                      size="lg"
                      shape="pill"
                      placeholder={say('common.password')}
                      autoFocus
                      value={password}
                      onValueChange={(typed) => {
                        setProblem(null);
                        setPassword(typed);
                      }}
                      autoComplete="current-password"
                      end={
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          shape="pill"
                          icon={ArrowRightIcon}
                          label={say('common.continue')}
                          tooltip={false}
                          morph={false}
                          disabled={password === ''}
                          loading={isAsking}
                        />
                      }
                    />
                  </Field>
                </form>
              ) : (
                <motion.div
                  key={misses}
                  {...(misses === 0 || prefersReducedMotion === true
                    ? {}
                    : {
                        initial: { x: 0 },
                        animate: { x: [0, -10, 10, -6, 6, 0] },
                        transition: { duration: 0.4, ease: 'easeOut' },
                      })}
                >
                  <Field label={pinLabel} hideLabel {...(shown === null ? {} : { error: shown })}>
                    <OtpInput
                      length={PIN_DIGITS}
                      mask
                      size="lg"
                      autoFocus
                      disabled={isAsking}
                      value={isSettingAPin ? choosing.typed : pin}
                      onValueChange={(typed) => {
                        setProblem(null);

                        if (isSettingAPin) {
                          choosing.type(typed);
                        } else {
                          setPin(typed);
                        }
                      }}
                      onComplete={(typed) => {
                        if (!isSettingAPin) {
                          void ask(chosen, { pin: typed });

                          return;
                        }

                        const newPin = choosing.full(typed);

                        if (newPin !== null) {
                          void ask(
                            chosen,
                            step.kind === 'forgot' ? { password, newPin } : { newPin },
                          );
                        }
                      }}
                    />
                  </Field>
                </motion.div>
              )}
            </motion.div>

            {step.kind === 'pin' ? (
              <motion.div {...rise(0.22)}>
                <Button
                  variant="ghost"
                  size="sm"
                  morph={false}
                  className="[&&]:-ms-3"
                  onClick={() => {
                    clear();
                    setStep({ kind: 'forgot', profile: chosen });
                  }}
                >
                  {say('screens.whoIsWatching.forgotThePin')}
                </Button>
              </motion.div>
            ) : null}
          </div>
        )}
      </section>
    </main>
  );
};

WhoIsWatching.displayName = 'WhoIsWatching';

export { WhoIsWatching };
