import { useState } from 'react';
import { Button } from '@ValenceUI/Button';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { SetupLinkSection } from '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/SetupLinkSection/SetupLinkSection';
import { AccountPasswordDialog } from '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountPasswordDialog/AccountPasswordDialog';
import { say } from '@ValenceI18n/say';
import type { AccountSecurityPageProps } from './AccountSecurityPage.types';

/**
 * How somebody else's account is signed in to, as their own Security page shows them: its setup
 * link, then a new password for it, asked for before it is set since it ends every session the
 * account holds. Signing it out everywhere is on its Devices page.
 *
 * @param account - The account.
 * @param held - The setup link made on this page, the only time it can be shown.
 * @param canEmail - Whether the server sends setup links by email.
 * @param mayManage - Whether the administrator may change how the account signs in.
 * @param onHeld - Told of a setup link made or stopped.
 * @param onChanged - Told once something changed, so the account is read again.
 */
const AccountSecurityPage = ({
  account,
  held,
  canEmail,
  mayManage,
  onHeld,
  onChanged,
}: AccountSecurityPageProps) => {
  const [isSettingAPassword, setIsSettingAPassword] = useState(false);

  return (
    <div className="flex w-full flex-col gap-4">
      <SetupLinkSection
        account={account}
        held={held}
        canEmail={canEmail}
        onHeld={onHeld}
        onChanged={onChanged}
      />

      {mayManage ? (
        <PanelCard title={say('common.signingIn')} isFlush>
          <SettingList isInset>
            <SettingRow
              title={say('common.password')}
              description={say('screens.adminArea.accountsPanel.endsEverySessionThisAccountHolds2')}
            >
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsSettingAPassword(true);
                }}
              >
                {say('screens.adminArea.accountsPanel.setAPassword')}
              </Button>
            </SettingRow>
          </SettingList>
        </PanelCard>
      ) : (
        <p className="text-sm text-text-muted">
          {say('screens.adminArea.accountsPanel.youDoNotHoldThePermission')}
        </p>
      )}

      <AccountPasswordDialog
        accountId={account.id}
        isOpen={isSettingAPassword}
        onClose={() => {
          setIsSettingAPassword(false);
        }}
      />
    </div>
  );
};

AccountSecurityPage.displayName = 'AccountSecurityPage';

export { AccountSecurityPage };
