import { useState } from "react";
import { Key as KeyIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { registerPasskey } from "@ValenceClient/session/auth";
import { t } from "@ValenceI18n/t";
import { describePasskeyUnavailability } from "@ValenceScreens/passkeys/isPasskeySupported";
import type { PasskeyOfferProps } from "@ValenceScreens/components/PasskeyOffer/PasskeyOffer.types";

/**
 * The offer of a passkey for the account signed in, as something to take or leave: a way to make one
 * named after this device, which can be renamed later in the security settings, or why this device
 * cannot, or that one has just been made.
 *
 * @param onMade - Told once a passkey is made.
 * @param className - Extra classes for the caller's own layout.
 */
const PasskeyOffer = ({ onMade, className }: PasskeyOfferProps) => {
  const [isMaking, setIsMaking] = useState(false);
  const [hasPasskey, setHasPasskey] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const noPasskeys = describePasskeyUnavailability();

  const make = async (): Promise<void> => {
    setIsMaking(true);

    const outcome = await registerPasskey(t("common.thisDevice"));

    setIsMaking(false);

    if (outcome.kind === "registered") {
      setHasPasskey(true);
      setWrong(null);
      onMade?.();

      return;
    }

    setWrong(
      outcome.kind === "cancelled"
        ? null
        : outcome.kind === "unconfirmed"
          ? t("screens.householdOnboarding.youSignedInAWhileAgo")
          : outcome.reason,
    );
  };

  if (noPasskeys !== null) {
    return <p className={cn("text-sm text-muted", className)}>{noPasskeys}</p>;
  }

  if (hasPasskey) {
    return (
      <p className={cn("text-sm text-text", className)}>
        {t("screens.householdOnboarding.thatIsSetYouCanSign")}
      </p>
    );
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Button
        variant="glass"
        shape="pill"
        icon={KeyIcon}
        morph={false}
        loading={isMaking}
        className="self-start"
        onClick={() => {
          void make();
        }}
      >
        {t("common.addAPasskey")}
      </Button>

      {wrong === null ? null : (
        <p role="alert" className="text-sm font-medium text-error-ink">
          {wrong}
        </p>
      )}
    </div>
  );
};

PasskeyOffer.displayName = "PasskeyOffer";

export { PasskeyOffer };
