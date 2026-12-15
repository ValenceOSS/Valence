import { Icon } from '@ValenceUI/Icon';
import { lightsOfAColour } from '@ValenceScreens/library/lightsOfAColour';
import { profileAvatarUrl } from '@ValenceContracts/schemas/ViewerProfile';
import { useArtworkLights } from '@ValenceScreens/music/useArtworkLights';
import { WayInMark } from '@ValenceScreens/components/WayInMark/WayInMark';
import { TelevisionHandoff } from '@ValenceScreens/components/TelevisionHandoff/TelevisionHandoff';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import { ForgotPassword } from '@ValenceScreens/components/ForgotPassword/ForgotPassword';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Key as KeyIcon,
  Smartphone as SmartphoneIcon,
} from '@keyline-icons/react';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import type { Variants } from 'motion/react';
import { Button } from '@ValenceUI/Button';
import { CARD_HOVER, CARD_PRESS } from '@ValenceUI/animations/motion';
import { cn } from '@ValenceUI/cn';
import { TextField } from '@ValenceUI/TextField';
import { PageDots } from '@ValenceUI/PageDots';
import { usePagedScroller } from '@ValenceUI/usePagedScroller';
import { useTrackpadPages } from '@ValenceUI/useTrackpadPages';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Spinner } from '@ValenceUI/Spinner';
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
import { Badge } from '@ValenceUI/Badge';
import { useIsDemoServer } from '@ValenceClient/about/useIsDemoServer';
import { useCanResetPassword } from '@ValenceClient/about/useCanResetPassword';
import { say } from '@ValenceI18n/say';

const TITLE_MILLISECONDS = 1100;

const PER_PAGE = 10;

