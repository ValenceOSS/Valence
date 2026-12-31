import { isVideoKind } from '@ValenceContracts/functions/isVideoKind';
import { useCallback, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { useQueryClient } from '@tanstack/react-query';
import { Stepper } from '@ValenceLabs/core/components/Stepper/Stepper';
import { revealTransition } from '@ValenceLabs/core/animations/revealTransition';
import { stepSlide } from '@ValenceLabs/core/animations/stepSlide';
import { thePageScroller } from '@ValenceLabs/core/functions/thePageScroller';
import { useTravelDirection } from '@ValenceLabs/core/functions/useTravelDirection';
import { signInWithUsernameOrEmail } from '@ValenceClient/session/auth';
import { completeSetup } from '@ValenceClient/setup/completeSetup';
import { finishSetupFlow } from '@ValenceClient/setup/finishSetupFlow';
import { finishOnboarding } from '@ValenceClient/household/fetchHousehold';
import { householdQueries } from '@ValenceClient/query/householdQueries';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import type { Library } from '@ValenceContracts/schemas/Library';
import { t } from '@ValenceI18n/t';
import { isLanguage } from '@ValenceI18n/isLanguage';
import { chooseLanguageHere } from '@ValenceClient/language/chooseLanguageHere';
import { chosenLanguageHere } from '@ValenceClient/language/chosenLanguageHere';
import { SAME_AS_THE_DEVICE } from '@ValenceClient/language/SAME_AS_THE_DEVICE';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import { Logo } from '@ValenceLabs/core/components/Logo/Logo';
import { AnimatedHeight } from '@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight';
import { OnColour } from '@ValenceLabs/core/components/OnColour/OnColour';
import { WayInFooter } from '@ValenceScreens/components/WayInFooter/WayInFooter';
import { WayInThemeButton } from '@ValenceScreens/components/WayInThemeButton/WayInThemeButton';
import { AccessStep } from '@ValenceScreens/components/SetupWizard/components/AccessStep/AccessStep';
import { AccountStep } from '@ValenceScreens/components/SetupWizard/components/AccountStep/AccountStep';
import { AddLibrariesStep } from '@ValenceScreens/components/SetupWizard/components/AddLibrariesStep/AddLibrariesStep';
import { ImportFromStep } from '@ValenceScreens/components/SetupWizard/components/ImportFromStep/ImportFromStep';
import { CatalogueStep } from '@ValenceScreens/components/SetupWizard/components/CatalogueStep/CatalogueStep';
import { DoneStep } from '@ValenceScreens/components/SetupWizard/components/DoneStep/DoneStep';
import { HouseholdStep } from '@ValenceScreens/components/SetupWizard/components/HouseholdStep/HouseholdStep';
import { ProfileStep } from '@ValenceScreens/components/SetupWizard/components/ProfileStep/ProfileStep';
import { WelcomeStep } from '@ValenceScreens/components/SetupWizard/components/WelcomeStep/WelcomeStep';
import type {
  AccountDraft,
  ImportedFrom,
  SetupStepId,
  SetupWizardProps,
} from '@ValenceScreens/components/SetupWizard/SetupWizard.types';

const WRONG_SETUP_CODE = 'error.setup.thatSetupCodeIsNotRight';

const ORDER: readonly SetupStepId[] = [
  'welcome',
  'account',
  'access',
  'profile',
  'household',
  'libraries',
  'catalogue',
  'import',
  'done',
];

const STEPS = [
  {
    value: 'welcome',
    label: t('screens.setupWizard.steps.welcome'),
    detail: t('screens.setupWizard.steps.whatSetupDoes'),
  },
  {
    value: 'account',
    label: t('screens.accountDialog.yourAccount'),
    detail: t('screens.setupWizard.steps.theAdministrator'),
  },
  {
    value: 'access',
    label: t('common.access'),
    detail: t('screens.setupWizard.steps.addressesAndHttps'),
  },
  {
    value: 'profile',
    label: t('screens.setupWizard.profileStep.yourProfile'),
    detail: t('screens.setupWizard.steps.howYouAppear'),
  },
  {
    value: 'household',
    label: t('screens.setupWizard.steps.yourHousehold'),
    detail: t('screens.setupWizard.steps.whoWatchesHere'),
  },
  {
    value: 'libraries',
    label: t('common.libraries'),
    detail: t('screens.setupWizard.steps.whereYourMediaIs'),
  },
  {
    value: 'catalogue',
    label: t('screens.setupWizard.catalogueStep.titlesAndArtwork'),
    detail: t('screens.setupWizard.steps.aFreeCatalogueKey'),
  },
  {
    value: 'import',
    label: t('screens.setupWizard.steps.importFromAnotherServer'),
    detail: t('screens.setupWizard.steps.ifYouAreMovingIn'),
  },
  {
    value: 'done',
    label: t('common.done'),
    detail: t('screens.setupWizard.steps.intoValence'),
  },
] as const;

/**
 * Walks whoever opened Valence first through making it theirs, one step at a time: what setup does
 * and the language the server speaks, their account, how the server is reached, their profile and household, a catalogue key, their
 * libraries, and importing
 * from another server if they are moving, followed by what came of it. Steps that
 * follow making the account are shown again to the administrator after a reload, until they finish.
 *
 * @param status - What setup has established so far.
 * @param onComplete - Called once setup is finished and the app can open.
 * @param startsAt - Where to begin: the welcome, or the profile for an administrator coming back to
 *   finish.
 */
const SetupWizard = ({ status, onComplete, startsAt = 'welcome' }: SetupWizardProps) => {
  const cache = useQueryClient();
  const prefersReducedMotion = useReducedMotionConfig();
  const [step, setStep] = useState<SetupStepId>(startsAt);
  const direction = useTravelDirection(ORDER, step);
  const [draft, setDraft] = useState<AccountDraft>({
    name: '',
    username: '',
    email: '',
    password: '',
    again: '',
  });
  const [setupCode, setSetupCode] = useState('');
  const [origins, setOrigins] = useState<string[]>([...status.suggestedTrustedOrigins]);
  const [cookieSecure, setCookieSecure] = useState(status.isSecureContext);
  const [sharesUsageStatistics, setSharesUsageStatistics] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isMade, setIsMade] = useState(startsAt !== 'welcome');
  const [restartRequired, setRestartRequired] = useState(false);
  const [hasCatalogueKey, setHasCatalogueKey] = useState<boolean | null>(null);
  const [libraries, setLibraries] = useState<Library[] | null>(null);
  const needsCatalogue = (libraries ?? []).some((library) => isVideoKind(library.kind));
  const shownSteps = needsCatalogue ? STEPS : STEPS.filter((one) => one.value !== 'catalogue');
  const [scans, setScans] = useState<ReadonlyMap<string, string>>(new Map());
  const [imported, setImported] = useState<ImportedFrom | null>(null);

  const go = useCallback((to: SetupStepId) => {
    setProblem(null);
    setStep(to);
    (thePageScroller() ?? window).scrollTo({ top: 0 });
  }, []);

  const create = async () => {
    setIsCreating(true);
    setProblem(null);

    const email = draft.email.trim();
    const made = await completeSetup({
      setupCode,
      admin: {
        name: draft.name.trim(),
        username: draft.username.trim(),
        password: draft.password,
        ...(email === '' ? {} : { email }),
      },
      trustedOrigins: origins,
      cookieSecure,
      sharesUsageStatistics: sharesUsageStatistics && !status.isTelemetryOffByEnvironment,
      language: chosenLanguageHere(),
    });

    if (made.kind === 'refused') {
      setIsCreating(false);

      if (made.refusal?.code === WRONG_SETUP_CODE) {
        go('welcome');
      }

      setProblem(made.refusal?.message ?? t('screens.setupWizard.setupCouldNotBeCompletedCheck'));

      return;
    }

    if (!made.value.isSignedIn) {
      await signInWithUsernameOrEmail(draft.username.trim(), draft.password);
    }

    chooseLanguageHere(null);
    setIsCreating(false);
    setIsMade(true);
    setRestartRequired(made.value.restartRequired);
    go('profile');
  };

  const finish = async () => {
    await Promise.all([finishSetupFlow(), finishOnboarding()]);
    await cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
    await cache.invalidateQueries({ queryKey: householdQueries.key });
    onComplete();
  };

  const read = useCallback((found: Library[]) => {
    setLibraries(found);
  }, []);

  const content = (() => {
    switch (step) {
      case 'welcome':
        return (
          <WelcomeStep
            language={chosenLanguageHere() ?? SAME_AS_THE_DEVICE}
            onLanguageChange={(picked) => {
              chooseLanguageHere(isLanguage(picked) ? picked : null);
              window.location.reload();
            }}
            setupCode={setupCode}
            onSetupCodeChange={(typed) => {
              setSetupCode(typed);
              setProblem(null);
            }}
            problem={problem}
            onBegin={() => {
              go('account');
            }}
          />
        );
      case 'account':
        return (
          <AccountStep
            draft={draft}
            onChange={setDraft}
            onBack={() => {
              go('welcome');
            }}
            onContinue={() => {
              go('access');
            }}
          />
        );
      case 'access':
        return (
          <AccessStep
            detectedOrigin={status.detectedOrigin}
            suggestedOrigins={status.suggestedTrustedOrigins}
            origins={origins}
            onOriginsChange={setOrigins}
            cookieSecure={cookieSecure}
            onCookieSecureChange={setCookieSecure}
            sharesUsageStatistics={sharesUsageStatistics}
            onSharesUsageStatisticsChange={setSharesUsageStatistics}
            isTelemetryOffByEnvironment={status.isTelemetryOffByEnvironment}
            isCreating={isCreating}
            problem={problem}
            onBack={() => {
              go('account');
            }}
            onCreate={() => {
              void create();
            }}
          />
        );
      case 'profile':
        return (
          <ProfileStep
            onContinue={() => {
              go('household');
            }}
          />
        );
      case 'household':
        return (
          <HouseholdStep
            onBack={() => {
              go('profile');
            }}
            onContinue={() => {
              go('libraries');
            }}
          />
        );
      case 'catalogue':
        return (
          <CatalogueStep
            onBack={() => {
              go('libraries');
            }}
            onSaved={() => {
              setHasCatalogueKey(true);
              go('import');
            }}
            onSkip={() => {
              setHasCatalogueKey(false);
              go('import');
            }}
          />
        );
      case 'libraries':
        return (
          <AddLibrariesStep
            libraries={libraries}
            scans={scans}
            onRead={read}
            onAdded={(library, jobId) => {
              setLibraries((held) => [...(held ?? []), library]);

              if (jobId !== null) {
                setScans((held) => new Map(held).set(library.id, jobId));
              }
            }}
            onBack={() => {
              go('household');
            }}
            onContinue={() => {
              go(needsCatalogue ? 'catalogue' : 'import');
            }}
          />
        );
      case 'import':
        return (
          <ImportFromStep
            onBack={() => {
              go(needsCatalogue ? 'catalogue' : 'libraries');
            }}
            onDone={(what) => {
              setImported(what);
              go('done');
            }}
          />
        );
      case 'done':
        return (
          <DoneStep
            username={isMade && draft.username !== '' ? draft.username.trim() : null}
            origins={startsAt === 'welcome' ? origins : []}
            hasCatalogueKey={hasCatalogueKey}
            libraryCount={libraries?.length ?? 0}
            imported={imported}
            restartRequired={restartRequired}
            onFinish={() => {
              void finish();
            }}
          />
        );
    }
  })();

  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-x-clip px-6 pt-[calc(1.5rem+var(--valence-window-bar))] pb-16 sm:px-10">
      <WayInBackground isAlwaysDark />

      <OnColour className="contents">
        <div className="mx-auto my-auto flex w-full max-w-xl flex-col gap-10">
          <motion.div
            initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={revealTransition(prefersReducedMotion)}
            className="flex justify-center"
          >
            <Logo size={32} isSolid label={t('common.valence')} />
          </motion.div>

          <Stepper
            label={t('screens.setupWizard.setUpValence')}
            steps={shownSteps}
            current={step}
            shape="bar"
            stepText={(number, total) => t('common.stepNumberOfTotal', { number, total })}
            doneText={t('common.done')}
          />

          <AnimatedHeight>
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={step}
                custom={direction}
                variants={stepSlide(prefersReducedMotion)}
                initial="enter"
                animate="center"
                exit="exit"
                transition={revealTransition(prefersReducedMotion)}
              >
                {content}
              </motion.div>
            </AnimatePresence>
          </AnimatedHeight>
        </div>

        <div className="mx-auto mt-12 w-full max-w-xl">
          <WayInFooter />
        </div>

        <div className="fixed end-6 bottom-6 sm:end-10 sm:bottom-10">
          <WayInThemeButton />
        </div>
      </OnColour>
    </main>
  );
};

SetupWizard.displayName = 'SetupWizard';

export { SetupWizard };
