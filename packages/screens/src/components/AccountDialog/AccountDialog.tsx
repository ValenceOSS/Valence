import { accountHandleOf } from '@ValenceClient/accounts/accountHandleOf';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@ValenceUI/Icon';
import { LogOut as LogOutIcon, X as XIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { TabRow } from '@ValenceUI/TabRow';
import { Tabs } from '@ValenceUI/Tabs';
import { notify } from '@ValenceUI/notify';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { AccountArea } from '@ValenceScreens/components/AccountArea/AccountArea';
import { BuildInfoFooter } from '@ValenceScreens/components/AccountDialog/components/BuildInfoFooter/BuildInfoFooter';
import { ACCOUNT_PANELS } from '@ValenceScreens/components/AccountArea/accountPanels';
import { canShowOnDiscord } from '@ValenceClient/discord/canShowOnDiscord';
import { pluginAccountPages } from '@ValenceScreens/components/AccountArea/pluginAccountPages';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { usePluginWithdrawn } from '@ValenceClient/plugins/usePluginWithdrawn';
import { saidWhenWithdrawn } from '@ValenceClient/plugins/saidWhenWithdrawn';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { draftOfProfile } from '@ValenceScreens/profiles/draftOfProfile';
import { saveProfileDraft } from '@ValenceScreens/profiles/saveProfileDraft';
import { areDeviceChoicesChanged } from '@ValenceScreens/profiles/areDeviceChoicesChanged';
import { useSignOut } from '@ValenceScreens/session/useSignOut';
import { useShell } from '@ValenceClient/shell/useShell';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import type { ProfileDraft } from '@ValenceScreens/components/ProfileSettings/ProfileSettings.types';
import type { AccountDialogProps } from './AccountDialog.types';
import { say } from '@ValenceI18n/say';
import { tvBrowserOf } from '@ValenceCore/functions/tvBrowserOf';
import { chooseTheLayout } from '@ValenceClient/platform/chooseTheLayout';

const FOR_THE_OWNER: ReadonlySet<string> = new Set(['profiles', 'security', 'devices']);

/**
 * Somebody's own account, raised over whatever they were looking at rather than taking them
 * somewhere else. An account is something you adjust and return from, which is a dialog rather than
 * a destination: closing it puts back the page underneath instead of leaving somebody to find their
 * way back to it.
 *
 * Who the account belongs to is said once, in the head, rather than again at the top of the first
 * panel. The head is the one part of a dialog that does not scroll away, which makes it the right
 * place for whose account this is and for moving between the panels. It is kept to one line, the
 * same as the server's: a banner-height head is room taken from every panel beneath it.
 *
 * Which panel is open is in the address, so a particular one can be linked to and the back button
 * moves between them.
 *
 * Only the profile is a draft waiting to be saved. Devices, links, history and what somebody has
 * hidden all act the moment they are pressed, so a Save button beside them says there is something
 * outstanding when there is not — and greying it out does not help, since a control nobody can ever
 * press is still a control to wonder about.
 *
 * @param panel - Which panel the address names, or nothing where the dialog is shut.
 * @param onPanel - Told which panel to move to.
 * @param onClose - Told it was dismissed.
 */
const AccountDialog = ({ panel, onPanel, onClose }: AccountDialogProps) => {
  const { user, refresh } = useShell();
  const { mayAdminister, isDemo } = useWhatIMayDo();
  const cache = useQueryClient();
  const leave = useSignOut();

  const asked = useQuery({ ...profileQueries.watching(), enabled: panel !== null });
  const profile = asked.data ?? null;

  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraft(profile === null ? null : draftOfProfile(profile));
  }, [profile]);

  const isChanged =
    profile !== null &&
    draft !== null &&
    (draft.photo !== null ||
      draft.name.trim() !== profile.name ||
      draft.colour !== profile.colour ||
      draft.askStillWatchingAfter !== profile.askStillWatchingAfter ||
      draft.showsWhatIamWatching !== profile.showsWhatIamWatching ||
      draft.prefersBestCopy !== profile.prefersBestCopy ||
      draft.showsSeasonalRows !== profile.showsSeasonalRows ||
      draft.skipsIntros !== profile.skipsIntros ||
      draft.language !== profile.language ||
      areDeviceChoicesChanged(draft) ||
      JSON.stringify(draft.discordPresence) !== JSON.stringify(profile.discordPresence) ||
      JSON.stringify(draft.avatar) !== JSON.stringify(profile.avatar));

  const save = async () => {
    if (profile === null || draft === null) {
      return;
    }

    setIsSaving(true);

    const refused = await saveProfileDraft(profile, draft);

    setIsSaving(false);

    if (refused !== null) {
      notify.failed(refused);

      return;
    }

    await cache.invalidateQueries({ queryKey: profileQueries.key });
    await cache.invalidateQueries({ queryKey: sessionQueries.key });
    await cache.invalidateQueries({ queryKey: libraryQueries.seasonalFilmsKey });
    await refresh();
  };

  const contributions = useQuery({ ...pluginQueries.contributions(), enabled: panel !== null });
  const pluginPages = pluginAccountPages(contributions.data);
  const isTheOwner = profile?.isOwner ?? false;
  const hasHome = useServerHas('home.leavesOut') === true;
  const ownPanels = ACCOUNT_PANELS.filter(
    (one) =>
      (one.id !== 'discord' || canShowOnDiscord()) &&
      (one.id !== 'devices' || !isDemo) &&
      (isTheOwner || !FOR_THE_OWNER.has(one.id)) &&
      (one.id !== 'profiles' || !isDemo) &&
      (one.id !== 'home' || hasHome),
  );
  const panels: readonly { id: string; label: string }[] = [...ownPanels, ...pluginPages];

  const isWaitingForTheOwner = profile === null && panel !== null && FOR_THE_OWNER.has(panel);
  const showing = isWaitingForTheOwner
    ? panel
    : (panels.find((one) => one.id === panel)?.id ?? 'profile');
  const showingPlugin = pluginPages.find((page) => page.id === panel) ?? null;

  usePluginWithdrawn(showingPlugin?.pluginId ?? null, (change) => {
    onPanel('profile');
    notify.say(
      saidWhenWithdrawn(showingPlugin?.pluginName ?? say('common.thatPlugin'), change.change),
    );
  });

  return (
    <Dialog
      label={say('screens.accountDialog.yourAccount')}
      isOpen={panel !== null}
      onClose={onClose}
      size="stage"
    >
      <Tabs
        value={showing}
        onValueChange={(next) => {
          const found = panels.find((one) => one.id === next);

          if (found !== undefined) {
            onPanel(found.id);
          }
        }}
      >
        <DialogTitle
          size="compact"
          className="border-b-0 pb-0"
          title={profile?.name ?? user.name}
          detail={accountHandleOf(user)}
          icon={
            profile === null ? (
              <span className="size-6 shrink-0 rounded-full bg-subtle" />
            ) : (
              <ProfileFace profile={profile} className="size-6 shrink-0 text-[0.625rem]" />
            )
          }
          below={
            <TabRow
              tone="underlined"
              size="sm"
              groups={[
                { items: ownPanels },
                ...(pluginPages.length === 0
                  ? []
                  : [{ label: say('common.plugins'), items: pluginPages }]),
              ]}
              value={showing}
              label={say('common.whatToChange')}
              className="-mx-5 px-5"
            />
          }
        >
          {mayAdminister ? <Badge size="sm">{say('screens.accountDialog.admin')}</Badge> : null}

          {isDemo ? <Badge size="sm">{say('common.sharedDemo')}</Badge> : null}

          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            label={say('common.close')}
            onClick={onClose}
          >
            <Icon of={XIcon} size={16} />
          </Button>
        </DialogTitle>

        <DialogContent>
          {isDemo ? (
            <p className="mb-4 text-sm text-text-muted">{say('common.thisIsASharedDemoAccount')}</p>
          ) : null}

          {isWaitingForTheOwner ? null : (
            <AccountArea
              user={user}
              panel={showing}
              profile={profile}
              draft={draft}
              onDraft={(change) => {
                setDraft((was) => (was === null ? was : { ...was, ...change }));
              }}
              onChanged={() => {
                void refresh();
              }}
              pluginPages={pluginPages}
              appPlugins={contributions.data?.apps ?? []}
            />
          )}
        </DialogContent>

        <DialogFooter>
          <div className="flex w-full items-center gap-3">
            <BuildInfoFooter />

            <div className="ms-auto flex gap-3">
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

              <Button
                variant="danger"
                onClick={() => {
                  void leave();
                }}
              >
                <Icon of={LogOutIcon} size={16} />
                {say('common.signOut')}
              </Button>

              {showing !== 'profile' && showing !== 'discord' ? null : (
                <Button
                  variant="confirm"
                  isLoading={isSaving}
                  disabled={!isChanged}
                  onClick={() => {
                    void save();
                  }}
                >
                  {say('common.save')}
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </Tabs>
    </Dialog>
  );
};

AccountDialog.displayName = 'AccountDialog';

export { AccountDialog };
