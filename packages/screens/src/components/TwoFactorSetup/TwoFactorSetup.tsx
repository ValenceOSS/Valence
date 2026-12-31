import { useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { QrCode } from "@ValenceLabs/core/components/QrCode/QrCode";
import { disableTwoFactor, enableTwoFactor, verifyTotp } from "@ValenceClient/session/auth";
import {
  readTotpSecret,
  formatTotpSecret,
} from "@ValenceScreens/components/TwoFactorSetup/readTotpSecret";
import type {
  Enrollment,
  SetupStage,
  TwoFactorSetupProps,
} from "@ValenceScreens/components/TwoFactorSetup/TwoFactorSetup.types";
import { t } from "@ValenceI18n/t";

/**
 * Turns two-factor on and off for an account. Enrolling asks for the password again, shows the secret
 * as both a code to scan and characters to type, and hands over the backup codes once — anyone who
 * loses both their authenticator and those codes loses the account.
 *
 * @param isEnabled - Whether two-factor is on at the moment.
 * @param onChanged - Called after it is turned on or off.
 */
const TwoFactorSetup = ({ isEnabled, onChanged }: TwoFactorSetupProps) => {
  const [stage, setStage] = useState<SetupStage>("idle");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const reset = () => {
    setStage("idle");
    setPassword("");
    setCode("");
    setEnrollment(null);
    setError(null);
  };

  const begin = async () => {
    if (password.length === 0) {
      setError(t("screens.twoFactorSetup.enterYourPasswordToContinue"));

      return;
    }

    setError(null);
    setIsBusy(true);

    try {
      const started = await enableTwoFactor(password);

      if (started === null) {
        setError(t("screens.twoFactorSetup.thatPasswordIsIncorrect"));

        return;
      }

      setEnrollment({
        totpURI: started.totpURI,
        secret: readTotpSecret(started.totpURI),
        backupCodes: started.backupCodes,
      });
      setPassword("");
      setStage("showSecret");
    } catch {
      setError(t("common.couldNotReachTheServerCheck"));
    } finally {
      setIsBusy(false);
    }
  };

  const confirm = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setError(t("screens.twoFactorSetup.authenticatorCodesAre6Digits"));

      return;
    }

    setError(null);
    setIsBusy(true);

    try {
      if (!(await verifyTotp(code.trim()))) {
        setError(t("common.thatCodeIsNotValidTry"));

        return;
      }

      reset();
      onChanged();
    } catch {
      setError(t("common.couldNotReachTheServerCheck"));
    } finally {
      setIsBusy(false);
    }
  };

  const disable = async () => {
    if (password.length === 0) {
      setError(t("screens.twoFactorSetup.enterYourPasswordToContinue"));

      return;
    }

    setError(null);
    setIsBusy(true);

    try {
      if (!(await disableTwoFactor(password))) {
        setError(t("screens.twoFactorSetup.thatPasswordIsIncorrect"));

        return;
      }

      reset();
      onChanged();
    } catch {
      setError(t("common.couldNotReachTheServerCheck"));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex flex-col">
      <ListRow
        title={t("common.twoStepSignIn")}
        description={
          isEnabled ? t("common.yourAccountAsksForACode") : t("common.aCodeFromAnAuthenticatorApp")
        }
      >
        {stage !== "idle" ? undefined : isEnabled ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setStage("disable");
            }}
          >
            {t("common.turnOff")}
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setStage("confirmPassword");
            }}
          >
            {t("common.setUp")}
          </Button>
        )}
      </ListRow>

      <div className="flex flex-col gap-4 empty:hidden [&:not(:empty)]:pb-4">
        {error === null ? null : (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}

        {stage === "confirmPassword" || stage === "disable" ? (
          <form
            noValidate
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void (stage === "disable" ? disable() : begin());
            }}
          >
            <Field
              label={t("common.password")}
              description={t("common.confirmItIsYouBeforeChanging")}
            >
              <Input
                type="password"
                value={password}
                onValueChange={setPassword}
                autoComplete="current-password"
              />
            </Field>

            <div className="flex gap-2">
              <Button type="submit" variant="primary" loading={isBusy}>
                {t("common.continue")}
              </Button>
              <Button type="button" variant="ghost" onClick={reset}>
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        ) : null}

        {stage === "showSecret" && enrollment !== null ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-text/60">
              {t("screens.twoFactorSetup.scanThisWithYourAuthenticatorApp")}
            </p>

            <QrCode
              value={enrollment.totpURI}
              label={t("screens.twoFactorSetup.twoFactorSetupQRCode")}
            />

            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-text">
                {t("screens.twoFactorSetup.setupKey")}
              </span>
              <code className="rounded-[calc(12px*var(--round))] bg-wash px-3 py-2 font-mono text-sm text-text">
                {formatTotpSecret(enrollment.secret)}
              </code>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-text">
                {t("screens.twoFactorSetup.backupCodes")}
              </span>
              <p className="text-sm text-text/60">{t("common.saveTheseNowEachWorksOnce")}</p>
              <ul className="grid grid-cols-2 gap-1 rounded-[calc(12px*var(--round))] bg-wash p-3 font-mono text-sm text-text">
                {enrollment.backupCodes.map((backupCode) => (
                  <li key={backupCode}>{backupCode}</li>
                ))}
              </ul>
            </div>

            <form
              noValidate
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void confirm();
              }}
            >
              <Field
                label={t("common.authenticatorCode")}
                description={t("common.enterACodeFromYourApp")}
              >
                <Input
                  value={code}
                  onValueChange={setCode}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="123456"
                />
              </Field>

              <div className="flex gap-2">
                <Button type="submit" variant="primary" loading={isBusy}>
                  {t("common.turnOnTwoFactor")}
                </Button>
                <Button type="button" variant="ghost" onClick={reset}>
                  {t("common.cancel")}
                </Button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
};

TwoFactorSetup.displayName = "TwoFactorSetup";

export { TwoFactorSetup };
