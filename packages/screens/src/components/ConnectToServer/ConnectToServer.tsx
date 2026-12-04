import { useState } from 'react';
import { useUnderTheWindowBar } from '@ValenceScreens/desktop/useUnderTheWindowBar';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Button } from '@ValenceUI/Button';
import { AnimatedHeight } from '@ValenceUI/AnimatedHeight';
import { Icon } from '@ValenceUI/Icon';
import { Plus } from '@keyline-icons/react';
import { TextField } from '@ValenceUI/TextField';
import { Logo } from '@ValenceUI/Logo';
import { MoodBackground } from '@ValenceUI/MoodBackground';
import {
  easeOut,
  revealVariants,
  revealTransition,
  spring,
  staggerVariants,
} from '@ValenceUI/animations/reveal';
import { readServerAddress } from '@ValenceClient/session/readServerAddress';
import { reachServer } from './reachServer';
import { ServerChoices } from './components/ServerChoices/ServerChoices';
import type { ConnectToServerProps } from './ConnectToServer.types';
import { say } from '@ValenceI18n/say';
import { nameWithoutItsPort } from '@ValenceClient/session/nameWithoutItsPort';
import { readServerBrand } from '@ValenceClient/session/readServerBrand';
import { useServerBrands } from '@ValenceClient/session/useServerBrands';
import { useServerBackdrops } from '@ValenceClient/session/useServerBackdrops';
import type { ServerChoice } from './components/ServerChoices/ServerChoices.types';

const LEAVES_MS = 120;

/**
 * An address as somebody would say it, without the part a browser adds for them.
 *
 * @param address - The address.
 * @returns It, less its scheme.
 */

const withoutScheme = (address: string): string => address.replace(/^https?:\/\//u, '');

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
 * Found servers sit on one side and those used before on the other, split by a rule; where there
 * is only one of them, it is a single column with no rule.
 *
 * So, too, is one this client was pointed at before, since typing an address twice is typing it once
 * too many. Those have not necessarily answered lately, so pressing one tries it the way the box
 * would, and says so where it no longer answers. One already offered as found is not offered again.
 * Each server's choice carries the picture behind its sign-in screen, blurred, where it has one.
 *
 * Where there are servers to choose from, the box to type an address waits behind Another address,
 * since most people pick one; where there are none, or an address is already in the box or did not
 * answer, the box is shown as it is.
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
  startWith = '',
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
      : say('screens.connectToServer.valenceAtCouldNotReachCouldNotBe', { couldNotReach }),
  );
  const [asking, setAsking] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const prefersReducedMotion = useReducedMotionConfig();

  const arrives = revealTransition(prefersReducedMotion);
  const swaps = prefersReducedMotion === true ? { duration: 0 } : spring;
  const leaves = { duration: prefersReducedMotion === true ? 0 : LEAVES_MS / 1000, ease: easeOut };

  const tryAddress = async (address: string) => {
    setProblem(null);
    setAsking(true);

    const answered = await reach(address);

    setAsking(false);

    if (!answered) {
      setIsTyping(true);
      setProblem(say('common.nothingAnsweredAtAddressCheckThe', { address }));

      return;
    }

    onConnected(address);
  };

  const connect = async () => {
    const read = readServerAddress(typed);

    if ('problem' in read) {
      setProblem(read.problem);

      return;
    }

    await tryAddress(read.address);
  };

  const offered = new Set([...found, ...nearby.map((one) => one.address)]);
  const usedBefore = recent.filter((address) => !offered.has(address));
  const hasChoices = offered.size > 0 || usedBefore.length > 0;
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
          label: called ?? say('common.valence'),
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
    <main className="relative flex min-h-svh flex-col items-center justify-center gap-8 overflow-y-auto px-6 pb-28 pt-16">
      <MoodBackground isDrifting />

      <motion.div
        variants={staggerVariants}
        initial="hidden"
        animate="shown"
        className="flex w-full max-w-4xl flex-col items-center gap-8"
      >
        <motion.span variants={revealVariants(prefersReducedMotion)} transition={arrives}>
          <Logo size={44} hasEdge isAnimated label={say('common.valence')} />
        </motion.span>

        <motion.div
          variants={revealVariants(prefersReducedMotion)}
          transition={revealTransition(prefersReducedMotion, 'heavy')}
          className="flex flex-col items-center gap-2 text-center"
        >
          <h1 className="text-balance text-[clamp(1.75rem,5vw,3rem)] font-semibold leading-tight tracking-[-0.04em] text-text">
            {say('common.whichValenceIsYours')}
          </h1>
        </motion.div>

        <div className="flex w-full flex-col items-center gap-8 md:flex-row md:items-stretch md:justify-center md:gap-10">
          {isFoundOffered ? (
            <div className="flex w-full max-w-sm flex-col gap-6">
              <ServerChoices
                title={say('common.foundOnYourNetwork')}
                choices={[
                  ...found.map((address) => choiceOf(address)),
                  ...nearby.map((one) =>
                    choiceOf(one.address, nameWithoutItsPort(one.name, one.address)),
                  ),
                ]}
                onChoose={onConnected}
                isDisabled={asking}
              />
            </div>
          ) : null}

          {isFoundOffered && usedBefore.length > 0 ? (
            <div
              role="separator"
              aria-orientation="vertical"
              className="hidden w-px shrink-0 bg-[var(--surface-line)] md:block"
            />
          ) : null}

          {usedBefore.length > 0 ? (
            <div className="flex w-full max-w-sm flex-col gap-6">
              <ServerChoices
                title={say('common.recentlyUsed')}
                choices={usedBefore.map((address) =>
                  choiceOf(address, names.has(address) ? (names.get(address) ?? null) : undefined),
                )}
                onChoose={(address) => {
                  setTyped(address);
                  void tryAddress(address);
                }}
                isDisabled={asking}
              />
            </div>
          ) : null}
        </div>

        <motion.div
          variants={revealVariants(prefersReducedMotion)}
          transition={arrives}
          className="w-full max-w-sm"
        >
          <AnimatedHeight>
            <AnimatePresence mode="wait" initial={false}>
              {isTyping || !hasChoices || typed !== '' || problem !== null ? (
                <motion.form
                  key="box"
                  noValidate
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: leaves }}
                  transition={swaps}
                  className="flex w-full flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void connect();
                  }}
                >
                  <TextField
                    label={say('common.serverAddress')}
                    value={typed}
                    onValueChange={(value) => {
                      setTyped(value);
                      setIsTyping(true);
                    }}
                    placeholder="valence.example.com"
                    size="lg"
                    hasFocusOnMount
                    description={say('common.theAddressYouWouldOpenIn')}
                    descriptionPlacement="below"
                    {...(problem === null ? {} : { error: problem })}
                  />

                  <Button type="submit" variant="glossy" size="lg" isLoading={asking}>
                    {asking ? say('screens.connectToServer.lookingForIt') : say('common.connect')}
                  </Button>
                </motion.form>
              ) : (
                <motion.div
                  key="another"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.97, transition: leaves }}
                  transition={swaps}
                  className="w-full"
                >
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="w-full justify-center"
                    onClick={() => {
                      setIsTyping(true);
                    }}
                  >
                    {say('common.anotherAddress')}
                    <Icon of={Plus} />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </AnimatedHeight>
        </motion.div>
      </motion.div>

      <p className="absolute inset-x-6 bottom-8 truncate text-center text-xs text-text-muted/60">
        {build ?? '© Valence'}
      </p>
    </main>
  );
};

ConnectToServer.displayName = 'ConnectToServer';

export { ConnectToServer };
