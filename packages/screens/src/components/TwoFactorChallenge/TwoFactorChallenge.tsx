import { useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { OtpInput } from "@ValenceLabs/core/components/OtpInput/OtpInput";
import { verifyBackupCode, verifyTotp } from "@ValenceClient/session/auth";
import type {
  ChallengeMode,
  TwoFactorChallengeProps,
} from "@ValenceScreens/components/TwoFactorChallenge/TwoFactorChallenge.types";
import { t } from "@ValenceI18n/t";

const TOTP_LENGTH = 6;

/**
 * Asks for the second step of signing in to an account with two-factor turned on: either the code
 * from an authenticator, or one of the backup codes for anybody who has lost the device holding it.
 *
 * @param onVerified - Called once the second step is accepted.
 */
const TwoFactorChallenge = ({ onVerified }: TwoFactorChallengeProps) => {
  const [mode, setMode] = useState<ChallengeMode>("totp");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isChecking = useRef(false);
  const hasPassed = useRef(false);

  const isTotp = mode === "totp";

  const submit = async (entered = code) => {
    const trimmed = entered.trim();

    if (isChecking.current || hasPassed.current) {
      return;
    }

    if (trimmed.length === 0) {
      setError(
        isTotp ? t("common.enterTheCodeFromYourAuthenticator") : t("common.enterABackupCode"),
      );

      return;
    }

    if (isTotp && !/^\d{6}$/.test(trimmed)) {
      setError(
        t("screens.twoFactorChallenge.authenticatorCodesAreTOTPLENGTHDigits", {
          TOTP_LENGTH: TOTP_LENGTH.toString(),
        }),
      );

      return;
    }

    setError(null);
    setIsSubmitting(true);
    isChecking.current = true;

    try {
      const accepted = isTotp ? await verifyTotp(trimmed) : await verifyBackupCode(trimmed);

      if (!accepted) {
        setError(isTotp ? t("common.thatCodeIsNotValidTry") : t("common.thatBackupCodeIsNotValid"));

        return;
      }

      hasPassed.current = true;
      onVerified();
    } catch {
      setError(t("common.couldNotReachTheServerCheck"));
    } finally {
      isChecking.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <form
      noValidate
      className="flex w-full flex-col items-start gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <p className="text-sm text-muted">
        {isTotp ? t("common.enterTheCurrentCodeFromYour") : t("common.enterOneOfTheBackupCodes")}
      </p>

      <Field
        label={isTotp ? t("common.authenticatorCode") : t("common.backupCode")}
        hideLabel
        className="w-full"
        {...(error === null ? {} : { error })}
      >
        {isTotp ? (
          <OtpInput
            length={TOTP_LENGTH}
            size="lg"
            autoFocus
            value={code}
            onValueChange={(typed) => {
              setCode(typed);
              setError(null);
            }}
            onComplete={(typed) => {
              void submit(typed);
            }}
            autoComplete="one-time-code"
          />
        ) : (
          <Input
            size="lg"
            shape="pill"
            autoFocus
            value={code}
            onValueChange={(typed) => {
              setCode(typed);
              setError(null);
            }}
            autoComplete="one-time-code"
            placeholder={t("common.backupCode")}
          />
        )}
      </Field>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" shape="pill" morph={false} loading={isSubmitting}>
          {t("screens.twoFactorChallenge.verify")}
        </Button>

        <Button
          type="button"
          variant="ghost"
          morph={false}
          onClick={() => {
            setMode(isTotp ? "backup" : "totp");
            setCode("");
            setError(null);
          }}
        >
          {isTotp ? t("common.useABackupCodeInstead") : t("common.useMyAuthenticatorAppInstead")}
        </Button>
      </div>
    </form>
  );
};

TwoFactorChallenge.displayName = "TwoFactorChallenge";

export { TwoFactorChallenge };
