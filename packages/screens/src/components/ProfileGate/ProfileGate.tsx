import { lightsOfAColour } from '@ValenceScreens/library/lightsOfAColour';
import { profileAvatarUrl } from '@ValenceContracts/schemas/ViewerProfile';
import { useArtworkLights } from '@ValenceScreens/music/useArtworkLights';
import { WayInMark } from '@ValenceScreens/components/WayInMark/WayInMark';
import { TelevisionHandoff } from '@ValenceScreens/components/TelevisionHandoff/TelevisionHandoff';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import { ForgotPassword } from '@ValenceScreens/components/ForgotPassword/ForgotPassword';
import {
  ArrowRight as ArrowRightIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Key as KeyIcon,
  Smartphone as SmartphoneIcon,
} from '@keyline-icons/react';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import type { Variants } from 'motion/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Pagination } from '@ValenceLabs/core/components/Pagination/Pagination';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { CARD_HOVER, CARD_PRESS } from '@ValenceUI/animations/motion';
import { cn } from '@ValenceUI/cn';
import { usePagedScroller } from '@ValenceUI/usePagedScroller';
import { useTrackpadPages } from '@ValenceUI/useTrackpadPages';
import { useTheme } from '@ValenceClient/shell/useTheme';
import { readTheme } from '@ValenceClient/shell/theme';
import { THEME_CHOICES } from '@ValenceScreens/theme/themeChoices';
import {
  revealVariants,
  revealTransition,
  staggerVariants,
  liquidSpring,
  stillTransition,
} from '@ValenceUI/animations/reveal';
import { signInAsProfile } from '@ValenceClient/profiles/fetchEveryone';
import {
  askForADifferentServer,
  isTheDesktopClient,
} from '@ValenceScreens/desktop/theDesktopShell';
import { useQuery } from '@tanstack/react-query';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { TwoFactorChallenge } from '@ValenceScreens/components/TwoFactorChallenge/TwoFactorChallenge';
import { isPasskeySupported } from '@ValenceScreens/passkeys/isPasskeySupported';
import { authenticateWithPasskey, signInWithUsernameOrEmail } from '@ValenceClient/session/auth';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { PasskeyFirst } from './components/PasskeyFirst/PasskeyFirst';
import type { ProfileGateProps } from './ProfileGate.types';
import { useIsDemoServer } from '@ValenceClient/about/useIsDemoServer';
import { useCanResetPassword } from '@ValenceClient/about/useCanResetPassword';
import { say } from '@ValenceI18n/say';

const TITLE_MILLISECONDS = 1100;

const PER_PAGE = 6;

const ARROWS: Record<string, number | undefined> = {
  ArrowRight: 1,
  ArrowLeft: -1,
};

const PAGES: Variants = {
  hidden: {},
  shown: {},
};

const FACES: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } },
};

const FACE: Variants = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0 },
};

/**
 * Draws the face somebody picked, at either the size the picker uses or the larger size the gate
 * shows once one is chosen.
 *
 * @param profile - Whose face to draw.
 * @param isLarge - Whether to draw it at the larger of the two sizes.
 */
const Portrait = ({ profile, isLarge = false }: { profile: ViewerProfile; isLarge?: boolean }) => (
  <ProfileFace
    profile={profile}
    isLifted
    className={
      isLarge ? 'size-32 text-5xl sm:size-36' : 'aspect-square w-full text-4xl sm:text-5xl'
    }
  />
);

Portrait.displayName = 'Portrait';

/**
 * The way in to Valence: who is watching, and then the password if the household asks for one. Kept
 * apart from the sign-in form proper because choosing a profile is a household gesture rather than
 * an authentication one, and most of the time it is the only step anybody takes.
 *
 * A television is offered a way out of typing. Picking a face with a remote is fine and stays as it
 * is; spelling an address and a password out with one is not, so a television may hand the whole
 * thing to a phone instead. Offered rather than forced, because a household that shows its faces
 * has a perfectly good way in already and taking it away would be the worse screen.
 *
 * Any message the administrator wrote for the way in sits under the question, in its own colour
 * where one was chosen. A household too large for one page of faces has its pages laid side by side
 * in a strip that scrolls sideways as the shelves at home do — by a finger, two on a trackpad, the
 * arrows, the dots or the keyboard — and always settles on a whole page, so a page half swiped shows
 * the edges of both rather than one giving way to the other. A trackpad turns it a page at a time at
 * one steady pace, however hard it is flicked.
 *
 * @param onSignedIn - Called once somebody is through.
 * @param name - What this server calls itself, shown above the faces.
 * @param isTelevision - Whether this is a screen nobody can comfortably type on.
 * @param leadsWithPasskey - Whether to ask for a passkey first, as the phone app's sheet does, with
 *   the usual ways in a press away.
 * @param startsAs - The profile somebody already chose elsewhere, such as in the phone app, which
 *   is asked for straight away rather than the whole household again.
 */
