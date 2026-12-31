import { lightsOfAColour } from "@ValenceScreens/library/lightsOfAColour";
import { profileAvatarUrl } from "@ValenceContracts/schemas/ViewerProfile";
import { useArtworkLights } from "@ValenceScreens/music/useArtworkLights";
import { WayInMark } from "@ValenceScreens/components/WayInMark/WayInMark";
import { TelevisionHandoff } from "@ValenceScreens/components/TelevisionHandoff/TelevisionHandoff";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import { ForgotPassword } from "@ValenceScreens/components/ForgotPassword/ForgotPassword";
import {
  ArrowRight as ArrowRightIcon,
  ChevronLeft as ChevronLeftIcon,
  Key as KeyIcon,
  Monitor as MonitorIcon,
  Moon as MoonIcon,
  Smartphone as SmartphoneIcon,
  Sun as SunIcon,
} from "@keyline-icons/react";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, WheelEvent as ReactWheelEvent } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import type { Variants } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Pagination } from "@ValenceLabs/core/components/Pagination/Pagination";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { CARD_PRESS } from "@ValenceLabs/core/animations/CARD_PRESS";
import { cn } from "@ValenceLabs/core/functions/cn";
import { TILE_CORNERS } from "@ValenceScreens/components/FaceCircle/TILE_CORNERS";
import { FaceTileRing } from "@ValenceScreens/components/FaceTileRing/FaceTileRing";
import { useTheme } from "@ValenceClient/shell/useTheme";
import { readTheme } from "@ValenceClient/shell/theme";
import { THEME_CHOICES } from "@ValenceScreens/theme/themeChoices";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { liquidSpring } from "@ValenceLabs/core/animations/liquidSpring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { signInAsProfile } from "@ValenceClient/profiles/fetchEveryone";
import {
  askForADifferentServer,
  isTheDesktopClient,
} from "@ValenceScreens/desktop/theDesktopShell";
import { useQuery } from "@tanstack/react-query";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { ProfileFace } from "@ValenceScreens/components/ProfileFace/ProfileFace";
import { TwoFactorChallenge } from "@ValenceScreens/components/TwoFactorChallenge/TwoFactorChallenge";
import { isPasskeySupported } from "@ValenceScreens/passkeys/isPasskeySupported";
import { authenticateWithPasskey, signInWithUsernameOrEmail } from "@ValenceClient/session/auth";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { PasskeyFirst } from "@ValenceScreens/components/ProfileGate/components/PasskeyFirst/PasskeyFirst";
import type { ProfileGateProps } from "@ValenceScreens/components/ProfileGate/ProfileGate.types";
import { useIsDemoServer } from "@ValenceClient/about/useIsDemoServer";
import { useCanResetPassword } from "@ValenceClient/about/useCanResetPassword";
import { t } from "@ValenceI18n/t";

const TITLE_MILLISECONDS = 1100;

const THEME_ICONS = { system: MonitorIcon, light: SunIcon, dark: MoonIcon } as const;

const PER_PAGE = 5;

const SWIPE_DISTANCE = 400;

const WHEEL_DISTANCE = 60;

const WHEEL_REST = 600;

