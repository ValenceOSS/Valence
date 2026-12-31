import { useState } from "react";
import { useUnderTheWindowBar } from "@ValenceScreens/desktop/useUnderTheWindowBar";
import { motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { ArrowRight } from "@keyline-icons/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import { WayInMark } from "@ValenceScreens/components/WayInMark/WayInMark";
import { readServerAddress } from "@ValenceClient/session/readServerAddress";
import { reachServer } from "@ValenceScreens/components/ConnectToServer/reachServer";
import { ServerChoices } from "@ValenceScreens/components/ConnectToServer/components/ServerChoices/ServerChoices";
import type { ConnectToServerProps } from "@ValenceScreens/components/ConnectToServer/ConnectToServer.types";
import { t } from "@ValenceI18n/t";
import { nameWithoutItsPort } from "@ValenceClient/session/nameWithoutItsPort";
import { readServerBrand } from "@ValenceClient/session/readServerBrand";
import { useServerBrands } from "@ValenceClient/session/useServerBrands";
import { useServerBackdrops } from "@ValenceClient/session/useServerBackdrops";
import type { ServerChoice } from "@ValenceScreens/components/ConnectToServer/components/ServerChoices/ServerChoices.types";

/**
 * An address as somebody would say it, without the part a browser adds for them.
 *
 * @param address - The address.
 * @returns It, less its scheme.
 */

const withoutScheme = (address: string): string => address.replace(/^https?:\/\//u, "");

/**
 * Asks which Valence this client is for, which a client that serves its own pages has no way of
 * knowing and a browser never has to ask.
 *
 * Dressed as the way in, because it is the way in. This and the profile gate are the two screens
 * somebody meets before there is anything of theirs to look at, and they are one moment rather than
 * two: the same backdrop, the same mark above the same size of heading, the same pill of a field and
 * the same button under it. Drawn as an ordinary form on a flat page, the first screen of the
 * application looked like a setup step for something else.
 *
 * The address is tried before it is kept. A typo that is only discovered at the next request looks
 * like a broken application rather than a wrong address, and somebody who has just installed
 * something has no reason to assume it is their fault.
 *
 * Somebody arriving here because the server they already named stopped answering is shown that
 * address and told so, rather than an empty box — they came here to correct a detail or to wait, not
 * to remember what they typed months ago.
 *
 * A server running on this machine is found rather than asked for, and offered as something to
 * press. Finding one is not the same as it being theirs — somebody may run two, or be setting one up
 * while watching another — so it is offered rather than assumed, and the box is still there for
 * anybody whose Valence is somewhere else.
 *
 * So is a server another machine on the network announced, by the name it announced, in the same
 * list after the ones on this machine, since this machine is on the network too and somebody choosing
 * wants one place to look. Both have answered before being offered, so pressing one connects.
 *
 * Found servers and those used before are each a list under their own heading, in one column.
 *
 * So, too, is one this client was pointed at before, since typing an address twice is typing it once
 * too many. Those have not necessarily answered lately, so pressing one tries it the way the box
 * would, and says so where it no longer answers. One already offered as found is not offered again.
 * Each server's choice carries the picture behind its sign-in screen, blurred, where it has one.
 *
 * The box to type an address sits under the lists, always there for a Valence somewhere else, and
 * takes the cursor only where there is nothing to choose.
 *
 * The foot names this build, where the client has one, for whoever is about to report that something
 * here did not work.
 *
 * @param onConnected - Told the address, once something answered at it.
 * @param startWith - What to put in the box, for somebody being asked again.
 * @param couldNotReach - The address that stopped answering, where that is why they are here.
 * @param reach - How to ask whether a Valence is there, which a test replaces.
 * @param found - Servers already found on this machine, which have answered before being offered.
 * @param nearby - Servers heard on the network, which have answered before being offered.
 * @param recent - Servers this client was pointed at before, the latest first.
 * @param readBrand - How each server listed is asked for its name and logo, which a client that
 *   cannot ask another server from the page replaces.
 * @param readBackdrop - How the picture behind a server's sign-in screen is found, likewise.
 * @param build - What this build is, in the one line a bug report wants.
 */
const ConnectToServer = ({
  onConnected,
  startWith = "",
  couldNotReach,
  reach = reachServer,
  found = [],
  nearby = [],
  recent = [],
  readBrand = readServerBrand,
  readBackdrop,
  build = null,
}: ConnectToServerProps) => {
  useUnderTheWindowBar();

  const [typed, setTyped] = useState(startWith);
  const [problem, setProblem] = useState<string | null>(
    couldNotReach === undefined
      ? null
      : t("screens.connectToServer.valenceAtCouldNotReachCouldNotBe", { couldNotReach }),
  );
  const [asking, setAsking] = useState(false);
  const prefersReducedMotion = useReducedMotionConfig();

  const arrives = revealTransition(prefersReducedMotion);

  const tryAddress = async (address: string) => {
    setProblem(null);
    setAsking(true);

    const answered = await reach(address);

    setAsking(false);

    if (!answered) {
      setProblem(t("common.nothingAnsweredAtAddressCheckThe", { address }));

      return;
    }

    onConnected(address);
  };

  const connect = async () => {
    const read = readServerAddress(typed);

    if ("problem" in read) {
      setProblem(read.problem);

      return;
    }

    await tryAddress(read.address);
  };

  const offered = new Set([...found, ...nearby.map((one) => one.address)]);
  const usedBefore = recent.filter((address) => !offered.has(address));
  const isFoundOffered = offered.size > 0;
  const { names, brands } = useServerBrands([...offered, ...usedBefore], readBrand);
  const backdrops = useServerBackdrops([...offered, ...usedBefore], readBackdrop);

  /**
   * A server as it is offered: called by its brand, or by its address until it answers.
   *
   * @param address - Where it is.
   * @param name - What it is called, where that is known already.
   * @returns The choice.
   */
  const choiceOf = (address: string, name?: string | null): ServerChoice => {
    const brand = brands.get(address);
    const called = name === undefined ? brand?.name : name;
    const isKnown = name !== undefined || brand !== undefined;

    return isKnown
      ? {
          address,
          label: called ?? t("common.valence"),
          detail: withoutScheme(address),
          logo: brand?.logo ?? null,
          backdrop: backdrops.get(address) ?? null,
        }
      : {
          address,
          label: withoutScheme(address),
          logo: null,
          backdrop: backdrops.get(address) ?? null,
        };
  };

  return (
    <main className="relative isolate flex min-h-svh flex-col items-center justify-center gap-8 overflow-y-auto px-6 pt-16 pb-28 font-sans [--font-body:var(--font-sans)] [--font-display:var(--font-sans)] [--font-sans:Outfit,ui-sans-serif,system-ui,sans-serif] [--sans:var(--font-sans)]">
      <WayInBackground look="spotlight" />

      <motion.div
        variants={staggerVariants}
        initial="hidden"
        animate="shown"
        className="flex w-full max-w-md flex-col items-center gap-7"
      >
        <motion.span variants={revealVariants(prefersReducedMotion)} transition={arrives}>
          <WayInMark name={t("common.valence")} isSmall />
        </motion.span>

        <motion.h1
          variants={revealVariants(prefersReducedMotion)}
          transition={revealTransition(prefersReducedMotion, "heavy")}
          className="text-center text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-text sm:text-4xl"
        >
          {t("common.whichValenceIsYours")}
        </motion.h1>

        {isFoundOffered ? (
          <ServerChoices
            title={t("common.foundOnYourNetwork")}
            choices={[
              ...found.map((address) => choiceOf(address)),
              ...nearby.map((one) =>
                choiceOf(one.address, nameWithoutItsPort(one.name, one.address)),
              ),
            ]}
            onChoose={onConnected}
            isDisabled={asking}
          />
        ) : null}

        {usedBefore.length > 0 ? (
          <ServerChoices
            title={t("common.recentlyUsed")}
            choices={usedBefore.map((address) =>
              choiceOf(address, names.has(address) ? (names.get(address) ?? null) : undefined),
            )}
            onChoose={(address) => {
              setTyped(address);
              void tryAddress(address);
            }}
            isDisabled={asking}
          />
        ) : null}

        <motion.form
          variants={revealVariants(prefersReducedMotion)}
          transition={arrives}
          noValidate
          className="w-full"
          onSubmit={(event) => {
            event.preventDefault();
            void connect();
          }}
        >
          <Field
            label={t("common.serverAddress")}
            description={t("common.theAddressYouWouldOpenIn")}
            {...(problem === null ? {} : { error: problem })}
          >
            <Input
              value={typed}
              onValueChange={setTyped}
              placeholder="valence.example.com"
              size="lg"
              autoComplete="url"
              inputMode="url"
              {...(isFoundOffered || usedBefore.length > 0 ? {} : { autoFocus: true })}
              end={
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={ArrowRight}
                  label={asking ? t("screens.connectToServer.lookingForIt") : t("common.connect")}
                  tooltip={false}
                  morph={false}
                  loading={asking}
                />
              }
            />
          </Field>
        </motion.form>
      </motion.div>

      <p className="absolute inset-x-6 bottom-8 truncate text-center text-xs text-text/40">
        {build ?? "© Valence"}
      </p>
    </main>
  );
};

ConnectToServer.displayName = "ConnectToServer";

export { ConnectToServer };
