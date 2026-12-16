import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Plus as PlusIcon } from '@keyline-icons/react';
import { PinField } from '@ValenceUI/PinField';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { useGivingMoreTime } from '@ValenceClient/screenTime/useGivingMoreTime';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { FaceRing } from '@ValenceScreens/components/FaceRing/FaceRing';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { PanelCard } from '@ValenceUI/PanelCard';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import { lightsOfAColour } from '@ValenceScreens/library/lightsOfAColour';
import { DurationMenus } from './components/DurationMenus/DurationMenus';
import type { ScreenTimeIsUpProps } from './ScreenTimeIsUp.types';
import { say } from '@ValenceI18n/say';

const EASES_OUT = [0.22, 1, 0.36, 1] as const;

const CUSTOM = 'custom';

const MOST_HOURS = 12;

/**
 * What covers the whole app once the profile watching has used its screen time for the day, or it
 * is bedtime, standing on the same lit ground as choosing who is watching, in the profile's colour,
 * and kept calm and bare: its face, what has happened and when it ends, the way to switch to
 * somebody else, and — where the account's owner has a PIN — a way for them to give more time
 * there and then, with how much and their PIN. Giving up on that puts the focus back on the button
 * that asked for it.
 *
 * @param standing - Where the profile stands with its screen time.
 * @param watcher - Who is watching, for their face.
 * @param onSwitchProfile - Told to let go of the profile, so the app asks who is watching.
 */
const ScreenTimeIsUp = ({ standing, watcher, onSwitchProfile }: ScreenTimeIsUpProps) => {
  const [isAsking, setIsAsking] = useState(false);
  const [isCustom, setIsCustom] = useState(false);
  const giving = useGivingMoreTime();
  const isBedtime = standing.state === 'bedtime';
  const isStill = useReducedMotionConfig() === true;
  const swaps = {
    initial: isStill ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.3, delay: isStill ? 0 : 0.08, ease: EASES_OUT },
    },
    exit: {
      opacity: 0,
      ...(isStill ? {} : { scale: 0.97 }),
      transition: { duration: 0.14, ease: EASES_OUT },
    },
  } as const;
  const inside = useRef<HTMLDivElement>(null);
  const isComingBack = useRef(false);
  const [tall, setTall] = useState<number | null>(null);

  useLayoutEffect(() => {
    const held = inside.current;

    if (held === null) {
      return undefined;
    }

    const watching = new ResizeObserver(() => {
      setTall(held.offsetHeight);
    });

    watching.observe(held);

    return () => {
      watching.disconnect();
    };
  }, []);

  return (
    <main className="relative isolate flex min-h-svh flex-col items-center justify-center gap-8 overflow-y-auto px-6 py-16 text-center">
      <WayInBackground lights={watcher === null ? [] : lightsOfAColour(watcher.colour)} />

      {watcher === null ? null : (
        <FaceRing className="size-28">
          <ProfileFace profile={watcher} className="size-full text-3xl" />
        </FaceRing>
      )}

      <header className="-mt-2 flex max-w-md flex-col gap-2">
        <h1 className="text-4xl font-semibold tracking-tight text-text">
          {isBedtime
            ? say('screens.screenTime.itIsBedtime')
            : say('screens.screenTime.thatIsItForToday')}
        </h1>

        <p className="text-base text-text/75">
          {isBedtime && standing.bedtime !== null
            ? say('screens.screenTime.bedtimeEndsAtTime', {
                time: clockTimeOf(standing.bedtime.until),
              })
            : say('screens.screenTime.screenTimeStartsAgainTomorrow')}
        </p>
      </header>

      <motion.div
        animate={tall === null ? {} : { height: tall }}
        transition={{ duration: isStill ? 0 : 0.36, ease: EASES_OUT }}
        className="w-full"
      >
        <div ref={inside} className="flex w-full flex-col items-center">
          <AnimatePresence mode="wait" initial={false}>
            {isAsking ? (
              <motion.div key="asking" {...swaps} className="w-full max-w-sm">
                <PanelCard title={say('screens.screenTime.moreTime')} className="w-full text-start">
                  <form
                    noValidate
                    className="flex w-full flex-col gap-4"
                    onSubmit={(event) => {
                      event.preventDefault();

                      void giving.give();
                    }}
                  >
                    <p className="text-sm text-text-muted">
                      {say('screens.screenTime.theOwnerCanGiveMoreTime')}
                    </p>

                    <SegmentedRow
                      label={say('screens.screenTime.moreTime')}
                      tone="card"
                      fills
                      items={[
                        ...giving.choices.map((each) => ({
                          id: String(each),
                          label: hoursInWords(each / 60),
                        })),
                        { id: CUSTOM, label: say('screens.adminArea.addLibraryDialog.custom') },
                      ]}
                      value={isCustom ? CUSTOM : String(giving.minutes)}
                      onSelect={(id) => {
                        setIsCustom(id === CUSTOM);

                        if (id !== CUSTOM) {
                          giving.choose(
                            giving.choices.find((each) => String(each) === id) ?? giving.minutes,
                          );
                        }
                      }}
                    />

                    <AnimatePresence initial={false}>
                      {isCustom ? (
                        <motion.div
                          key="custom"
                          initial={
                            isStill ? { opacity: 0 } : { opacity: 0, height: 0, marginTop: -16 }
                          }
                          animate={{
                            opacity: 1,
                            height: 'auto',
                            marginTop: 0,
                            transition: { duration: isStill ? 0 : 0.28, ease: EASES_OUT },
                          }}
                          exit={{
                            opacity: 0,
                            ...(isStill ? {} : { height: 0, marginTop: -16 }),
                            transition: { duration: isStill ? 0 : 0.2, ease: EASES_OUT },
                          }}
                          className="overflow-hidden"
                        >
                          <DurationMenus
                            minutes={giving.minutes}
                            mostHours={MOST_HOURS}
                            onChange={giving.choose}
                          />
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    <PinField
                      label={say('screens.screenTime.ownersPin')}
                      value={giving.pin}
                      onValueChange={giving.typePin}
                      className="items-center text-center"
                      hasFocusOnMount
                      {...(giving.problem === null ? {} : { error: giving.problem })}
                    />

                    <Button
                      type="submit"
                      variant="confirm"
                      size="lg"
                      isLoading={giving.isSending}
                      disabled={!giving.mayGive}
                    >
                      {say('screens.screenTime.giveTheTime')}
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        isComingBack.current = true;
                        setIsAsking(false);
                        setIsCustom(false);
                        giving.startAgain();
                      }}
                    >
                      {say('common.cancel')}
                    </Button>
                  </form>
                </PanelCard>
              </motion.div>
            ) : (
              <motion.div key="choices" {...swaps} className="flex w-full max-w-xs flex-col gap-3">
                <Button variant="confirm" size="lg" onClick={onSwitchProfile}>
                  {say('screens.appShell.switchProfile')}
                </Button>

                {standing.mayAskForMore ? (
                  <Button
                    ref={(button) => {
                      if (button !== null && isComingBack.current) {
                        isComingBack.current = false;
                        button.focus();
                      }
                    }}
                    variant="secondary"
                    size="lg"
                    onClick={() => {
                      setIsAsking(true);
                    }}
                  >
                    {say('phone.theScreenTime.addTime')}
                    <Icon of={PlusIcon} size={16} />
                  </Button>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </main>
  );
};

ScreenTimeIsUp.displayName = 'ScreenTimeIsUp';

export { ScreenTimeIsUp };
