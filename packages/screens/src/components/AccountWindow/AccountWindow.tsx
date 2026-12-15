import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { stepSlide } from '@ValenceUI/animations/stepSlide';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { Icon } from '@ValenceUI/Icon';
import { X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { Sidebar } from '@ValenceUI/Sidebar';
import { useMatchesMedia } from '@ValenceUI/useMatchesMedia';
import { cn } from '@ValenceUI/cn';
import { AccountGlow } from '@ValenceScreens/components/AccountWindow/components/AccountGlow/AccountGlow';
import { AccountPageHead } from '@ValenceScreens/components/AccountWindow/components/AccountPageHead/AccountPageHead';
import { say } from '@ValenceI18n/say';
import type { AccountWindowAction, AccountWindowProps } from './AccountWindow.types';

const ROOM_FOR_TWO = '(min-width: 48rem)';

const ACTIONS = 'actions';

const NO_ACTIONS: readonly AccountWindowAction[] = [];

/**
 * An account laid out as a settings window, raised over whatever was being looked at: whose account
 * it is and every page of it down the left, lit in the account's colour, and the page chosen beside
 * them. Where the window is too narrow for both, the list comes first and a page slides in over it,
 * with a way back. The list rises into place as the window opens, and not again on coming back to
 * it. Pages move up or down to the one chosen, the way the list runs.
 *
 * @param label - What the window is called to a screen reader.
 * @param isOpen - Whether it is showing.
 * @param onClose - Told it was dismissed.
 * @param colour - The account's colour, which lights the top of the list.
 * @param lead - Whose account it is, at the top of the list.
 * @param groups - The pages, in the groups they are listed in.
 * @param actions - Things to do rather than pages to read, listed last, such as signing out.
 * @param showing - Which page is showing.
 * @param startsOnTheList - Whether a narrow window opens on the list rather than the page.
 * @param onShow - Told which page to move to.
 * @param footer - What sits under the list.
 * @param title - The page's name.
 * @param fills - Whether the page takes the window's whole height and scrolls within itself, rather
 *   than the window scrolling it.
 * @param detail - What the page holds, or nothing where the name says enough.
 * @param children - The page.
 */
const AccountWindow = ({
  label,
  isOpen,
  onClose,
  colour,
  lead,
  groups,
  actions = NO_ACTIONS,
  showing,
  startsOnTheList,
  onShow,
  footer,
  title,
  fills = false,
  detail,
  children,
}: AccountWindowProps) => {
  const hasRoomForTwo = useMatchesMedia(ROOM_FOR_TWO);
  const prefersReducedMotion = useReducedMotionConfig();
  const [wasOpen, setWasOpen] = useState(false);
  const [isListShown, setIsListShown] = useState(true);
  const [hasLeftTheList, setHasLeftTheList] = useState(false);
  const [seen, setSeen] = useState(showing);
  const [direction, setDirection] = useState(1);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);

    if (isOpen) {
      setIsListShown(startsOnTheList);
      setHasLeftTheList(false);
    }
  }

  if (isOpen && !hasRoomForTwo && !isListShown && !hasLeftTheList) {
    setHasLeftTheList(true);
  }

  const pages = groups.flatMap((group) => group.items);

  if (showing !== seen) {
    setDirection(
      pages.findIndex((page) => page.id === showing) >= pages.findIndex((page) => page.id === seen)
        ? 1
        : -1,
    );
    setSeen(showing);
  }

  const isShowingTheList = !hasRoomForTwo && isListShown;
  const isShowingThePage = hasRoomForTwo || !isListShown;

  return (
    <Dialog label={label} isOpen={isOpen} onClose={onClose} size="stage">
      <div className="@container relative flex min-h-0 flex-1">
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          label={say('common.close')}
          onClick={onClose}
          className="absolute end-4 top-4 z-10"
        >
          <Icon of={XIcon} size={16} />
        </Button>

        {hasRoomForTwo || isShowingTheList ? (
          <div
            className={cn(
              'relative isolate flex min-h-0 flex-col',
              hasRoomForTwo ? 'w-72 shrink-0 [--panel-width:18rem]' : 'flex-1 [--panel-width:100%]',
            )}
          >
            <div
              aria-hidden
              className={cn(
                'pointer-events-none absolute inset-0 -z-20 bg-[var(--frame-back)]',
                '[mask-image:linear-gradient(to_bottom,transparent,black_20rem)]',
                hasRoomForTwo ? 'border-e border-[var(--surface-line)]' : '',
              )}
            />

            <AccountGlow colour={colour} />

            <Sidebar
              label={say('common.whatToChange')}
              lead={lead}
              groups={
                actions.length === 0
                  ? groups
                  : [
                      ...groups,
                      {
                        id: ACTIONS,
                        items: actions.map((action) => ({
                          id: action.id,
                          label: action.label,
                          icon: action.icon,
                          ...(action.isDestructive === undefined
                            ? {}
                            : { isDestructive: action.isDestructive }),
                        })),
                      },
                    ]
              }
              areGroupsFoldable={false}
              risesIn={!hasLeftTheList}
              value={hasRoomForTwo ? showing : ''}
              onSelect={(next) => {
                const action = actions.find((candidate) => candidate.id === next);

                if (action !== undefined) {
                  action.onChoose();

                  return;
                }

                setIsListShown(false);
                onShow(next);
              }}
              {...(footer === undefined ? {} : { footer })}
            />
          </div>
        ) : null}

        {isShowingThePage ? (
          <div className="relative isolate flex min-w-0 flex-1 flex-col overflow-hidden">
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={showing}
                custom={direction}
                variants={stepSlide(prefersReducedMotion, 'y')}
                initial="enter"
                animate="center"
                exit="exit"
                transition={revealTransition(prefersReducedMotion)}
                className="flex min-h-0 flex-1 flex-col"
              >
                <AccountPageHead
                  title={title}
                  detail={detail}
                  {...(hasRoomForTwo
                    ? {}
                    : {
                        onBack: () => {
                          setIsListShown(true);
                        },
                      })}
                />

                {fills ? (
                  <div className="flex min-h-0 flex-1 flex-col px-6 pt-1 pb-6">{children}</div>
                ) : (
                  <DialogContent className="pt-1">{children}</DialogContent>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
};

AccountWindow.displayName = 'AccountWindow';

export { AccountWindow };
