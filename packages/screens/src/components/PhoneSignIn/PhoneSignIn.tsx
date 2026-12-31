import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { handBackToThePhone } from "@ValenceClient/phone/handBackToThePhone";
import { signedInOnThisPage } from "@ValenceScreens/phone/signedInOnThisPage";
import type { PhoneSignInProps } from "@ValenceScreens/components/PhoneSignIn/PhoneSignIn.types";
import { t } from "@ValenceI18n/t";

type Standing = "asking" | "handing" | "handed" | "failed";

/**
 * The page an app opens to sign somebody in with what only a browser can do, such as a passkey, and
 * hands the session back to it — the phone app, or the desktop app on a Mac or Linux, which opens
 * this page in the person's own browser and names a port on this machine to be handed it at.
 *
 * Somebody who signed in on this page just now is handed straight back, since signing in was them
 * saying yes. Somebody the browser already had signed in says yes first: handing it back the moment
 * the page loaded would let a link sent to somebody already signed in give their session to whatever
 * answers to the app's address on their phone. Only this page's own memory says which it was, so
 * nothing in a link can claim it. Handing back can be tried again where it did not go through.
 *
 * @param name - What this instance is called.
 */
const PhoneSignIn = ({ name }: PhoneSignInProps) => {
  const { challenge, port } = useSearch({ strict: false });
  const who = useQuery(sessionQueries.who());
  const whoName = who.data?.name ?? null;
  const [standing, setStanding] = useState<Standing>("asking");
  const hasHandedOnItsOwn = useRef(false);

  const handBack = async (asked: string): Promise<void> => {
    setStanding("handing");

    const url = await handBackToThePhone(asked, port ?? null);

    if (url === null) {
      setStanding("failed");

      return;
    }

    setStanding("handed");
    window.location.assign(url);
  };

  useEffect(() => {
    if (challenge === undefined || hasHandedOnItsOwn.current || !signedInOnThisPage.read()) {
      return;
    }

    hasHandedOnItsOwn.current = true;
    signedInOnThisPage.forget();
    void handBack(challenge);
  });

  const asked = challenge ?? null;

  return (
    <main className="relative isolate flex min-h-svh flex-col justify-end px-[clamp(1.5rem,6vw,6rem)] pt-16 pb-[clamp(2.5rem,10vh,6rem)]">
      <WayInBackground />

      <div className="flex w-full max-w-xl flex-col items-start gap-6">
        <h1 className="text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text">
          {t("screens.phoneSignIn.signInTheApp")}
        </h1>

        <p className="max-w-md text-base text-muted">
          {whoName === null
            ? t("screens.phoneSignIn.theNameAppAskedToSignInAsYou", { name })
            : t("screens.phoneSignIn.theNameAppAskedToSignInAsWho", { name, who: whoName })}
        </p>

        {asked === null ? (
          <p className="max-w-md text-base text-text">
            {t("screens.phoneSignIn.thisPageIsOpenedByThe")}
          </p>
        ) : standing === "handed" ? (
          <p className="max-w-md text-base text-text">
            {t("screens.phoneSignIn.signedInBackToTheApp")}
          </p>
        ) : (
          <>
            <p
              role={standing === "failed" ? "alert" : undefined}
              className={
                standing === "failed"
                  ? "max-w-md text-base font-medium text-error-ink"
                  : "max-w-md text-base text-text"
              }
            >
              {standing === "failed"
                ? t("screens.phoneSignIn.thatDidNotWorkTryAgain")
                : t("screens.phoneSignIn.onlyContinueIfYouOpenedThis")}
            </p>

            <Button
              variant="primary"
              size="lg"
              shape="pill"
              morph={false}
              loading={standing === "handing"}
              onClick={() => {
                void handBack(asked);
              }}
            >
              {standing === "failed" ? t("common.tryAgain") : t("common.continue")}
            </Button>
          </>
        )}
      </div>
    </main>
  );
};

PhoneSignIn.displayName = "PhoneSignIn";

export { PhoneSignIn };
