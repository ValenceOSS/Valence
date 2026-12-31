import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PLAIN_LOOK } from "@ValenceContracts/schemas/ProfileLook";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { useProfileChange } from "@ValenceClient/profiles/useProfileChange";
import { ProfileStudio } from "@ValenceScreens/components/ProfileStudio/ProfileStudio";
import { useKeepFace } from "@ValenceScreens/profiles/useKeepFace";
import type { ProfileDraft } from "@ValenceScreens/components/ProfileStudio/ProfileStudio.types";
import { LogOut as LogOutIcon } from "@keyline-icons/react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { say as toast } from "@ValenceLabs/core/components/Toast/say";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { AccountArea } from "@ValenceScreens/components/AccountArea/AccountArea";
import { AccountWindow } from "@ValenceScreens/components/AccountWindow/AccountWindow";
import { accountPageDetail } from "@ValenceClient/accounts/accountPageDetail";
import { AccountHead } from "@ValenceScreens/components/AccountDialog/components/AccountHead/AccountHead";
import { BuildInfoFooter } from "@ValenceScreens/components/AccountDialog/components/BuildInfoFooter/BuildInfoFooter";
import { accountGroups } from "@ValenceScreens/components/AccountArea/accountGroups";
import { canShowOnDiscord } from "@ValenceClient/discord/canShowOnDiscord";
import { pluginAccountPages } from "@ValenceScreens/components/AccountArea/pluginAccountPages";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { usePluginWithdrawn } from "@ValenceClient/plugins/usePluginWithdrawn";
import { saidWhenWithdrawn } from "@ValenceClient/plugins/saidWhenWithdrawn";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { ACCOUNT_OPENS_ON } from "@ValenceClient/navigation/readLocation";
import { useSignOut } from "@ValenceScreens/session/useSignOut";
import { useShell } from "@ValenceClient/shell/useShell";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { useMayRequest } from "@ValenceClient/requests/useMayRequest";
import { useHeldFiles } from "@ValenceClient/downloads/useHeldFiles";
import { notificationQueries } from "@ValenceClient/query/notificationQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { requestsOfMine } from "@ValenceClient/requests/requestsOfMine";
import { useMe } from "@ValenceClient/requests/useMe";
import type { AccountDialogProps } from "@ValenceScreens/components/AccountDialog/AccountDialog.types";
import { t } from "@ValenceI18n/t";
import { tvBrowserOf } from "@ValenceCore/functions/tvBrowserOf";
import { chooseTheLayout } from "@ValenceClient/platform/chooseTheLayout";

const FOR_THE_OWNER: ReadonlySet<string> = new Set(["profiles", "security", "devices"]);

