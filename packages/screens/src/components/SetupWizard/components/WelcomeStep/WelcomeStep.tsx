import { useId, useState } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { revealTransition } from '@ValenceLabs/core/animations/revealTransition';
import { t } from '@ValenceI18n/t';
import { languageChoices } from '@ValenceClient/language/languageChoices';
import { CopyableAddress } from '@ValenceScreens/components/CopyableAddress/CopyableAddress';
import { DOCKER_COMMANDS } from '@ValenceScreens/admin/DOCKER_COMMANDS';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import type { WelcomeStepProps } from '@ValenceScreens/components/SetupWizard/components/WelcomeStep/WelcomeStep.types';

const BUTTON_LEAD = 0.45;

/**
 * The first step of setup: that nobody has an account here yet, what the next few minutes ask, the
 * language the server speaks to everybody who does not choose their own, the code that shows whoever
 * is setting it up runs it with the command that shows it, and the shelves waiting to be filled.
 *
 * @param language - The language chosen, or the choice to follow each device.
 * @param onLanguageChange - Told when another is chosen.
 * @param setupCode - The code typed so far.
 * @param onSetupCodeChange - Told as it changes.
 * @param problem - Why the code was refused, where it was.
 * @param onBegin - Told to go on to the first question, once a code is typed.
 */
const WelcomeStep = ({
  language,
  onLanguageChange,
  setupCode,
  onSetupCodeChange,
  problem,
  onBegin,
}: WelcomeStepProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const formId = useId();
  const hasCode = setupCode.trim() !== '';
  const [isAsked, setIsAsked] = useState(false);
  const shown =
    problem ??
    (isAsked && !hasCode ? t('screens.setupWizard.welcomeStep.enterTheSetupCode') : null);

  return (
    <SetupStepFrame
      title={t('screens.setupWizard.setUpValence')}
      actions={
        <motion.span
          className="flex"
          initial={{ opacity: 0, scale: prefersReducedMotion === true ? 1 : 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...revealTransition(prefersReducedMotion, 'bouncy'), delay: BUTTON_LEAD }}
        >
          <Button type="submit" form={formId} variant="primary" morph={false}>
            {t('screens.setupWizard.welcomeStep.makeYourAccount')}
          </Button>
        </motion.span>
      }
    >
      <form
        id={formId}
        noValidate
        className="flex w-full flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();

          setIsAsked(true);

          if (hasCode) {
            onBegin();
          }
        }}
      >
        <Field
          label={t('common.language')}
          description={t('screens.setupWizard.welcomeStep.languageDetail')}
        >
          <Select
            value={language}
            onValueChange={(picked) => {
              if (picked !== null) {
                onLanguageChange(picked);
              }
            }}
            className="w-full"
          >
            {languageChoices(t('screens.adminArea.serverCard.userDefined')).map((choice) => (
              <SelectItem key={choice.id} value={choice.id}>
                {choice.label}
              </SelectItem>
            ))}
          </Select>
        </Field>

        <Field
          label={t('screens.setupWizard.welcomeStep.setupCode')}
          description={t('screens.setupWizard.welcomeStep.onlyTheLatestCodeWorks')}
          {...(shown === null ? {} : { error: shown })}
        >
          <Input
            code
            autoComplete="off"
            spellCheck={false}
            autoFocus
            value={setupCode}
            onValueChange={onSetupCodeChange}
          />
        </Field>

        <CopyableAddress
          title={t('screens.setupWizard.welcomeStep.showTheSetupCode')}
          detail={t('screens.adminArea.restoreBackupDialog.runThisBesideYourComposeFile')}
          address={DOCKER_COMMANDS.setupCode}
        />
      </form>
    </SetupStepFrame>
  );
};

WelcomeStep.displayName = 'WelcomeStep';

export { WelcomeStep };
