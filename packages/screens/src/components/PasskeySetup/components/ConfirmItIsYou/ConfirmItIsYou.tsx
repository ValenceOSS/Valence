import { useState } from "react";
import { Lock as LockIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { confirmItIsYou } from "@ValenceClient/session/auth";
import type { ConfirmItIsYouProps } from "@ValenceScreens/components/PasskeySetup/components/ConfirmItIsYou/ConfirmItIsYou.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks somebody signed in a while ago for their password before they add a passkey, since the server
 * only lets a session signed in lately do that.
 *
 * @param onConfirmed - Told once the password is right.
 */
const ConfirmItIsYou = ({ onConfirmed }: ConfirmItIsYouProps) => {
  const [password, setPassword] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const confirm = async () => {
    setIsConfirming(true);
    setProblem(null);

    const outcome = await confirmItIsYou(password);

    setIsConfirming(false);

    if (outcome.kind === "failed") {
      setProblem(outcome.reason);

      return;
    }

    setPassword("");
    onConfirmed();
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void confirm();
      }}
    >
      <Field
        label={t("common.password")}
        description={t("screens.passkeySetup.confirmItIsYou.youSignedInAWhileAgo")}
        {...(problem === null ? {} : { error: problem })}
      >
        <Input
          type="password"
          value={password}
          onValueChange={setPassword}
          autoComplete="current-password"
          end={
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={LockIcon}
              morph={false}
              disabled={password === ""}
              loading={isConfirming}
            >
              {t("common.confirm")}
            </Button>
          }
        />
      </Field>
    </form>
  );
};

ConfirmItIsYou.displayName = "ConfirmItIsYou";

export { ConfirmItIsYou };
