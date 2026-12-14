import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { stepSlide } from '@ValenceUI/animations/stepSlide';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { Icon } from '@ValenceUI/Icon';
import { LogOut as LogOutIcon, X as XIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { Sidebar } from '@ValenceUI/Sidebar';
import { notify } from '@ValenceUI/notify';
import { useMatchesMedia } from '@ValenceUI/useMatchesMedia';
import { cn } from '@ValenceUI/cn';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { AccountArea } from '@ValenceScreens/components/AccountArea/AccountArea';
import { AccountGlow } from '@ValenceScreens/components/AccountDialog/components/AccountGlow/AccountGlow';
import { AccountPageHead } from '@ValenceScreens/components/AccountDialog/components/AccountPageHead/AccountPageHead';
import { accountPageDetail } from '@ValenceClient/accounts/accountPageDetail';
import { AccountHead } from '@ValenceScreens/components/AccountDialog/components/AccountHead/AccountHead';
import { BuildInfoFooter } from '@ValenceScreens/components/AccountDialog/components/BuildInfoFooter/BuildInfoFooter';
import { accountGroups } from '@ValenceScreens/components/AccountArea/accountGroups';
import { canShowOnDiscord } from '@ValenceClient/discord/canShowOnDiscord';
import { pluginAccountPages } from '@ValenceScreens/components/AccountArea/pluginAccountPages';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { usePluginWithdrawn } from '@ValenceClient/plugins/usePluginWithdrawn';
import { saidWhenWithdrawn } from '@ValenceClient/plugins/saidWhenWithdrawn';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { ACCOUNT_OPENS_ON } from '@ValenceClient/navigation/readLocation';
import { useSignOut } from '@ValenceScreens/session/useSignOut';
import { useShell } from '@ValenceClient/shell/useShell';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { useMayRequest } from '@ValenceClient/requests/useMayRequest';
import { useHeldFiles } from '@ValenceClient/downloads/useHeldFiles';
import { notificationQueries } from '@ValenceClient/query/notificationQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { requestsOfMine } from '@ValenceClient/requests/requestsOfMine';
import { useMe } from '@ValenceClient/requests/useMe';
import type { AccountDialogProps } from './AccountDialog.types';
import { say } from '@ValenceI18n/say';
import { tvBrowserOf } from '@ValenceCore/functions/tvBrowserOf';
import { chooseTheLayout } from '@ValenceClient/platform/chooseTheLayout';

const FOR_THE_OWNER: ReadonlySet<string> = new Set(['profiles', 'security', 'devices']);

const ROOM_FOR_TWO = '(min-width: 48rem)';

const SIGN_OUT = 'sign-out';

/**
 * Somebody's own account, raised over whatever they were looking at rather than taking them
 * somewhere else, since an account is something you adjust and return from.
 *
 * It is laid out as a settings window: whose account it is and every page of it down the left, and
 * the page chosen beside them. Where the window is too narrow for both, the list comes first and a
 * page slides in over it, with a way back. The list rises into place as the dialog opens, and not
 * again on coming back to it. Every setting is kept the moment it is changed, so there is no button
 * to save and nothing outstanding when the dialog is shut.
 *
 * Downloads are listed among the pages, as on the phone, on the desktop where files are kept; a
 * browser lists them only while the navigation bar's button has them open, to show what other
 * devices have asked for.
 *
 * Which page is open is in the address, so a particular one can be linked to and the back button
 * moves between them.
 *
 * @param panel - Which page the address names, or nothing where the dialog is shut.
 * @param onPanel - Told which page to move to.
 * @param onClose - Told it was dismissed.
 */
const AccountDialog = ({ panel, onPanel, onClose }: AccountDialogProps) => {
  const { user, refresh } = useShell();
  const { mayAdminister, isDemo } = useWhatIMayDo();
  const leave = useSignOut();
  const hasRoomForTwo = useMatchesMedia(ROOM_FOR_TWO);
  const isOpen = panel !== null;
  const [wasOpen, setWasOpen] = useState(false);
  const [isListShown, setIsListShown] = useState(true);
  const [hasLeftTheList, setHasLeftTheList] = useState(false);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);

    if (isOpen) {
      setIsListShown(panel === ACCOUNT_OPENS_ON);
      setHasLeftTheList(false);
    }
  }

  if (isOpen && !hasRoomForTwo && !isListShown && !hasLeftTheList) {
    setHasLeftTheList(true);
  }

  const asked = useQuery({ ...profileQueries.watching(), enabled: isOpen });
  const profile = asked.data ?? null;
  const contributions = useQuery({ ...pluginQueries.contributions(), enabled: isOpen });
  const pluginPages = pluginAccountPages(contributions.data);
  const mayRequest = useMayRequest();
  const inbox = useQuery({ ...notificationQueries.inbox(), enabled: isOpen });
  const requests = useQuery({ ...requestsQueries.mediaRequests(), enabled: isOpen && mayRequest });
  const held = useHeldFiles();
  const isOnTheDesktop = platformInUse().thisClientKind() === 'desktop';
  const me = useMe();
  const where = {
    isDemo,
    showsDiscord: canShowOnDiscord(),
    isOnTheDesktop,
    listsDownloads: isOnTheDesktop || panel === 'downloads',
    mayRequest,
    pluginPages,
    counts: {
      downloads: held.length,
      requests: requestsOfMine(requests.data ?? [], me).coming.length,
      unread: inbox.data?.unread ?? 0,
    },
  };
  const groups = accountGroups({ ...where, isOwner: profile?.isOwner ?? false });
  const pages = groups.flatMap((group) => group.items);
  const isWaitingForTheOwner = profile === null && panel !== null && FOR_THE_OWNER.has(panel);
  const chosen = isWaitingForTheOwner
    ? accountGroups({ ...where, isOwner: true })
        .flatMap((group) => group.items)
        .find((page) => page.id === panel)
    : (pages.find((page) => page.id === panel) ?? pages.at(0));
  const showing = isWaitingForTheOwner ? panel : (chosen?.id ?? ACCOUNT_OPENS_ON);
  const showingPlugin = pluginPages.find((page) => page.id === panel) ?? null;
  const isShowingTheList = !hasRoomForTwo && isListShown;
  const prefersReducedMotion = useReducedMotionConfig();
  const [seen, setSeen] = useState(showing);
  const [direction, setDirection] = useState(1);

  if (showing !== seen) {
    setDirection(
      pages.findIndex((page) => page.id === showing) >= pages.findIndex((page) => page.id === seen)
        ? 1
        : -1,
    );
    setSeen(showing);
  }

  const isShowingThePage = hasRoomForTwo || !isListShown;

  usePluginWithdrawn(showingPlugin?.pluginId ?? null, (change) => {
    onPanel(ACCOUNT_OPENS_ON);
    notify.say(
      saidWhenWithdrawn(showingPlugin?.pluginName ?? say('common.thatPlugin'), change.change),
    );
  });

  const readAgain = () => {
    void refresh();
  };

  return (
    <Dialog
      label={say('screens.accountDialog.yourAccount')}
      isOpen={isOpen}
      onClose={onClose}
      size="stage"
    >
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

            <AccountGlow />

            <Sidebar
              label={say('common.whatToChange')}
              lead={
                <AccountHead
                  marks={
                    <>
                      {mayAdminister ? (
                        <Badge size="sm" tone="solid">
                          {say('screens.accountDialog.admin')}
                        </Badge>
                      ) : null}
                      {isDemo ? (
                        <Badge size="sm" tone="solid">
                          {say('common.sharedDemo')}
                        </Badge>
                      ) : null}
                    </>
                  }
                  onKept={readAgain}
                />
              }
              groups={[
                ...groups,
                {
                  id: SIGN_OUT,
                  items: [
                    {
                      id: SIGN_OUT,
                      label: say('common.signOut'),
                      icon: LogOutIcon,
                      isDestructive: true,
                    },
                  ],
                },
              ]}
              areGroupsFoldable={false}
              risesIn={!hasLeftTheList}
              value={hasRoomForTwo ? showing : ''}
              onSelect={(next) => {
                if (next === SIGN_OUT) {
                  void leave();

                  return;
                }

                setIsListShown(false);
                onPanel(next);
              }}
              footer={
                <>
                  {tvBrowserOf(window.navigator.userAgent) === null ? null : (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        chooseTheLayout('tv', document);
                      }}
                    >
                      {say('screens.accountDialog.useTheTvLayout')}
                    </Button>
                  )}

                  <div className="px-3 pb-1">
                    <BuildInfoFooter />
                  </div>
                </>
              }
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
                  title={chosen?.label ?? say('common.profile')}
                  detail={
                    showingPlugin === null
                      ? accountPageDetail(showing)
                      : say('common.fromPluginName', { pluginName: showingPlugin.pluginName })
                  }
                  {...(hasRoomForTwo
                    ? {}
                    : {
                        onBack: () => {
                          setIsListShown(true);
                        },
                      })}
                />

                <DialogContent className="pt-1">
                  {isDemo ? (
                    <p className="mb-4 text-sm text-text-muted">
                      {say('common.thisIsASharedDemoAccount')}
                    </p>
                  ) : null}

                  {isWaitingForTheOwner ? null : (
                    <AccountArea
                      user={user}
                      panel={showing}
                      onChanged={readAgain}
                      pluginPages={pluginPages}
                      appPlugins={contributions.data?.apps ?? []}
                    />
                  )}
                </DialogContent>
              </motion.div>
            </AnimatePresence>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
};

AccountDialog.displayName = 'AccountDialog';

export { AccountDialog };
