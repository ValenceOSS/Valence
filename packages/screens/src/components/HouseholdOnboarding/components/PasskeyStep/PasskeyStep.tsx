import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { say as toast } from "@ValenceLabs/core/components/Toast/say";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { giveFirstPassword } from "@ValenceClient/setup/giveFirstPassword";
import { MINIMUM_PASSWORD_LENGTH } from "@ValenceContracts/constants/MINIMUM_PASSWORD_LENGTH";
import { PasskeyOffer } from "@ValenceScreens/components/PasskeyOffer/PasskeyOffer";
import { useSignInStanding } from "@ValenceScreens/passkeys/useSignInStanding";
import type { PasskeyStepProps } from "@ValenceScreens/components/HouseholdOnboarding/components/PasskeyStep/PasskeyStep.types";
import { t } from "@ValenceI18n/t";

/**
 * The last step of setting a household up. A passkey is offered as something to take or leave to an
 * account that signs in with a password, and shown as done to one that made a passkey when it was
 * set up. An account with neither, which set up with a passkey that did not take, cannot finish
 * until it has a passkey or a password, since otherwise this browser is its only way back in.
 *
 * @param isFinishing - Whether finishing is under way.
 * @param onFinish - Called to finish setting up.
 */
const PasskeyStep = ({ isFinishing, onFinish }: PasskeyStepProps) => {
  const cache = useQueryClient();
  const standing = useSignInStanding();
  const [isChoosingAPassword, setIsChoosingAPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [isKeeping, setIsKeeping] = useState(false);

  const readAgain = async (): Promise<void> => {
    await cache.invalidateQueries({ queryKey: sessionQueries.passkeys().queryKey });
    await cache.invalidateQueries({ queryKey: sessionQueries.password().queryKey });
  };

  const keepThePassword = async (): Promise<void> => {
    setIsKeeping(true);
    setProblem(null);

    const refused = await giveFirstPassword(password);

    setIsKeeping(false);

    if (refused !== null) {
      setProblem(refused.message);

      return;
    }

    toast(t("screens.firstPassword.passwordSet"));
    await readAgain();
  };

  return (
    <div className="flex flex-col gap-5">
      {standing === "hasPasskey" ? (
        <p className="text-base text-text">
          {t("screens.householdOnboarding.thatIsSetYouCanSign")}
        </p>
      ) : isChoosingAPassword && standing === "needsAWayIn" ? (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void keepThePassword();
          }}
        >
          <Field
            label={t("common.password")}
            description={t("common.atLeastCountCharacters", { count: MINIMUM_PASSWORD_LENGTH })}
            {...(problem === null ? {} : { error: problem })}
          >
            <Input
              type="password"
              size="lg"
              shape="pill"
              autoComplete="new-password"
              autoFocus
              value={password}
              onValueChange={setPassword}
            />
          </Field>

          <Button
            type="submit"
            variant="secondary"
            size="lg"
            shape="pill"
            morph={false}
            className="self-start"
            loading={isKeeping}
            disabled={password.length < MINIMUM_PASSWORD_LENGTH}
          >
            {t("screens.adminArea.accountsPanel.setAPassword")}
          </Button>
        </form>
      ) : (
        <PasskeyOffer
          onMade={() => {
            void readAgain();
          }}
        />
      )}

      {standing !== "needsAWayIn" ? null : (
        <Button
          variant="ghost"
          size="sm"
          shape="pill"
          morph={false}
          className="self-start"
          onClick={() => {
            setIsChoosingAPassword((current) => !current);
          }}
        >
          {isChoosingAPassword
            ? t("common.useAPasskeyInstead")
            : t("screens.welcomePage.useAPasswordInstead")}
        </Button>
      )}

      <Button
        variant="primary"
        size="lg"
        shape="pill"
        morph={false}
        className="self-start"
        loading={isFinishing}
        disabled={standing === "needsAWayIn" || standing === "reading"}
        onClick={onFinish}
      >
        {t("screens.householdOnboarding.finish")}
      </Button>
    </div>
  );
};

PasskeyStep.displayName = "PasskeyStep";

export { PasskeyStep };
