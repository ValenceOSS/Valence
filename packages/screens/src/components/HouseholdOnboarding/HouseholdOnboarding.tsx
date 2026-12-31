import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon } from "@keyline-icons/react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Stepper } from "@ValenceLabs/core/components/Stepper/Stepper";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { householdQueries } from "@ValenceClient/query/householdQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { finishOnboarding, saveHousehold } from "@ValenceClient/household/fetchHousehold";
import {
  readGetStartedProgress,
  saveGetStartedProgress,
} from "@ValenceClient/getStarted/getStartedProgress";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import { WayInMark } from "@ValenceScreens/components/WayInMark/WayInMark";
import { FaceEditor } from "@ValenceScreens/components/FaceEditor/FaceEditor";
import { ProfileFace } from "@ValenceScreens/components/ProfileFace/ProfileFace";
import { useSignInStanding } from "@ValenceScreens/passkeys/useSignInStanding";
import { draftOfProfile } from "@ValenceScreens/profiles/draftOfProfile";
import { saveProfileDraft } from "@ValenceScreens/profiles/saveProfileDraft";
import { PasskeyStep } from "@ValenceScreens/components/HouseholdOnboarding/components/PasskeyStep/PasskeyStep";
import { PeopleStep } from "@ValenceScreens/components/HouseholdOnboarding/components/PeopleStep/PeopleStep";
import { WelcomeToValence } from "@ValenceScreens/components/WelcomeToValence/WelcomeToValence";
import { whatIsWrongWithTheName } from "@ValenceScreens/components/HouseholdOnboarding/whatIsWrongWithTheName";
import type { FaceChoice } from "@ValenceScreens/components/FaceEditor/FaceEditor.types";
import type { HouseholdOnboardingProps } from "@ValenceScreens/components/HouseholdOnboarding/HouseholdOnboarding.types";
import { t } from "@ValenceI18n/t";

const STEPS = ["name", "picture", "people", "passkey"] as const;

const LABELS = {
  name: t("common.name"),
  picture: t("common.picture"),
  people: t("common.profiles"),
  passkey: t("screens.householdOnboarding.passkey"),
};

const TITLE =
  "text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text";

const SAYS = {
  name: t("screens.householdOnboarding.everybodyWhoWatchesHereSharesThis"),
  picture: t("screens.householdOnboarding.giveTheHouseholdAPictureOr"),
  people: t("screens.householdOnboarding.whoElseWatchesHere"),
};

const PASSKEY_SAYS = {
  reading: t("screens.householdOnboarding.aPasskeyIsOptional"),
  mayAddAPasskey: t("screens.householdOnboarding.aPasskeyIsOptional"),
  hasPasskey: t("screens.householdOnboarding.youHaveAPasskeyForThisAccount"),
  needsAWayIn: t("screens.householdOnboarding.yourAccountHasNoPasswordOrPasskey"),
};

/**
 * Sets an account up the first time somebody signs into it: their name, their face, who else
 * watches with them, and a passkey.
 *
 * Four short steps, and no more, because nobody asked to be here — this stands between somebody and
 * the thing they opened Valence for. A name and a face, which are blank and visible and have no
 * other moment to be set, made with the same editor the profile uses later; then anybody else who
 * watches; then the offer of a passkey, which is easier now than it will ever be again. The offer is
 * optional, except to an account that has no password and no passkey either, which is held there
 * until it has one. Any step already passed can be gone back to.
 *
 * It stands on the same ground, under the same mark, as the way in, and stays where it is as the
 * steps change, since signing in and setting up are one continuous moment to the person going
 * through them.
 *
 * Nothing is recorded as finished until the last step is pressed. Somebody who closes the tab
 * halfway is offered it again rather than being remembered as done. Passing the passkey by here is
 * remembered, so the list of things to try next does not ask again straight away.
 *
 * @param accountId - Whose account is being set up.
 * @param name - What this server calls itself.
 * @param household - The account as it stands, which names the first field.
 * @param onDone - Told when setting up is finished, so the shell can let them through.
 */