const SIGN_OUT = "sign-out";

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
 * devices have asked for. A child's profile is never offered them.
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
  const isOpen = panel !== null;
  const asked = useQuery({ ...profileQueries.watching(), enabled: isOpen });
  const profile = asked.data ?? null;
  const contributions = useQuery({ ...pluginQueries.contributions(), enabled: isOpen });
  const pluginPages = pluginAccountPages(contributions.data);
  const mayRequest = useMayRequest();
  const inbox = useQuery({ ...notificationQueries.inbox(), enabled: isOpen });
  const requests = useQuery({ ...requestsQueries.mediaRequests(), enabled: isOpen && mayRequest });
  const held = useHeldFiles();
  const isOnTheDesktop = platformInUse().thisClientKind() === "desktop";
  const me = useMe();
  const where = {
    isDemo,
    showsDiscord: canShowOnDiscord(),
    isOnTheDesktop,
    listsDownloads: profile?.isKids !== true && (isOnTheDesktop || panel === "downloads"),
    mayRequest,
    pluginPages,
    counts: {
      downloads: held.length,
      requests: requestsOfMine(requests.data ?? [], me).coming.length,
      unread: inbox.data?.unread ?? 0,
    },
  };
  const groups = accountGroups({
    ...where,
    isOwner: profile?.isOwner ?? false,
    mayChangeSettings: profile?.mayChangeSettings ?? true,
    mayShareLinks: profile?.isKids !== true,
  });
  const pages = groups.flatMap((group) => group.items);
  const isWaitingForTheOwner = profile === null && panel !== null && FOR_THE_OWNER.has(panel);
  const chosen = isWaitingForTheOwner
    ? accountGroups({ ...where, isOwner: true })
        .flatMap((group) => group.items)
        .find((page) => page.value === panel)
    : (pages.find((page) => page.value === panel) ?? pages.at(0));
  const showing = isWaitingForTheOwner ? panel : (chosen?.value ?? ACCOUNT_OPENS_ON);
  const showingPlugin = pluginPages.find((page) => page.id === panel) ?? null;
  usePluginWithdrawn(showingPlugin?.pluginId ?? null, (change) => {
    onPanel(ACCOUNT_OPENS_ON);
    toast(saidWhenWithdrawn(showingPlugin?.pluginName ?? t("common.thatPlugin"), change.change));
  });

  const readAgain = () => {
    void refresh();
  };

  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const keepFace = useKeepFace();
  const change = useProfileChange();
  const kept = profile?.look ?? PLAIN_LOOK;
  const isChanged =
    draft !== null && (draft.face !== null || JSON.stringify(draft.look) !== JSON.stringify(kept));

  if (!isOpen && draft !== null) {
    setDraft(null);
  }

  const customise = () => {
    setDraft({ look: kept, face: null });
  };

  const save = async () => {
    if (profile === null || draft === null) {
      return;
    }

    setIsSaving(true);

    const refused = draft.face === null ? null : await keepFace(profile.id, draft.face);
    const isKept = refused === null && (await change({ look: draft.look }));

    setIsSaving(false);

    if (!isKept) {
      failed(refused ?? t("common.thoseChangesWereNotSaved"));

      return;
    }

    toast(t("screens.profileStudio.saved"));
    setDraft({ look: draft.look, face: null });
    readAgain();
  };

  return (
    <AccountWindow
      label={t("screens.accountDialog.yourAccount")}
      isOpen={isOpen}
      onClose={onClose}
      colour={profile?.colour ?? null}
      theme={(draft?.look ?? kept).theme}
      {...(draft === null || profile === null
        ? {}
        : {
            aside: (
              <ProfileStudio
                profile={profile}
                draft={draft}
                onDraft={setDraft}
                isChanged={isChanged}
                isSaving={isSaving}
                onSave={() => {
                  void save();
                }}
                onReset={customise}
                onBack={() => {
                  setDraft(null);
                }}
              />
            ),
          })}
      lead={
        <AccountHead
          draft={draft}
          onEdit={customise}
          marks={
            <>
              {mayAdminister ? (
                <Badge size="sm" tone="contrast">
                  {t("screens.accountDialog.admin")}
                </Badge>
              ) : null}
              {isDemo ? (
                <Badge size="sm" tone="contrast">
                  {t("common.sharedDemo")}
                </Badge>
              ) : null}
            </>
          }
        />
      }
      groups={groups}
      actions={[
        {
          id: SIGN_OUT,
          label: t("common.signOut"),
          icon: LogOutIcon,
          isDestructive: true,
          onChoose: () => {
            void leave();
          },
        },
      ]}
      showing={showing}
      startsOnTheList={panel === ACCOUNT_OPENS_ON}
      onShow={onPanel}
      footer={
        <>
          {tvBrowserOf(window.navigator.userAgent) === null ? null : (
            <Button
              variant="secondary"
              onClick={() => {
                chooseTheLayout("tv", document);
              }}
            >
              {t("screens.accountDialog.useTheTvLayout")}
            </Button>
          )}

          <div className="px-3 pb-1">
            <BuildInfoFooter />
          </div>
        </>
      }
      title={chosen?.label ?? t("common.profile")}
      fills={showing === "devices"}
      detail={
        showingPlugin === null
          ? accountPageDetail(showing)
          : t("common.fromPluginName", { pluginName: showingPlugin.pluginName })
      }
    >
      {isDemo ? (
        <p className="mb-4 text-sm text-muted">{t("common.thisIsASharedDemoAccount")}</p>
      ) : null}

      {isWaitingForTheOwner ? null : (
        <AccountArea
          user={user}
          panel={showing}
          onChanged={readAgain}
          onCustomise={customise}
          pluginPages={pluginPages}
          appPlugins={contributions.data?.apps ?? []}
        />
      )}
    </AccountWindow>
  );
};

AccountDialog.displayName = "AccountDialog";

export { AccountDialog };
