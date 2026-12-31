import { useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import {
  ArrowRight as ArrowRightIcon,
  ChevronLeft as ChevronLeftIcon,
  LogOut as LogOutIcon,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { OtpInput } from "@ValenceLabs/core/components/OtpInput/OtpInput";
import { cn } from "@ValenceLabs/core/functions/cn";
import { FaceTileRing } from "@ValenceScreens/components/FaceTileRing/FaceTileRing";
import { liquidSpring } from "@ValenceLabs/core/animations/liquidSpring";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { chooseProfile } from "@ValenceClient/profiles/chooseProfile";
import { checkThePassword } from "@ValenceClient/profiles/checkThePassword";
import { sayWhoseProfiles } from "@ValenceClient/profiles/sayWhoseProfiles";
import type { ProfileChoice } from "@ValenceClient/profiles/chooseProfile";
import { lightsOfAColour } from "@ValenceScreens/library/lightsOfAColour";
import { ProfileFace } from "@ValenceScreens/components/ProfileFace/ProfileFace";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { ChoosingStep } from "@ValenceClient/profiles/ChoosingStep";
import { WayInMark } from "@ValenceScreens/components/WayInMark/WayInMark";
import type { WhoIsWatchingProps } from "@ValenceScreens/components/WhoIsWatching/WhoIsWatching.types";
import { t } from "@ValenceI18n/t";
import { PIN_DIGITS } from "@ValenceContracts/constants/PIN_DIGITS";
import { useChoosingAPin } from "@ValenceClient/profiles/useChoosingAPin";

const ARRIVING = "[html[data-face-arriving]_&]:opacity-0";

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

    return picked?.hasPin === true ? { kind: "pin", profile: picked } : { kind: "faces" };
  });
  const [pin, setPin] = useState("");
  const choosing = useChoosingAPin();
  const [wrongs, setWrongs] = useState(0);
  const [password, setPassword] = useState("");
  const [hasThePassword, setHasThePassword] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [round, setRound] = useState(0);
  const [pointed, setPointed] = useState<string | null>(null);
  const passwordTurn = useRef(0);

  const clear = () => {
    passwordTurn.current += 1;
    setIsAsking(false);
    setPin("");
    choosing.reset();
    setPassword("");
    setHasThePassword(false);
    setProblem(null);
  };

  const settle = (profile: ViewerProfile, choice: ProfileChoice, hadAPin: boolean) => {
    setIsAsking(false);

    if (choice.kind !== "chosen" && hadAPin) {
      setWrongs((made) => made + 1);
      choosing.reset();
    }

    switch (choice.kind) {
      case "chosen":
        onChosen(choice.profile);
        break;
      case "needsPin":
        setStep({ kind: "pin", profile });
        setPin("");
        setProblem(choice.reason);
        break;
      case "needsNewPin":
        clear();
        setStep({ kind: "newPin", profile, why: choice.reason });
        break;
      case "needsPassword":
        clear();
        setStep({ kind: "forgot", profile, why: choice.reason });
        break;
      case "waiting":
      case "refused":
        setPin("");
        setProblem(choice.reason);

        if (step.kind === "forgot") {
          setPassword("");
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
      setStep({ kind: "pin", profile });

      return;
    }

    void ask(profile, {});
  };

  const chosen = step.kind === "faces" ? null : step.profile;
  const lit = chosen ?? profiles.find((profile) => profile.id === pointed) ?? null;
  const isSettingAPin = step.kind === "newPin" || step.kind === "forgot";
  const asksThePassword = step.kind === "forgot" && !hasThePassword;
  const shown =
    problem ?? (choosing.isMismatched ? t("screens.whoIsWatching.thosePinsDoNotMatch") : null);

  const misses = wrongs + choosing.misses;
  const pinLabel = !isSettingAPin
    ? t("screens.whoIsWatching.pin")
    : choosing.isAgain
      ? t("screens.whoIsWatching.typeThePinAgain")
      : t("screens.whoIsWatching.newPin");
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: prefersReducedMotion === true ? 0 : 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.6, ease: [0.23, 1, 0.32, 1] as const },
  });

  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-x-clip font-sans [--font-body:var(--font-sans)] [--font-display:var(--font-sans)] [--font-sans:Outfit,ui-sans-serif,system-ui,sans-serif] [--sans:var(--font-sans)] px-[clamp(1.5rem,6vw,6rem)] pt-[calc(1.5rem+var(--valence-window-bar))] pb-8 in-data-[valence-desktop=true]:pt-[calc(1rem+var(--valence-window-bar-height))]">
      <WayInBackground look="spotlight" lights={lit === null ? [] : lightsOfAColour(lit.colour)} />

      <section className="my-auto flex w-full flex-col items-center gap-8 py-12">
        {chosen === null ? (
          <motion.div
            key="faces"
            variants={staggerVariants}
            initial="hidden"
            animate="shown"
            className="flex w-full flex-col items-center gap-10 text-center"
          >
            <motion.div
              variants={revealVariants(prefersReducedMotion)}
              transition={revealTransition(prefersReducedMotion)}
              className="-mb-4"
            >
              <WayInMark name={name} isSmall />
            </motion.div>

            <h1 className="sr-only">{sayWhoseProfiles(profiles)}</h1>

            <motion.ul
              variants={staggerVariants}
              className="flex max-w-6xl flex-wrap justify-center gap-x-[clamp(1rem,2.2vw,2rem)] gap-y-7"
            >
              {profiles.map((profile) => (
                <motion.li
                  key={profile.id}
                  variants={revealVariants(prefersReducedMotion)}
                  transition={revealTransition(prefersReducedMotion)}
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
                    className={cn(
                      profiles.length <= 6
                        ? "[&&]:w-[clamp(7rem,11vw,10rem)]"
                        : "[&&]:w-[clamp(6rem,8.5vw,8rem)]",
                      "[&&]:h-auto [&&]:bg-transparent [&&]:p-0 [&&]:outline-offset-8 [&_.v-btn-text]:w-full [&_.v-btn-text]:flex-col-reverse [&_.v-btn-text]:gap-3",
                    )}
                  >
                    <span className="flex w-full flex-col items-center gap-0.5">
                      <span
                        className={cn(
                          "w-full truncate text-center text-sm font-medium transition-colors duration-200 sm:text-base",
                          pointed === profile.id ? "text-text" : "text-text/60",
                        )}
                      >
                        {profile.name}
                      </span>

                      {profile.needsAPin === true ? (
                        <span aria-hidden className="text-xs text-muted">
                          {t("screens.profileFace.pinSetupRequired")}
                        </span>
                      ) : null}
                    </span>

                    <motion.span
                      layoutId={`chosen-${round.toString()}-${profile.id}`}
                      transition={move}
                      {...(prefersReducedMotion === true ? {} : { whileTap: { scale: 0.97 } })}
                      data-face-lands={profile.id === arriving ? true : undefined}
                      className={cn(
                        "relative block w-full",
                        profile.id === arriving ? ARRIVING : "",
                      )}
                    >
                      <FaceTileRing isLit={pointed === profile.id}>
                        <ProfileFace
                          profile={profile}
                          shape="tile"
                          showsPin
                          className="aspect-square w-full text-[clamp(2.5rem,4vw,3.5rem)]"
                        />
                      </FaceTileRing>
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
                variant="secondary-danger"
                size="sm"
                icon={LogOutIcon}
                morph={false}
                disabled={isAsking}
                onClick={onSignOut}
              >
                {t("common.signOut")}
              </Button>
            </motion.div>
          </motion.div>
        ) : (
          <div key="proof" className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
            <div className="flex flex-col items-center gap-5">
              <motion.span
                layoutId={`chosen-${round.toString()}-${chosen.id}`}
                transition={move}
                data-face-lands={chosen.id === arriving ? true : undefined}
                className={cn("block shrink-0", chosen.id === arriving ? ARRIVING : "")}
              >
                <FaceTileRing className="w-28 sm:w-32">
                  <ProfileFace
                    profile={chosen}
                    shape="tile"
                    className="aspect-square w-full text-4xl sm:text-5xl"
                  />
                </FaceTileRing>
              </motion.span>

              <motion.h1
                {...rise(0.08)}
                className="min-w-0 text-3xl leading-tight font-semibold tracking-[-0.02em] break-words text-text sm:text-4xl"
              >
                {step.kind === "newPin" ? t("screens.whoIsWatching.choosePin") : chosen.name}
              </motion.h1>
            </div>

            {step.kind === "newPin" ? (
              <p className="max-w-md text-base text-pretty text-muted">{step.why}</p>
            ) : asksThePassword ? (
              <p className="max-w-md text-base text-muted">
                {step.why ??
                  t("screens.whoIsWatching.enterThePasswordToChoose", { name: chosen.name })}
              </p>
            ) : null}

            <motion.div
              key={
                asksThePassword
                  ? "password"
                  : `${step.kind}-${choosing.isAgain ? "again" : "first"}`
              }
              {...rise(0.14)}
              className="flex w-full flex-col items-center gap-4"
            >
              {asksThePassword ? (
                <form
                  noValidate
                  aria-label={t("common.password")}
                  className="flex w-full flex-col gap-4 text-start"
                  onSubmit={(event) => {
                    event.preventDefault();

                    if (password !== "" && !isAsking) {
                      void takeThePassword(chosen);
                    }
                  }}
                >
                  <Field
                    label={t("common.password")}
                    hideLabel
                    {...(problem === null ? {} : { error: problem })}
                  >
                    <Input
                      type="password"
                      size="lg"
                      shape="pill"
                      placeholder={t("common.password")}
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
                          label={t("common.continue")}
                          tooltip={false}
                          morph={false}
                          disabled={password === ""}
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
                        transition: { duration: 0.4, ease: "easeOut" },
                      })}
                >
                  <Field
                    label={pinLabel}
                    hideLabel
                    className="justify-items-center text-center"
                    {...(shown === null ? {} : { error: shown })}
                  >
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
                            step.kind === "forgot" ? { password, newPin } : { newPin },
                          );
                        }
                      }}
                    />
                  </Field>
                </motion.div>
              )}
            </motion.div>

            <motion.div {...rise(0.22)}>
              <ButtonGroup
                label={t("screens.profileGate.passkeyFirst.otherWaysToSignIn")}
                variant="secondary"
              >
                <Button
                  variant="secondary"
                  size="sm"
                  icon={ChevronLeftIcon}
                  morph={false}
                  onClick={() => {
                    clear();
                    setRound((was) => was + 1);
                    setStep({ kind: "faces" });
                  }}
                >
                  {t("common.changeProfile")}
                </Button>

                {step.kind === "pin" ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    morph={false}
                    onClick={() => {
                      clear();
                      setStep({ kind: "forgot", profile: chosen });
                    }}
                  >
                    {t("screens.whoIsWatching.forgotThePin")}
                  </Button>
                ) : null}
              </ButtonGroup>
            </motion.div>
          </div>
        )}
      </section>
    </main>
  );
};

WhoIsWatching.displayName = "WhoIsWatching";

export { WhoIsWatching };