const HouseholdOnboarding = ({ accountId, name, household, onDone }: HouseholdOnboardingProps) => {
  const cache = useQueryClient();
  const [step, setStep] = useState<(typeof STEPS)[number]>("name");
  const [called, setCalled] = useState(household.name);
  const [wrong, setWrong] = useState<string | null>(null);
  const [face, setFace] = useState<FaceChoice | null>(null);
  const [isEditingFace, setIsEditingFace] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isWelcoming, setIsWelcoming] = useState(false);

  const asking = useQuery(sessionQueries.wayIn());
  const me = useQuery(profileQueries.watching());
  const standing = useSignInStanding();

  const prefersReducedMotion = useReducedMotionConfig();
  const at = STEPS.indexOf(step);

  const readEverybodyAgain = async (): Promise<void> => {
    await Promise.all([
      cache.invalidateQueries({ queryKey: profileQueries.key }),
      cache.invalidateQueries({ queryKey: householdQueries.key }),
      cache.invalidateQueries({ queryKey: sessionQueries.key }),
    ]);
  };

  const goTo = (next: (typeof STEPS)[number]): void => {
    setWrong(null);
    setStep(next);
  };

  const keepTheName = async (): Promise<void> => {
    const said = whatIsWrongWithTheName(called);

    setWrong(said);

    if (said !== null) {
      return;
    }

    setIsSaving(true);

    const saved = await saveHousehold({ name: called.trim() });

    setIsSaving(false);

    if (saved === null) {
      setWrong(t("screens.householdOnboarding.thatNameCouldNotBeSaved"));

      return;
    }

    await readEverybodyAgain();
    goTo("picture");
  };

  const keepTheFace = async (choice: FaceChoice): Promise<void> => {
    const profile = me.data;

    setIsEditingFace(false);

    if (profile === undefined || profile === null) {
      return;
    }

    setIsSaving(true);

    const refused = await saveProfileDraft(profile, {
      ...draftOfProfile(profile),
      name: called.trim(),
      ...choice,
    });

    setIsSaving(false);
    setWrong(refused);

    if (refused !== null) {
      return;
    }

    setFace(choice);
    await readEverybodyAgain();
  };

  const finish = async (): Promise<void> => {
    setIsSaving(true);

    const done = await finishOnboarding();

    setIsSaving(false);

    if (!done) {
      return;
    }

    if (standing !== "hasPasskey") {
      const progress = readGetStartedProgress(accountId);

      saveGetStartedProgress(accountId, {
        skipped: [...new Set([...progress.skipped, "passkey"])],
      });
    }

    setIsWelcoming(true);
  };

  if (isWelcoming) {
    return (
      <main className="relative flex min-h-svh flex-col overflow-hidden">
        <WayInBackground splashscreen={asking.data?.splashscreen ?? null} />

        <WelcomeToValence name={name} onFinished={onDone} />
      </main>
    );
  }

  const profile = me.data ?? null;

  return (
    <main className="relative isolate flex min-h-svh flex-col px-[clamp(1.5rem,6vw,6rem)] pt-6 pb-[clamp(2.5rem,10vh,6rem)]">
      <WayInBackground splashscreen={asking.data?.splashscreen ?? null} />

      <header className="flex min-h-11 items-center">
        <WayInMark name={name} isSmall />
      </header>

      <div className="mt-auto flex w-full max-w-md flex-col items-start gap-6 pt-16">
        <Stepper
          label={t("screens.householdOnboarding.settingUp")}
          steps={STEPS.map((value) => ({ value, label: LABELS[value] }))}
          current={step}
          shape="bar"
          stepText={(number, total) => t("common.stepNumberOfTotal", { number, total })}
          className="w-full"
        />

        <header className="flex flex-col gap-3">
          <h1 className={TITLE}>{t("server.email.composeLinkEmail.setUpYourAccount")}</h1>

          <p className="text-base text-muted">
            {step === "passkey" ? PASSKEY_SAYS[standing] : SAYS[step]}
          </p>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            variants={revealVariants(prefersReducedMotion)}
            initial="hidden"
            animate="shown"
            exit="gone"
            transition={revealTransition(prefersReducedMotion)}
            className="w-full"
          >
            {step === "name" ? (
              <form
                noValidate
                className="flex flex-col items-start gap-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  void keepTheName();
                }}
              >
                <Field
                  label={t("screens.accountArea.profileSettings.displayName")}
                  description={t(
                    "screens.householdOnboarding.yoursYourFamilysWhateverTheTelevision",
                  )}
                  className="w-full"
                  {...(wrong === null ? {} : { error: wrong })}
                >
                  <Input
                    size="lg"
                    shape="pill"
                    autoFocus
                    value={called}
                    onValueChange={setCalled}
                  />
                </Field>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  shape="pill"
                  morph={false}
                  loading={isSaving}
                >
                  {t("common.continue")}
                </Button>
              </form>
            ) : null}

            {step === "picture" ? (
              <div className="flex flex-col items-start gap-5">
                {profile === null ? null : (
                  <ProfileFace
                    profile={{
                      ...profile,
                      name: called.trim() === "" ? profile.name : called.trim(),
                      ...(face === null ? {} : { avatar: face.avatar, colour: face.colour }),
                    }}
                    pending={face?.photo ?? null}
                    className="size-24 text-3xl"
                  />
                )}

                {wrong === null ? null : (
                  <p role="alert" className="text-sm font-medium text-error-ink">
                    {wrong}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    size="lg"
                    shape="pill"
                    morph={false}
                    icon={ImageIcon}
                    loading={isSaving}
                    disabled={profile === null}
                    onClick={() => {
                      setIsEditingFace(true);
                    }}
                  >
                    {face === null
                      ? t("common.chooseAPicture")
                      : t("screens.householdOnboarding.pickAnother")}
                  </Button>

                  <Button
                    variant="glass"
                    size="lg"
                    shape="pill"
                    morph={false}
                    disabled={isSaving}
                    onClick={() => {
                      goTo("people");
                    }}
                  >
                    {face === null ? t("common.notNow") : t("common.continue")}
                  </Button>
                </div>

                {profile === null ? null : (
                  <FaceEditor
                    isOpen={isEditingFace}
                    onClose={() => {
                      setIsEditingFace(false);
                    }}
                    profile={profile}
                    start={face ?? { avatar: profile.avatar, photo: null, colour: profile.colour }}
                    onUse={(choice) => {
                      void keepTheFace(choice);
                    }}
                  />
                )}
              </div>
            ) : null}

            {step === "people" ? (
              <PeopleStep
                onDone={() => {
                  goTo("passkey");
                }}
              />
            ) : null}

            {step === "passkey" ? (
              <PasskeyStep
                isFinishing={isSaving}
                onFinish={() => {
                  void finish();
                }}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>

        {at === 0 ? null : (
          <Button
            variant="ghost"
            size="sm"
            shape="pill"
            morph={false}
            onClick={() => {
              goTo(STEPS[at - 1] ?? "name");
            }}
          >
            {t("common.back")}
          </Button>
        )}
      </div>
    </main>
  );
};

HouseholdOnboarding.displayName = "HouseholdOnboarding";

export { HouseholdOnboarding };