const ARROWS: Record<string, number | undefined> = {
  ArrowRight: 1,
  ArrowLeft: -1,
  ArrowDown: 5,
  ArrowUp: -5,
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
  const passwordField = useRef<HTMLInputElement>(null);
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
    (field === 'identifier' ? identifierField : passwordField).current?.focus();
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

  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center gap-8 overflow-y-auto px-6 pb-28 pt-16">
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

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isTitleOver ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        className={cn(
          'absolute end-6 top-[calc(1.5rem+var(--valence-window-bar))] in-data-[valence-desktop=true]:top-[calc(1rem+var(--valence-window-bar-height))]',
          isTitleOver ? '' : 'pointer-events-none',
        )}
      >
        <SegmentedRow
          size="sm"
          tone="accent"
          label={say('common.theme')}
          value={theme}
          items={THEME_CHOICES}
          onSelect={(picked) => {
            choose(readTheme(picked));
          }}
        />
      </motion.div>

      <WayInMark name={name} isSmall={isTitleOver} className={isTitleOver ? '' : 'absolute'} />

      {!isTitleOver ? null : asking.isError || isNaming ? (
        <div className="flex w-full max-w-sm flex-col items-center gap-6">
          <motion.h1
            initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="text-[clamp(1.75rem,5vw,3rem)] font-semibold tracking-[-0.04em] text-text"
          >
            {say('screens.profileGate.signIn')}
          </motion.h1>

          {needsCode ? (
            <motion.div
              initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
              className="flex w-full flex-col gap-4"
            >
              <TwoFactorChallenge onVerified={through} />
            </motion.div>
          ) : (
            <motion.form
              noValidate
              initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.35, ease: [0.2, 0, 0, 1] }}
              className="flex w-full flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submitAddress();
              }}
            >
              <TextField
                ref={identifierField}
                label={say('screens.forgotPassword.usernameOrEmail')}
                type="text"
                size="lg"
                hasFocusOnMount
                value={identifier}
                onValueChange={(typed) => {
                  setIdentifier(typed);
                  setMissing(null);
                }}
                autoComplete="username"
                {...(missing === 'identifier'
                  ? { error: say('screens.profileGate.enterYourUsernameOrEmail') }
                  : {})}
              />

              <TextField
                ref={passwordField}
                label={say('common.password')}
                type="password"
                size="lg"
                value={password}
                onValueChange={(typed) => {
                  setPassword(typed);
                  setMissing(null);
                }}
                autoComplete="current-password"
                {...(missing === 'password'
                  ? { error: say('screens.profileGate.enterYourPassword') }
                  : problem === null
                    ? {}
                    : { error: problem })}
              />

              <Button type="submit" variant="confirm" size="lg" isLoading={isSubmitting}>
                {say('screens.profileGate.signIn')}
                <Icon of={ChevronRightIcon} size={18} />
              </Button>

              {!isPasskeySupported() ? null : (
                <Button
                  variant="ghost"
                  size="sm"
                  isLoading={isUsingPasskey}
                  onClick={() => {
                    void signInWithPasskey();
                  }}
                >
                  <Icon of={KeyIcon} size={16} />
                  {say('common.useAPasskeyInstead')}
                </Button>
              )}
            </motion.form>
          )}

          {needsCode ? null : (
            <ForgotPassword initialIdentifier={identifier} canReset={canResetPassword} />
          )}
        </div>
      ) : everyone === null ? (
        <Spinner label={say('screens.profileGate.readingWhoIsHere')} size="lg" />
      ) : (
        <div className="flex w-full flex-col items-center">
          {chosen === null ? (
            <motion.div
              key="wall"
              variants={staggerVariants}
              initial={hasLeftWall ? false : 'hidden'}
              animate="shown"
              className="flex w-full flex-col items-center gap-10"
            >
              <div className="flex flex-col items-center gap-4 text-center">
                <motion.h1
                  variants={revealVariants(prefersReducedMotion)}
                  transition={revealTransition(prefersReducedMotion, 'heavy')}
                  className="text-[clamp(1.75rem,5vw,3rem)] font-semibold tracking-[-0.04em] text-text"
                >
                  {say('common.whoIsWatching')}
                </motion.h1>

                {message === null ? null : (
                  <motion.p
                    variants={revealVariants(prefersReducedMotion)}
                    transition={revealTransition(prefersReducedMotion)}
                    className={cn(
                      'max-w-xl whitespace-pre-line text-pretty text-base sm:text-lg',
                      message.colour === null ? 'text-text-muted' : '',
                    )}
                    {...(message.colour === null ? {} : { style: { color: message.colour } })}
                  >
                    {message.text}
                  </motion.p>
                )}
              </div>

              {isDemoServer ? <Badge size="sm">{say('common.demoMode')}</Badge> : null}

              <motion.div
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion)}
                className="flex w-full items-center justify-center gap-2 sm:gap-6"
              >
                <span className={hasPages ? '' : 'invisible'}>
                  <Button
                    isIconOnly
                    variant="ghost"
                    label={say('common.previous')}
                    disabled={isAtStart}
                    onClick={() => {
                      scrollTo(pages.at - 1);
                    }}
                  >
                    <Icon of={ChevronLeftIcon} size={20} />
                  </Button>
                </span>

                <motion.div
                  ref={trackRef}
                  onScroll={measure}
                  onKeyDown={stepThroughFaces}
                  variants={PAGES}
                  initial={isReturning ? false : 'hidden'}
                  animate="shown"
                  className="valence-rail -my-6 flex min-w-0 max-w-4xl flex-1 snap-x snap-mandatory overflow-x-auto scroll-smooth py-6"
                >
                  {pagesOfFaces.map((faces, pageAt) => (
                    <motion.ul
                      key={faces[0]?.id ?? pageAt}
                      variants={FACES}
                      className="flex min-h-[13rem] w-full shrink-0 snap-start snap-always flex-wrap content-start items-start justify-center gap-6 sm:min-h-[15rem] sm:gap-x-10 sm:gap-y-8"
                    >
                      {faces.map((profile) => (
                        <motion.li key={profile.id} variants={FACE} transition={faceArrival}>
                          <Button
                            variant="bare"
                            size="none"
                            ref={(element) => {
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
                            className="flex w-24 rounded-2xl sm:w-32"
                          >
                            <motion.span
                              {...(prefersReducedMotion === true
                                ? {}
                                : { whileHover: CARD_HOVER, whileTap: CARD_PRESS })}
                              className="flex w-full flex-col items-center gap-3"
                            >
                              <motion.span
                                layoutId={`profile-${profile.id}`}
                                transition={move}
                                className="block w-full"
                              >
                                <Portrait profile={profile} />
                              </motion.span>

                              <span className="w-full truncate text-center text-sm text-text-muted">
                                {profile.name}
                              </span>
                            </motion.span>
                          </Button>
                        </motion.li>
                      ))}
                    </motion.ul>
                  ))}
                </motion.div>

                <span className={hasPages ? '' : 'invisible'}>
                  <Button
                    isIconOnly
                    variant="ghost"
                    label={say('common.next')}
                    disabled={isAtEnd}
                    onClick={() => {
                      scrollTo(pages.at + 1);
                    }}
                  >
                    <Icon of={ChevronRightIcon} size={20} />
                  </Button>
                </span>
              </motion.div>

              <motion.div
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion)}
              >
                <PageDots
                  count={pages.count}
                  selectedIndex={pages.at}
                  label={say('screens.profileGate.pagesOfPeople')}
                  onSelect={scrollTo}
                />
              </motion.div>

              {!isDemoServer ? null : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsNaming(true);
                  }}
                >
                  {say('screens.profileGate.signInWithAUsername')}
                </Button>
              )}

              {everyone.length !== 0 ? null : (
                <motion.p
                  variants={revealVariants(prefersReducedMotion)}
                  transition={revealTransition(prefersReducedMotion)}
                  className="max-w-sm text-center text-sm text-text-muted"
                >
                  {say('common.nobodyHasAnAccountOnThis')}
                </motion.p>
              )}
            </motion.div>
          ) : (
            <div key="password" className="flex w-full max-w-sm flex-col items-center gap-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="self-start"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsReturning(true);
                    setChosen(null);
                    setPassword('');
                    setProblem(null);
                    setMissing(null);
                    setNeedsCode(false);
                  }}
                >
                  <Icon of={ChevronLeftIcon} size={16} />
                  {say('common.somebodyElse')}
                </Button>
              </motion.div>

              <motion.span ref={chosenFace} layoutId={`profile-${chosen.id}`} transition={move}>
                <Portrait profile={chosen} isLarge />
              </motion.span>

              <motion.h1
                initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                className="text-2xl font-semibold tracking-tight text-text"
              >
                {chosen.name}
              </motion.h1>

              {needsCode ? (
                <motion.div
                  initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
                  className="flex w-full flex-col gap-4"
                >
                  <TwoFactorChallenge onVerified={through} />
                </motion.div>
              ) : (
                <motion.form
                  noValidate
                  initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.35, ease: [0.2, 0, 0, 1] }}
                  className="flex w-full flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                  }}
                >
                  <TextField
                    ref={passwordField}
                    label={say('common.password')}
                    type="password"
                    size="lg"
                    hasFocusOnMount
                    value={password}
                    onValueChange={(typed) => {
                      setPassword(typed);
                      setMissing(null);
                    }}
                    autoComplete="current-password"
                    {...(missing === 'password'
                      ? { error: say('screens.profileGate.enterYourPassword') }
                      : problem === null
                        ? {}
                        : { error: problem })}
                  />

                  <Button type="submit" variant="confirm" size="lg" isLoading={isSubmitting}>
                    {say('screens.profileGate.signIn')}
                    <Icon of={ChevronRightIcon} size={18} />
                  </Button>

                  {!isPasskeySupported() ? null : (
                    <Button
                      variant="ghost"
                      size="sm"
                      isLoading={isUsingPasskey}
                      onClick={() => {
                        void signInWithPasskey();
                      }}
                    >
                      <Icon of={KeyIcon} size={16} />
                      {say('common.useAPasskeyInstead')}
                    </Button>
                  )}
                </motion.form>
              )}

              {needsCode ? null : <ForgotPassword canReset={canResetPassword} />}
            </div>
          )}
        </div>
      )}

      {!isTitleOver || !(isTheDesktopClient() || isTelevision) ? null : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="absolute bottom-16 flex items-center gap-2"
        >
          {!isTelevision ? null : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsHandingOver(true);
              }}
            >
              <Icon of={SmartphoneIcon} size={16} />
              {say('common.signInWithYourPhone')}
            </Button>
          )}

          {!isTheDesktopClient() ? null : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void askForADifferentServer();
              }}
            >
              {say('common.useADifferentServer')}
            </Button>
          )}
        </motion.div>
      )}

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: isTitleOver ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        className="absolute bottom-8 text-xs tracking-[0.2em] text-text-muted"
      >
        © {name}
        {version === null ? null : <> · {version}</>}
      </motion.p>
    </main>
  );
};

ProfileGate.displayName = 'ProfileGate';

export { ProfileGate };