const ProfileGate = ({
  onSignedIn,
  name = say('common.valence'),
  isTelevision = false,
  leadsWithPasskey = false,
  startsAs = null,
}: ProfileGateProps) => {
  const isDemoServer = useIsDemoServer();
  const [isNaming, setIsNaming] = useState(false);
  const [isHandingOver, setIsHandingOver] = useState(false);
  const asking = useQuery(sessionQueries.wayIn());
  const everyone = asking.data?.profiles ?? null;
  const splashscreen = asking.data?.splashscreen ?? null;
  const message = asking.data?.message ?? null;
  const canResetPassword = useCanResetPassword();
  const [chosen, setChosen] = useState<ViewerProfile | null>(null);
  const chosenFace = useRef<HTMLSpanElement>(null);

  /**
   * Lets somebody through, handing on where their face was so it can be carried to the bar.
   */
  const through = () => {
    const at = chosenFace.current?.getBoundingClientRect();

    onSignedIn(
      chosen === null || at === undefined
        ? undefined
        : { profile: chosen, at: { x: at.x, y: at.y, width: at.width, height: at.height } },
    );
  };

  const [pointed, setPointed] = useState<ViewerProfile | null>(null);
  const lit = chosen ?? pointed;
  const pictureLights = useArtworkLights(
    lit !== null && lit.avatar.kind === 'photo' ? profileAvatarUrl(lit) : null,
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [missing, setMissing] = useState<'identifier' | 'password' | null>(null);
  const identifierField = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUsingPasskey, setIsUsingPasskey] = useState(false);
  const build = useQuery(sessionQueries.version());
  const version = build.data ?? null;
  const [hasLeftWall, setHasLeftWall] = useState(false);
  const [at, setAt] = useState(0);
  const [isTitleOver, setIsTitleOver] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  const [wantsOtherWays, setWantsOtherWays] = useState(false);
  const passkeyAttempt = useRef(0);
  const startedAs = useRef<string | null>(null);
  const isShown = useRef(true);

  useEffect(() => {
    if (startsAs === null || everyone === null || startsAs === startedAs.current) {
      return;
    }

    startedAs.current = startsAs;

    const asked = everyone.find((profile) => profile.id === startsAs);

    if (asked !== undefined) {
      setChosen(asked);
    }
  }, [everyone, startsAs]);

  useEffect(() => {
    isShown.current = true;

    return () => {
      isShown.current = false;
    };
  }, []);

  const facesRef = useRef(new Map<string, HTMLButtonElement>());
  const prefersReducedMotion = useReducedMotionConfig();
  const { theme, choose } = useTheme();

  const move = prefersReducedMotion === true ? stillTransition : liquidSpring;
  const faceArrival = revealTransition(prefersReducedMotion);

  const isWallUp =
    isTitleOver && !asking.isError && !isNaming && everyone !== null && chosen === null;
  const { trackRef, pages, isAtStart, isAtEnd, measure, scrollTo } =
    usePagedScroller<HTMLDivElement>(isWallUp ? everyone.length : 0);
  const hasPages = pages.count > 1;

  useTrackpadPages(trackRef, isWallUp && hasPages, move);

  const pagesOfFaces = Array.from(
    { length: Math.max(1, Math.ceil((everyone?.length ?? 0) / PER_PAGE)) },
    (_ignored, at) => (everyone ?? []).slice(at * PER_PAGE, at * PER_PAGE + PER_PAGE),
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsTitleOver(true);
    }, TITLE_MILLISECONDS);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (chosen === null) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsReturning(true);
        setChosen(null);
        setPassword('');
        setProblem(null);
        setMissing(null);
        setNeedsCode(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [chosen]);

  useEffect(() => {
    if (chosen !== null) {
      return;
    }

    facesRef.current.get(everyone?.[at]?.id ?? '')?.focus();
  }, [at, chosen, everyone]);

  /**
   * Takes what signing in answered, whichever way somebody signed in.
   *
   * @param outcome - What the server said.
   */
  const settle = (
    outcome: { kind: 'signedIn' } | { kind: 'needsCode' } | { kind: 'refused'; reason: string },
  ) => {
    setIsSubmitting(false);

    if (outcome.kind === 'signedIn') {
      through();

      return;
    }

    if (outcome.kind === 'needsCode') {
      setNeedsCode(true);
      setPassword('');

      return;
    }

    setProblem(outcome.reason);
    setPassword('');
  };

  /**
   * Moves between the faces with the arrow keys, a row at a time going up or down.
   *
   * @param event - The key pressed while a face has focus.
   */
  const stepThroughFaces = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = ARROWS[event.key];

    if (step === undefined || everyone === null || everyone.length === 0) {
      return;
    }

    event.preventDefault();
    setIsReturning(false);
    setAt((current) => Math.min(Math.max(current + step, 0), everyone.length - 1));
  };

  /**
   * Says which field is still empty and puts the cursor in it.
   *
   * @param field - The field nothing was typed in.
   */
  const askFor = (field: 'identifier' | 'password') => {
    setMissing(field);
    setProblem(null);
    (field === 'identifier' ? identifierField : passwordInput).current?.focus();
  };

  const submit = async () => {
    if (chosen === null) {
      return;
    }

    if (password === '') {
      askFor('password');

      return;
    }

    setIsSubmitting(true);
    setProblem(null);

    settle(await signInAsProfile(chosen.id, password));
  };

  const submitAddress = async () => {
    if (identifier.trim() === '') {
      askFor('identifier');

      return;
    }

    if (password === '') {
      askFor('password');

      return;
    }

    setIsSubmitting(true);
    setProblem(null);

    settle(await signInWithUsernameOrEmail(identifier, password));
  };

  /**
   * Signs in with a passkey. A passkey accepted after somebody moved on to another way in has still
   * signed them in, so it lets them through; a refusal by then is no longer theirs to hear about,
   * and nothing is done once the gate has gone.
   *
   * @param isQuiet - Whether to say nothing of a refusal, as the first ask on opening does.
   */
  const signInWithPasskey = async (isQuiet = false) => {
    passkeyAttempt.current += 1;

    const attempt = passkeyAttempt.current;

    setIsUsingPasskey(true);
    setProblem(null);

    const outcome = await authenticateWithPasskey(chosen?.id ?? null);

    if (!isShown.current) {
      return;
    }

    setIsUsingPasskey(false);

    if (outcome.kind === 'signedIn') {
      through();

      return;
    }

    if (outcome.kind === 'failed' && !isQuiet && attempt === passkeyAttempt.current) {
      setProblem(outcome.reason);
    }
  };

  if (isHandingOver) {
    return <TelevisionHandoff name={name} onSignedIn={onSignedIn} />;
  }

  if (leadsWithPasskey && !wantsOtherWays && isPasskeySupported()) {
    return (
      <PasskeyFirst
        name={name}
        isUsingPasskey={isUsingPasskey}
        problem={problem}
        onPasskey={(isQuiet) => {
          void signInWithPasskey(isQuiet);
        }}
        onOtherWays={() => {
          passkeyAttempt.current += 1;
          setProblem(null);
          setIsUsingPasskey(false);
          setWantsOtherWays(true);
        }}
      />
    );
  }

  /**
   * Goes back from somebody chosen to everybody, forgetting what was typed for them.
   */
  const backToEveryone = () => {
    setIsReturning(true);
    setChosen(null);
    setPassword('');
    setProblem(null);
    setMissing(null);
    setNeedsCode(false);
  };

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: prefersReducedMotion === true ? 0 : 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.6, ease: [0.23, 1, 0.32, 1] as const },
  });

  const passkeyWay = !isPasskeySupported() ? null : (
    <Button
      variant="ghost"
      size="sm"
      icon={KeyIcon}
      morph={false}
      loading={isUsingPasskey}
      onClick={() => {
        void signInWithPasskey();
      }}
    >
      {say('common.useAPasskeyInstead')}
    </Button>
  );

  const submitButton = (
    <Button
      type="submit"
      variant="primary"
      size="sm"
      shape="pill"
      icon={ArrowRightIcon}
      label={say('screens.profileGate.signIn')}
      tooltip={false}
      morph={false}
      loading={isSubmitting}
    />
  );

  const passwordField = (isAlone: boolean) => (
    <Field
      label={say('common.password')}
      hideLabel
      {...(missing === 'password'
        ? { error: say('screens.profileGate.enterYourPassword') }
        : problem === null
          ? {}
          : { error: problem })}
    >
      <Input
        ref={passwordInput}
        type="password"
        size="lg"
        shape="pill"
        placeholder={say('common.password')}
        autoFocus={isAlone}
        value={password}
        onValueChange={(typed) => {
          setPassword(typed);
          setMissing(null);
        }}
        autoComplete="current-password"
        end={submitButton}
      />
    </Field>
  );

  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-x-clip px-[clamp(1.5rem,6vw,6rem)] pt-[calc(1.5rem+var(--valence-window-bar))] pb-8 in-data-[valence-desktop=true]:pt-[calc(1rem+var(--valence-window-bar-height))]">
      <WayInBackground
        splashscreen={splashscreen}
        lights={
          pictureLights.length > 0
            ? [...pictureLights]
            : lit === null
              ? []
              : lightsOfAColour(lit.colour)
        }
      />

      <header className="flex min-h-11 items-center justify-between gap-4">
        {isTitleOver ? <WayInMark name={name} isSmall /> : <span />}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isTitleOver ? 1 : 0 }}
          transition={{ duration: 0.4 }}
          className={isTitleOver ? '' : 'pointer-events-none'}
        >
          <ToggleGroup
            label={say('common.theme')}
            size="sm"
            value={theme}
            onValueChange={(picked) => {
              choose(readTheme(picked));
            }}
          >
            {THEME_CHOICES.map((choice) => (
              <Toggle key={choice.id} value={choice.id}>
                {choice.label}
              </Toggle>
            ))}
          </ToggleGroup>
        </motion.div>
      </header>

      {isTitleOver ? null : (
        <div className="absolute inset-0 grid place-items-center">
          <WayInMark name={name} isSmall={false} />
        </div>
      )}

      <section className="mt-auto flex w-full flex-col items-start gap-8 pt-16">
        {!isTitleOver ? null : asking.isError || isNaming ? (
          <div className="flex w-full max-w-md flex-col items-start gap-7">
            {isNaming && !asking.isError ? (
              <motion.div {...rise(0)}>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={ChevronLeftIcon}
                  morph={false}
                  className="[&&]:-ms-3"
                  onClick={() => {
                    setIsNaming(false);
                    setProblem(null);
                    setMissing(null);
                  }}
                >
                  {say('common.somebodyElse')}
                </Button>
              </motion.div>
            ) : null}

            <motion.h1
              {...rise(0.05)}
              className="text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text"
            >
              {say('screens.profileGate.signIn')}
            </motion.h1>

            {needsCode ? (
              <motion.div {...rise(0.1)} className="flex w-full flex-col gap-4">
                <TwoFactorChallenge onVerified={through} />
              </motion.div>
            ) : (
              <motion.form
                noValidate
                {...rise(0.12)}
                className="flex w-full flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitAddress();
                }}
              >
                <Field
                  label={say('screens.forgotPassword.usernameOrEmail')}
                  hideLabel
                  {...(missing === 'identifier'
                    ? { error: say('screens.profileGate.enterYourUsernameOrEmail') }
                    : {})}
                >
                  <Input
                    ref={identifierField}
                    type="text"
                    size="lg"
                    shape="pill"
                    placeholder={say('screens.forgotPassword.usernameOrEmail')}
                    autoFocus
                    value={identifier}
                    onValueChange={(typed) => {
                      setIdentifier(typed);
                      setMissing(null);
                    }}
                    autoComplete="username"
                  />
                </Field>

                {passwordField(false)}
              </motion.form>
            )}

            {needsCode ? null : (
              <motion.div {...rise(0.2)} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {passkeyWay}
                <ForgotPassword initialIdentifier={identifier} canReset={canResetPassword} />
              </motion.div>
            )}
          </div>
        ) : everyone === null ? (
          <Spinner label={say('screens.profileGate.readingWhoIsHere')} size="lg" />
        ) : chosen === null ? (
          <motion.div
            key="wall"
            variants={staggerVariants}
            initial={hasLeftWall ? false : 'hidden'}
            animate="shown"
            className="flex w-full flex-col items-start gap-8"
          >
            <div className="flex max-w-3xl flex-col items-start gap-4">
              <motion.h1
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion, 'heavy')}
                className="text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text"
              >
                {say('common.whoIsWatching')}
              </motion.h1>

              {message === null ? null : (
                <motion.p
                  variants={revealVariants(prefersReducedMotion)}
                  transition={revealTransition(prefersReducedMotion)}
                  className={cn(
                    'max-w-xl text-base text-pretty whitespace-pre-line sm:text-lg',
                    message.colour === null ? 'text-muted' : '',
                  )}
                  {...(message.colour === null ? {} : { style: { color: message.colour } })}
                >
                  {message.text}
                </motion.p>
              )}

              {isDemoServer ? (
                <Badge size="sm" tone="overlay">
                  {say('common.demoMode')}
                </Badge>
              ) : null}
            </div>

            <motion.div
              ref={trackRef}
              onScroll={measure}
              onKeyDown={stepThroughFaces}
              variants={PAGES}
              initial={isReturning ? false : 'hidden'}
              animate="shown"
              className={cn(
                'valence-rail -mx-4 -my-6 flex w-[calc(100%+2rem)] max-w-5xl snap-x snap-mandatory overflow-x-auto scroll-smooth px-4 py-6',
                hasPages && !isAtEnd
                  ? 'mask-[linear-gradient(to_right,black_80%,transparent)] rtl:mask-[linear-gradient(to_left,black_80%,transparent)]'
                  : '',
              )}
            >
              {pagesOfFaces.map((faces, pageAt) => (
                <motion.ul
                  key={faces[0]?.id ?? pageAt}
                  variants={FACES}
                  className="flex w-full shrink-0 snap-start snap-always flex-wrap content-start items-start gap-x-[clamp(1rem,2.5vw,2rem)] gap-y-6"
                >
                  {faces.map((profile) => (
                    <motion.li
                      key={profile.id}
                      variants={FACE}
                      transition={faceArrival}
                      className={cn(
                        'transition-opacity duration-300 ease-out',
                        pointed !== null && pointed.id !== profile.id ? 'opacity-45' : '',
                      )}
                    >
                      <Button
                        variant="plain"
                        morph={false}
                        tooltip={false}
                        ref={(element: HTMLButtonElement | null) => {
                          if (element === null) {
                            facesRef.current.delete(profile.id);
                          } else {
                            facesRef.current.set(profile.id, element);
                          }
                        }}
                        tabIndex={everyone[at]?.id === profile.id ? 0 : -1}
                        onFocus={() => {
                          setAt(everyone.findIndex((one) => one.id === profile.id));
                          setPointed(profile);
                        }}
                        onBlur={() => {
                          setPointed(null);
                        }}
                        onPointerEnter={() => {
                          setPointed(profile);
                        }}
                        onPointerLeave={() => {
                          setPointed(null);
                        }}
                        onClick={() => {
                          setHasLeftWall(true);
                          setChosen(profile);
                          setProblem(null);
                          setMissing(null);

                          if (isDemoServer) {
                            setIsSubmitting(true);
                            void signInAsProfile(profile.id, '').then(settle);
                          }
                        }}
                        className="[&&]:h-auto [&&]:w-[clamp(5.5rem,9vw,8rem)] [&&]:rounded-3xl [&&]:bg-transparent [&&]:p-0 [&_.v-btn-text]:w-full [&_.v-btn-text]:flex-col [&_.v-btn-text]:gap-3"
                      >
                        <motion.span
                          {...(prefersReducedMotion === true
                            ? {}
                            : { whileHover: CARD_HOVER, whileTap: CARD_PRESS })}
                          className="block w-full"
                        >
                          <motion.span
                            layoutId={`profile-${profile.id}`}
                            transition={move}
                            className="block w-full"
                          >
                            <Portrait profile={profile} />
                          </motion.span>
                        </motion.span>

                        <span
                          className={cn(
                            'w-full truncate text-start text-sm font-medium transition-colors duration-300',
                            pointed?.id === profile.id ? 'text-text' : 'text-muted',
                          )}
                        >
                          {profile.name}
                        </span>
                      </Button>
                    </motion.li>
                  ))}
                </motion.ul>
              ))}
            </motion.div>

            <motion.div
              variants={revealVariants(prefersReducedMotion)}
              transition={revealTransition(prefersReducedMotion)}
              className="flex flex-wrap items-center gap-x-6 gap-y-3"
            >
              <div className={cn('flex items-center gap-2', hasPages ? '' : 'hidden')}>
                <Button
                  variant="glass"
                  size="sm"
                  shape="pill"
                  icon={ChevronLeftIcon}
                  label={say('common.previous')}
                  morph={false}
                  disabled={isAtStart}
                  onClick={() => {
                    scrollTo(pages.at - 1);
                  }}
                />

                <Pagination
                  label={say('screens.profileGate.pagesOfPeople')}
                  count={pages.count}
                  page={pages.at}
                  onPageChange={scrollTo}
                />

                <Button
                  variant="glass"
                  size="sm"
                  shape="pill"
                  icon={ChevronRightIcon}
                  label={say('common.next')}
                  morph={false}
                  disabled={isAtEnd}
                  onClick={() => {
                    scrollTo(pages.at + 1);
                  }}
                />
              </div>

              {!isDemoServer ? null : (
                <Button
                  variant="ghost"
                  size="sm"
                  morph={false}
                  onClick={() => {
                    setIsNaming(true);
                  }}
                >
                  {say('screens.profileGate.signInWithAUsername')}
                </Button>
              )}
            </motion.div>

            {everyone.length !== 0 ? null : (
              <motion.p
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion)}
                className="max-w-sm text-sm text-muted"
              >
                {say('common.nobodyHasAnAccountOnThis')}
              </motion.p>
            )}
          </motion.div>
        ) : (
          <div key="password" className="flex w-full max-w-xl flex-col items-start gap-7">
            <motion.div {...rise(0.15)}>
              <Button
                variant="ghost"
                size="sm"
                icon={ChevronLeftIcon}
                morph={false}
                className="[&&]:-ms-3"
                onClick={backToEveryone}
              >
                {say('common.somebodyElse')}
              </Button>
            </motion.div>

            <div className="flex items-center gap-[clamp(1rem,3vw,2rem)]">
              <motion.span
                ref={chosenFace}
                layoutId={`profile-${chosen.id}`}
                transition={move}
                className="block shrink-0"
              >
                <Portrait profile={chosen} isLarge />
              </motion.span>

              <motion.h1
                {...rise(0.08)}
                className="min-w-0 text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] break-words text-text"
              >
                {chosen.name}
              </motion.h1>
            </div>

            {needsCode ? (
              <motion.div {...rise(0.1)} className="flex w-full max-w-md flex-col gap-4">
                <TwoFactorChallenge onVerified={through} />
              </motion.div>
            ) : (
              <motion.form
                noValidate
                {...rise(0.14)}
                className="flex w-full max-w-md flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                {passwordField(true)}
              </motion.form>
            )}

            {needsCode ? null : (
              <motion.div {...rise(0.22)} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {passkeyWay}
                <ForgotPassword canReset={canResetPassword} />
              </motion.div>
            )}
          </div>
        )}
      </section>

      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: isTitleOver ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        className="mt-10 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-2">
          {!isTitleOver || !isTelevision ? null : (
            <Button
              variant="ghost"
              size="sm"
              icon={SmartphoneIcon}
              morph={false}
              onClick={() => {
                setIsHandingOver(true);
              }}
            >
              {say('common.signInWithYourPhone')}
            </Button>
          )}

          {!isTitleOver || !isTheDesktopClient() ? null : (
            <Button
              variant="ghost"
              size="sm"
              morph={false}
              onClick={() => {
                void askForADifferentServer();
              }}
            >
              {say('common.changeServerButton')}
            </Button>
          )}
        </div>

        <p className="text-xs tracking-[0.2em] text-muted">
          © {name}
          {version === null ? null : <> · {version}</>}
        </p>
      </motion.footer>
    </main>
  );
};

ProfileGate.displayName = 'ProfileGate';

export { ProfileGate };
