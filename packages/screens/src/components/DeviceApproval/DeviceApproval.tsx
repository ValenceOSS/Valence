import { useEffect, useState } from "react";
import { ArrowRight as ArrowRightIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import { WayInMark } from "@ValenceScreens/components/WayInMark/WayInMark";
import { answerDeviceRequest, readDeviceRequest } from "@ValenceClient/session/auth";
import type { DeviceRequest } from "@ValenceClient/session/auth";
import { isKodiAsking } from "@ValenceClient/session/isKodiAsking";
import { DeviceLabel } from "@ValenceScreens/components/DeviceLabel/DeviceLabel";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { tidyTheCode } from "@ValenceCore/functions/tidyTheCode";
import type { DeviceApprovalProps } from "@ValenceScreens/components/DeviceApproval/DeviceApproval.types";

type Standing = "asking" | "reading" | "unknown" | "allowed" | "refused" | "wrong";

/**
 * The other half of signing a television in: the phone says yes.
 *
 * Reached by opening the address the television shows, or scanning its code, and then typing the code
 * the television shows. The code is always typed, never carried in the address: typing what is on the
 * screen is what shows that the person saying yes is in front of that television, rather than holding
 * a link or a photograph of one.
 *
 * The code is checked against the server before anything is offered, so what somebody approves is a
 * request that exists rather than a string they typed. Turning it down is offered as plainly as
 * letting it in, because somebody who was not expecting to be asked is the case this exists for.
 *
 * @param name - What this instance is called.
 */
const DeviceApproval = ({ name }: DeviceApprovalProps) => {
  const [typed, setTyped] = useState("");
  const [standing, setStanding] = useState<Standing>("asking");
  const [isAnswering, setIsAnswering] = useState(false);
  const [asking, setAsking] = useState<DeviceRequest["asking"]>(null);

  useEffect(() => {
    if (standing !== "reading") {
      return;
    }

    let isStillHere = true;

    void readDeviceRequest(tidyTheCode(typed)).then((found) => {
      if (!isStillHere) {
        return;
      }

      setAsking(found?.asking ?? null);
      setStanding(found === null ? "wrong" : found.status === "pending" ? "unknown" : "wrong");
    });

    return () => {
      isStillHere = false;
    };
  }, [standing, typed]);

  const isKodi = isKodiAsking(asking);

  const answer = async (isAllowed: boolean): Promise<void> => {
    setIsAnswering(true);

    const recorded = await answerDeviceRequest(tidyTheCode(typed), isAllowed);

    setIsAnswering(false);
    setStanding(!recorded ? "wrong" : isAllowed ? "allowed" : "refused");
  };

  return (
    <main className="relative isolate flex min-h-svh flex-col px-[clamp(1.5rem,6vw,6rem)] pt-6 pb-[clamp(2.5rem,10vh,6rem)]">
      <WayInBackground />

      <header className="flex min-h-11 items-center">
        <WayInMark name={name} isSmall />
      </header>

      <div className="mt-auto flex w-full max-w-md flex-col items-start gap-6 pt-16">
        <h1 className="text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text">
          {isKodi ? t("common.signInToKodi") : t("common.signInATelevision")}
        </h1>

        <p className="text-base text-muted">
          {t("screens.deviceApproval.aTelevisionShowedYouACode", { name })}
        </p>

        {standing === "allowed" ? (
          <p role="status" className="text-base text-text">
            {isKodi
              ? t("screens.deviceApproval.doneKodiWillBeSignedIn")
              : t("screens.deviceApproval.doneTheTelevisionShouldBeWatching")}
          </p>
        ) : standing === "refused" ? (
          <p role="status" className="text-base text-text">
            {isKodi
              ? t("screens.deviceApproval.deniedKodiWasNotSignedIn")
              : t("screens.deviceApproval.turnedDownNothingWasSignedIn")}
          </p>
        ) : standing === "reading" ? (
          <Spinner label={t("screens.deviceApproval.checkingThatCode")} />
        ) : standing === "unknown" ? (
          <div className="flex flex-col items-start gap-5">
            <p className="text-lg font-medium text-text">
              {isKodi ? t("common.kodiIsAskingToSignIn") : t("common.aTelevisionIsAskingToSign")}
            </p>

            {asking === null ? null : (
              <span className="flex flex-col gap-1 text-sm">
                <DeviceLabel
                  device={translateMessage(asking.device)}
                  client={translateMessage(asking.client)}
                  identity={asking.identity}
                  clientKind="tv"
                />
                {asking.address === null ? null : (
                  <span className="text-xs text-muted">
                    {t("common.askedFromAddress", { address: asking.address })}
                  </span>
                )}
              </span>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="lg"
                shape="pill"
                morph={false}
                loading={isAnswering}
                onClick={() => {
                  void answer(true);
                }}
              >
                {t("common.yesThatIsMine")}
              </Button>

              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                morph={false}
                disabled={isAnswering}
                onClick={() => {
                  void answer(false);
                }}
              >
                {t("common.noIDidNotAskFor")}
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="w-full"
            onSubmit={(event) => {
              event.preventDefault();
              setStanding("reading");
            }}
          >
            <Field
              label={t("common.theCodeOnTheTelevision")}
              {...(standing === "wrong" ? { error: t("common.thatCodeHasRunOutOr") } : {})}
            >
              <Input
                size="lg"
                shape="pill"
                code
                autoFocus
                autoComplete="one-time-code"
                value={typed}
                onValueChange={(next) => {
                  setTyped(next);
                }}
                end={
                  <Button
                    type="submit"
                    variant="primary"
                    shape="pill"
                    icon={ArrowRightIcon}
                    label={t("common.continue")}
                    tooltip={false}
                    morph={false}
                    disabled={tidyTheCode(typed) === ""}
                  />
                }
              />
            </Field>
          </form>
        )}
      </div>
    </main>
  );
};

DeviceApproval.displayName = "DeviceApproval";

export { DeviceApproval };
