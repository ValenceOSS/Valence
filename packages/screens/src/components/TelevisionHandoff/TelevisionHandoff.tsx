import { useCallback, useEffect, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { QrCode } from "@ValenceLabs/core/components/QrCode/QrCode";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import { askWhetherTheDeviceMayIn, startDeviceGrant } from "@ValenceClient/session/auth";
import { anAddressAPhoneCanReach } from "@ValenceClient/session/anAddressAPhoneCanReach";
import { whereToTypeTheCode } from "@ValenceClient/session/whereToTypeTheCode";
import type { DeviceGrant } from "@ValenceClient/session/auth";
import type { TelevisionHandoffProps } from "@ValenceScreens/components/TelevisionHandoff/TelevisionHandoff.types";
import { t } from "@ValenceI18n/t";

const SLOWS_BY_SECONDS = 5;

/**
 * Signs a television in from a phone, because spelling an address and a password out with a remote
 * is the worst few minutes anybody has with a media server.
 *
 * The television asks for a code, shows it, and waits. Somebody opens the address on their phone,
 * signs in there the way they always do, and says yes. Nothing secret is typed on the television and
 * nothing secret is shown on it: the code on screen is not the one being polled with, so a person
 * reading it off a photograph gets nowhere without also being signed in to this household.
 *
 * Polled rather than pushed, and the reason is the whole situation: a television that has not signed
 * in has no account for a realtime message to be addressed to. The grant names its own rate to ask
 * at, and a server that says to slow down is obeyed rather than argued with.
 *
 * @param name - What this instance is called.
 * @param onSignedIn - Told when the television has been let in.
 */
const TelevisionHandoff = ({ name, onSignedIn }: TelevisionHandoffProps) => {
  const [grant, setGrant] = useState<DeviceGrant | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const askAgain = useCallback(() => {
    setGrant(null);
    setProblem(null);
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let isStillHere = true;

    void startDeviceGrant().then((started) => {
      if (!isStillHere) {
        return;
      }

      if (started === null) {
        setProblem(t("common.valenceCouldNotBeReached"));

        return;
      }

      setGrant(started);
    });

    return () => {
      isStillHere = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (grant === null) {
      return;
    }

    let isStillHere = true;
    let waitSeconds = grant.intervalSeconds;
    let next: ReturnType<typeof setTimeout> | null = null;

    const ask = async (): Promise<void> => {
      const outcome = await askWhetherTheDeviceMayIn(grant.deviceCode);

      if (!isStillHere) {
        return;
      }

      if (outcome.kind === "signedIn") {
        onSignedIn();

        return;
      }

      if (outcome.kind === "refused") {
        setProblem(t("screens.televisionHandoff.thatWasTurnedDownOnThe"));

        return;
      }

      if (outcome.kind === "expired") {
        setProblem(t("screens.televisionHandoff.thatCodeRanOutAskFor"));

        return;
      }

      if (outcome.kind === "failed") {
        setProblem(outcome.reason);

        return;
      }

      if (outcome.kind === "slowDown") {
        waitSeconds += SLOWS_BY_SECONDS;
      }

      next = setTimeout(() => {
        void ask();
      }, waitSeconds * 1000);
    };

    next = setTimeout(() => {
      void ask();
    }, waitSeconds * 1000);

    return () => {
      isStillHere = false;

      if (next !== null) {
        clearTimeout(next);
      }
    };
  }, [grant, onSignedIn]);

  return (
    <main className="relative isolate flex min-h-svh flex-col justify-end px-[clamp(2rem,6vw,7rem)] pt-16 pb-[clamp(3rem,10vh,7rem)]">
      <WayInBackground />

      <div className="flex w-full flex-wrap items-end justify-between gap-x-16 gap-y-10">
        <div className="flex max-w-2xl flex-col items-start gap-6">
          <h1 className="text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text">
            {t("common.signInWithYourPhone")}
          </h1>

          <p className="max-w-lg text-lg text-muted">
            {t("screens.televisionHandoff.nobodyShouldHaveToSpellA", { value: name })}
          </p>

          {problem !== null ? (
            <>
              <p role="alert" className="text-lg font-medium text-error-ink">
                {problem}
              </p>

              <Button variant="primary" size="lg" shape="pill" morph={false} onClick={askAgain}>
                {t("screens.televisionHandoff.askForAnotherCode")}
              </Button>
            </>
          ) : grant === null ? (
            <Spinner label={t("screens.televisionHandoff.askingForACode")} size="lg" />
          ) : (
            <>
              <p className="text-lg text-muted">
                {whereToTypeTheCode(
                  anAddressAPhoneCanReach(grant.verificationUri, window.location.origin),
                )}
              </p>

              <p className="font-mono text-[clamp(3rem,6vw,5rem)] leading-none font-semibold tracking-[0.2em] text-text">
                {grant.userCode}
              </p>

              <p role="status" className="text-base text-muted">
                {t("screens.televisionHandoff.waitingForYouToSayYes")}
              </p>
            </>
          )}
        </div>

        {grant === null || problem !== null ? null : (
          <QrCode
            value={anAddressAPhoneCanReach(grant.verificationUriComplete, window.location.origin)}
            label={t("common.openThisOnYourPhone")}
            size={220}
          />
        )}
      </div>
    </main>
  );
};

TelevisionHandoff.displayName = "TelevisionHandoff";

export { TelevisionHandoff };