const ARROWS: Record<string, number | undefined> = {
  ArrowRight: 1,
  ArrowLeft: -1,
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
 * Draws the face somebody picked in its ring of glass, at either the size the picker uses or the
 * larger size the gate shows once one is chosen.
 *
 * @param profile - Whose face to draw.
 * @param isLarge - Whether to draw it at the larger of the two sizes.
 * @param isLit - Whether it is the face being pointed at.
 */
const Portrait = ({
  profile,
  isLarge = false,
  isLit = false,
}: {
  profile: ViewerProfile;
  isLarge?: boolean;
  isLit?: boolean;
}) => (
  <FaceTileRing isLit={isLit} className={isLarge ? "w-28 sm:w-32" : "w-full"}>
    <span className={cn("block overflow-hidden", TILE_CORNERS)}>
      <ProfileFace
        profile={profile}
        shape="tile"
        className={cn(
          "aspect-square w-full",
          isLarge ? "text-4xl sm:text-5xl" : "text-[clamp(2.75rem,4.5vw,4rem)]",
        )}
      />
    </span>
  </FaceTileRing>
);

Portrait.displayName = "Portrait";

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
  name = t("common.valence"),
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
    lit !== null && lit.avatar.kind === "photo" ? profileAvatarUrl(lit) : null,
  );
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [missing, setMissing] = useState<"identifier" | "password" | null>(null);
  const identifierField = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUsingPasskey, setIsUsingPasskey] = useState(false);
  const [hasLeftWall, setHasLeftWall] = useState(false);
  const [at, setAt] = useState(0);
  const pages = Math.ceil((everyone?.length ?? 0) / PER_PAGE);
  const page = Math.min(Math.floor(at / PER_PAGE), Math.max(pages - 1, 0));
  const turnTo = (next: number) => {
    if (next < 0 || next >= pages) {
      return;
    }

    setIsReturning(false);
    setAt(next * PER_PAGE);
  };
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
  const wasSwiped = useRef(false);
  const scrolled = useRef({ by: 0, isResting: false });

  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = "none";

    return () => {
      root.style.overscrollBehaviorX = before;
    };
  }, []);
  const prefersReducedMotion = useReducedMotionConfig();
  const { theme, choose } = useTheme();

  const move = prefersReducedMotion === true ? stillTransition : liquidSpring;
  const faceArrival = revealTransition(prefersReducedMotion);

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
      if (event.key === "Escape") {
        setIsReturning(true);
        setChosen(null);
        setPassword("");
        setProblem(null);
        setMissing(null);
        setNeedsCode(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [chosen]);

  useEffect(() => {
    if (chosen !== null) {
      return;
    }

    facesRef.current.get(everyone?.[at]?.id ?? "")?.focus();
  }, [at, chosen, everyone]);

  /**
   * Takes what signing in answered, whichever way somebody signed in.
   *
   * @param outcome - What the server said.
   */
  const settle = (
    outcome: { kind: "signedIn" } | { kind: "needsCode" } | { kind: "refused"; reason: string },
  ) => {
    setIsSubmitting(false);

    if (outcome.kind === "signedIn") {
      through();

      return;
    }

    if (outcome.kind === "needsCode") {
      setNeedsCode(true);
      setPassword("");

      return;
    }

    setProblem(outcome.reason);
    setPassword("");
  };

  /**
   * Moves between the faces with the arrow keys, a row at a time going up or down.
   *
   * @param event - The key pressed while a face has focus.
   */
  const stepThroughFaces = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    const step = ARROWS[event.key];

    if (step === undefined || everyone === null || everyone.length === 0) {
      return;
    }

    event.preventDefault();
    setIsReturning(false);
    setAt((current) => Math.min(Math.max(current + step, 0), everyone.length - 1));
  };

  /**
   * Takes somebody from the stage to their password, or straight in on a demo server.
   *
   * @param profile - Who stepped forward.
   */
  const step = (profile: ViewerProfile) => {
    setHasLeftWall(true);
    setChosen(profile);
    setProblem(null);
    setMissing(null);

    if (isDemoServer) {
      setIsSubmitting(true);
      void signInAsProfile(profile.id, "").then(settle);
    }
  };

  /**
   * Says which field is still empty and puts the cursor in it.
   *
   * @param field - The field nothing was typed in.
   */
  const askFor = (field: "identifier" | "password") => {
    setMissing(field);
    setProblem(null);
    (field === "identifier" ? identifierField : passwordInput).current?.focus();
  };

  const submit = async () => {
    if (chosen === null) {
      return;
    }

    if (password === "") {
      askFor("password");

      return;
    }

    setIsSubmitting(true);
    setProblem(null);

    settle(await signInAsProfile(chosen.id, password));
  };

  const submitAddress = async () => {
    if (identifier.trim() === "") {
      askFor("identifier");

      return;
    }

    if (password === "") {
      askFor("password");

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

    if (outcome.kind === "signedIn") {
      through();

      return;
    }

    if (outcome.kind === "failed" && !isQuiet && attempt === passkeyAttempt.current) {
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
    setPassword("");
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
      {t("common.useAPasskeyInstead")}
    </Button>
  );

  const submitButton = (
    <Button
      type="submit"
      variant="primary"
      size="sm"
      icon={ArrowRightIcon}
      label={t("screens.profileGate.signIn")}
      tooltip={false}
      morph={false}
      loading={isSubmitting}
    />
  );

  const passwordField = (isAlone: boolean) => (
    <Field
      label={t("common.password")}
      hideLabel
      {...(missing === "password"
        ? { error: t("screens.profileGate.enterYourPassword") }
        : problem === null
          ? {}
          : { error: problem })}
    >
      <Input
        ref={passwordInput}
        type="password"
        size="lg"
        shape="pill"
        placeholder={t("common.password")}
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
    <main className="relative isolate flex min-h-svh font-sans [--font-body:var(--font-sans)] [--font-display:var(--font-sans)] [--font-sans:Outfit,ui-sans-serif,system-ui,sans-serif] [--sans:var(--font-sans)] flex-col overflow-x-clip px-[clamp(1.5rem,6vw,6rem)] pt-[calc(1.5rem+var(--valence-window-bar))] pb-8 in-data-[valence-desktop=true]:pt-[calc(1rem+var(--valence-window-bar-height))]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isTitleOver ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        className={cn(
          "absolute end-[clamp(1rem,3vw,2rem)] top-[calc(1rem+var(--valence-window-bar))] z-10",
          isTitleOver ? "" : "pointer-events-none",
        )}
      >
        <Button
          variant="ghost"
          size="sm"
          icon={THEME_ICONS[theme]}
          label={`${t("common.theme")}: ${THEME_CHOICES.find((choice) => choice.id === theme)?.label ?? ""}`}
          morph={false}
          className="[&&]:text-text/60 [&&:hover]:text-text"
          onClick={() => {
            const at = THEME_CHOICES.findIndex((choice) => choice.id === theme);
            const next = THEME_CHOICES[(at + 1) % THEME_CHOICES.length];

            if (next !== undefined) {
              choose(readTheme(next.id));
            }
          }}
        />
      </motion.div>

      <WayInBackground
        splashscreen={splashscreen}
        look="spotlight"
        lights={
          pictureLights.length > 0
            ? [...pictureLights]
            : lit === null
              ? []
              : lightsOfAColour(lit.colour)
        }
      />

      {isTitleOver ? null : (
        <div className="absolute inset-0 grid place-items-center">
          <WayInMark name={name} isSmall={false} />
        </div>
      )}

      <section className="my-auto flex w-full flex-col items-center gap-8 py-12">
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
                  {t("common.somebodyElse")}
                </Button>
              </motion.div>
            ) : null}

            <motion.h1
              {...rise(0.05)}
              className="text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text"
            >
              {t("screens.profileGate.signIn")}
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
                  label={t("screens.forgotPassword.usernameOrEmail")}
                  hideLabel
                  {...(missing === "identifier"
                    ? { error: t("screens.profileGate.enterYourUsernameOrEmail") }
                    : {})}
                >
                  <Input
                    ref={identifierField}
                    type="text"
                    size="lg"
                    shape="pill"
                    placeholder={t("screens.forgotPassword.usernameOrEmail")}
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
          <Spinner label={t("screens.profileGate.readingWhoIsHere")} size="lg" />
        ) : chosen === null ? (
          <motion.div
            key="wall"
            variants={staggerVariants}
            initial={hasLeftWall ? false : "hidden"}
            animate="shown"
            className="flex w-full flex-col items-center gap-10"
          >
            <div className="flex max-w-3xl flex-col items-center gap-4 text-center">
              <motion.div
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion)}
                className="mb-4"
              >
                <WayInMark name={name} isSmall />
              </motion.div>

              <motion.h1
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion, "heavy")}
                className="text-[clamp(2.25rem,4.5vw,3.75rem)] leading-none font-semibold tracking-[-0.04em] text-text"
              >
                {t("common.whoIsWatching")}
              </motion.h1>

              {message === null ? null : (
                <motion.p
                  variants={revealVariants(prefersReducedMotion)}
                  transition={revealTransition(prefersReducedMotion)}
                  className={cn(
                    "max-w-xl text-base text-pretty whitespace-pre-line sm:text-lg",
                    message.colour === null ? "text-muted" : "",
                  )}
                  {...(message.colour === null ? {} : { style: { color: message.colour } })}
                >
                  {message.text}
                </motion.p>
              )}

              {isDemoServer ? (
                <Badge size="sm" tone="overlay">
                  {t("common.demoMode")}
                </Badge>
              ) : null}
            </div>

            <motion.ul
              key={page}
              aria-label={t("screens.profileGate.pagesOfPeople")}
              onKeyDown={stepThroughFaces}
              variants={FACES}
              initial={isReturning ? false : "hidden"}
              animate="shown"
              {...(pages < 2
                ? {}
                : {
                    drag: "x" as const,
                    dragConstraints: { left: 0, right: 0 },
                    dragElastic: 0.2,
                    dragSnapToOrigin: true,
                    onWheel: (event: ReactWheelEvent) => {
                      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
                        return;
                      }

                      const sideways = scrolled.current;

                      if (sideways.isResting) {
                        return;
                      }

                      sideways.by += event.deltaX;

                      if (Math.abs(sideways.by) < WHEEL_DISTANCE) {
                        return;
                      }

                      turnTo(page + (sideways.by > 0 ? 1 : -1));
                      sideways.by = 0;
                      sideways.isResting = true;
                      window.setTimeout(() => {
                        sideways.isResting = false;
                      }, WHEEL_REST);
                    },
                    onDragStart: () => {
                      wasSwiped.current = true;
                    },
                    onDragEnd: (
                      _event: PointerEvent,
                      { offset, velocity }: { offset: { x: number }; velocity: { x: number } },
                    ) => {
                      window.setTimeout(() => {
                        wasSwiped.current = false;
                      }, 0);
                      const swipe = offset.x * 4 + velocity.x;

                      if (Math.abs(swipe) < SWIPE_DISTANCE) {
                        return;
                      }

                      turnTo(page + (swipe < 0 ? 1 : -1));
                    },
                  })}
              className="flex max-w-6xl touch-pan-y flex-wrap justify-center gap-x-[clamp(1rem,2.5vw,2.5rem)] gap-y-8 select-none"
            >
              {everyone.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((profile) => (
                <motion.li key={profile.id} variants={FACE} transition={faceArrival}>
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
                      if (wasSwiped.current) {
                        return;
                      }

                      step(profile);
                    }}
                    className={cn(
                      "[&&]:w-[clamp(8rem,13vw,12rem)]",
                      "[&&]:h-auto [&&]:bg-transparent [&&]:p-0 [&&]:outline-offset-8 [&_.v-btn-text]:w-full [&_.v-btn-text]:flex-col [&_.v-btn-text]:gap-3",
                    )}
                  >
                    <motion.span
                      {...(prefersReducedMotion === true ? {} : { whileTap: CARD_PRESS })}
                      transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
                      className={cn("block w-full")}
                    >
                      <motion.span
                        layoutId={`profile-${profile.id}`}
                        transition={move}
                        className="block w-full"
                      >
                        <Portrait profile={profile} isLit={pointed?.id === profile.id} />
                      </motion.span>
                    </motion.span>

                    <span
                      className={cn(
                        "w-full truncate text-center text-sm font-medium transition-colors duration-200 sm:text-base",
                        pointed?.id === profile.id ? "text-text" : "text-text/60",
                      )}
                    >
                      {profile.name}
                    </span>
                  </Button>
                </motion.li>
              ))}
            </motion.ul>

            {pages < 2 ? null : (
              <Pagination
                label={t("screens.profileGate.pagesOfPeople")}
                look="dots"
                count={pages}
                page={page}
                onPageChange={turnTo}
              />
            )}

            {!isDemoServer ? null : (
              <motion.div
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion)}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  morph={false}
                  onClick={() => {
                    setIsNaming(true);
                  }}
                >
                  {t("screens.profileGate.signInWithAUsername")}
                </Button>
              </motion.div>
            )}

            {everyone.length !== 0 ? null : (
              <motion.p
                variants={revealVariants(prefersReducedMotion)}
                transition={revealTransition(prefersReducedMotion)}
                className="max-w-sm text-sm text-muted"
              >
                {t("common.nobodyHasAnAccountOnThis")}
              </motion.p>
            )}
          </motion.div>
        ) : (
          <div
            key="password"
            className="flex w-full max-w-sm flex-col items-center gap-5 text-center"
          >
            <div className="flex flex-col items-center gap-5">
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
                className="min-w-0 text-3xl leading-tight font-semibold tracking-[-0.02em] break-words text-text sm:text-4xl"
              >
                {chosen.name}
              </motion.h1>
            </div>

            {needsCode ? (
              <motion.div {...rise(0.1)} className="flex w-full flex-col gap-4 text-start">
                <TwoFactorChallenge onVerified={through} />
              </motion.div>
            ) : (
              <motion.form
                noValidate
                {...rise(0.14)}
                className="flex w-full flex-col gap-3 text-start"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                {passwordField(true)}
              </motion.form>
            )}

            <motion.div {...rise(0.22)} className="flex flex-col items-center gap-5">
              <ButtonGroup
                label={t("screens.profileGate.passkeyFirst.otherWaysToSignIn")}
                variant="secondary"
              >
                <Button
                  variant="secondary"
                  size="sm"
                  icon={ChevronLeftIcon}
                  morph={false}
                  onClick={backToEveryone}
                >
                  {t("common.changeProfile")}
                </Button>

                {needsCode || !isPasskeySupported() ? null : (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={KeyIcon}
                    morph={false}
                    loading={isUsingPasskey}
                    onClick={() => {
                      void signInWithPasskey();
                    }}
                  >
                    {t("screens.householdOnboarding.passkey")}
                  </Button>
                )}
              </ButtonGroup>

              {needsCode ? null : (
                <div className="max-w-[18rem] text-balance">
                  <ForgotPassword canReset={canResetPassword} />
                </div>
              )}
            </motion.div>
          </div>
        )}
      </section>

      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: isTitleOver ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        className={cn(
          "mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-3",
          isTitleOver ? "" : "pointer-events-none",
        )}
      >
        <div className="contents">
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
              {t("common.signInWithYourPhone")}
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
              {t("common.changeServerButton")}
            </Button>
          )}
        </div>
      </motion.footer>
    </main>
  );
};

ProfileGate.displayName = "ProfileGate";

export { ProfileGate };
