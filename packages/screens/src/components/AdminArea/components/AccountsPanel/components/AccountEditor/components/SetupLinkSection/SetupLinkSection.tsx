import { useState } from "react";
import {
  Link as LinkIcon,
  Mail as MailIcon,
  RefreshCw as RefreshCwIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceUI/Button";
import { ConfirmDialog } from "@ValenceUI/ConfirmDialog";
import { PanelCard } from "@ValenceUI/PanelCard";
import { SettingList } from "@ValenceUI/SettingList";
import { SettingRow } from "@ValenceUI/SettingRow";
import { Icon } from "@ValenceUI/Icon";
import { issueSetupLink } from "@ValenceClient/admin/issueSetupLink";
import { emailSetupLink } from "@ValenceClient/admin/emailSetupLink";
import { revokeSetupLink } from "@ValenceClient/admin/revokeSetupLink";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { DEFAULT_SETUP_LINK_LIFETIME } from "@ValenceContracts/schemas/SetupLink";
import type { SetupLinkLifetime } from "@ValenceContracts/schemas/SetupLink";
import type { Account } from "@ValenceContracts/schemas/Account";
import { t } from "@ValenceI18n/t";
import { LifetimeChoice } from "@ValenceScreens/components/LifetimeChoice/LifetimeChoice";
import { SetupLinkHandover } from "@ValenceScreens/components/SetupLinkHandover/SetupLinkHandover";
import type { SetupLinkSectionProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/SetupLinkSection/SetupLinkSection.types";

/**
 * Says where an account stands with its setup link, in words.
 *
 * @param account - The account.
 * @returns The sentence.
 */
const standingOf = (account: Account): string => {
  const until = account.setup.expiresAt === null ? "" : (saidWhen(account.setup.expiresAt) ?? "");

  switch (account.setup.state) {
    case "waiting":
      return account.canSignIn
        ? t("screens.setupLinkSection.aLinkToChooseANewPasswordWorksUntil", { until })
        : t("screens.setupLinkSection.waitingForNameToSetUpUntil", { name: account.name, until });
    case "expired":
      return t("screens.setupLinkSection.theirLinkRanOutMakeANewOne");
    case "used":
    case "none":
      return account.canSignIn
        ? t("screens.setupLinkSection.sendThemALinkToChooseANewPassword")
        : t("screens.setupLinkSection.theyHaveNoWayToSignInYet");
  }
};

/**
 * The setup link card of the account editor's Security page, as setting rows: where the account
 * stands and making a new link, how long it works for, emailing it, and stopping it working, with the
 * link just made to hand over above them. For an account
 * already in use a link is the friendlier password reset.
 *
 * @param account - The account.
 * @param held - The link made on this page, which is the only time it can be shown.
 * @param canEmail - Whether this server sends setup links by email.
 * @param onHeld - Told of a link made or forgotten here.
 * @param onChanged - Told that the account's standing changed, to read it again.
 */
const SetupLinkSection = ({
  account,
  held,
  canEmail,
  onHeld,
  onChanged,
}: SetupLinkSectionProps) => {
  const [lifetime, setLifetime] = useState<SetupLinkLifetime>(DEFAULT_SETUP_LINK_LIFETIME);
  const [isMaking, setIsMaking] = useState(false);
  const [isEmailing, setIsEmailing] = useState(false);
  const [isConfirmingRevoke, setIsConfirmingRevoke] = useState(false);
  const mayEmail = canEmail && account.email !== null;

  const make = async () => {
    setIsMaking(true);

    const made = await issueSetupLink(account.id, lifetime);

    setIsMaking(false);

    if (made.kind === "answered") {
      onHeld(made.value);
    }

    tellOutcome(
      t("screens.setupLinkSection.madeANewLink"),
      made.kind === "refused" ? (made.refusal?.message ?? null) : null,
    );
    await onChanged();
  };

  const email = async () => {
    setIsEmailing(true);

    const sent = await emailSetupLink(
      account.id,
      held === null ? { lifetimeDays: lifetime } : { held },
    );

    setIsEmailing(false);

    if (sent.kind === "answered") {
      onHeld(sent.value);
    }

    tellOutcome(
      t("screens.addAccountDialog.sentTheLinkToEmail", { email: account.email ?? "" }),
      sent.kind === "refused" ? (sent.refusal?.message ?? null) : null,
    );
    await onChanged();
  };

  const revoke = async () => {
    setIsConfirmingRevoke(false);

    const refusal = await revokeSetupLink(account.id);

    if (refusal === null) {
      onHeld(null);
    }

    tellOutcome(t("screens.setupLinkSection.theLinkNoLongerWorks"), refusal?.message ?? null);
    await onChanged();
  };

  const isOut = account.setup.state === "waiting" || held !== null;

  return (
    <div className="flex w-full flex-col gap-3">
      <PanelCard title={t("screens.adminArea.emailCard.recentEmails.setupLink")} isFlush>
        {held === null ? null : (
          <div className="border-b border-[var(--surface-line)] p-4">
            <SetupLinkHandover
              link={held}
              name={account.name}
              onEmail={
                mayEmail
                  ? () => {
                      void email();
                    }
                  : undefined
              }
              isEmailing={isEmailing}
            />
          </div>
        )}

        <SettingList isInset>
          <SettingRow
            title={
              isOut
                ? t("screens.setupLinkSection.newLink")
                : t("screens.setupLinkSection.makeASetupLink")
            }
            description={standingOf(account)}
          >
            <Button
              variant="secondary"
              size="sm"
              isLoading={isMaking}
              onClick={() => {
                void make();
              }}
            >
              {t("common.create")}
              <Icon of={isOut ? RefreshCwIcon : LinkIcon} size={15} />
            </Button>
          </SettingRow>

          <SettingRow title={t("common.linkWorksFor")}>
            <LifetimeChoice value={lifetime} onChoose={setLifetime} isLabelHidden />
          </SettingRow>

          {!mayEmail || held !== null ? null : (
            <SettingRow title={t("common.email")} description={account.email ?? ""}>
              <Button
                variant="secondary"
                size="sm"
                isLoading={isEmailing}
                onClick={() => {
                  void email();
                }}
              >
                {t("screens.setupLinkHandover.sendByEmail")}
                <Icon of={MailIcon} size={15} />
              </Button>
            </SettingRow>
          )}

          {account.setup.state !== "waiting" ? null : (
            <SettingRow
              title={t("common.withdrawIt")}
              description={t("screens.setupLinkSection.theLinkStopsWorkingAtOnce", {
                name: account.name,
              })}
            >
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setIsConfirmingRevoke(true);
                }}
              >
                {t("common.withdraw")}
              </Button>
            </SettingRow>
          )}
        </SettingList>
      </PanelCard>

      {held !== null || account.setup.state !== "waiting" ? null : (
        <p className="px-1 text-xs text-text-muted">
          {t("screens.setupLinkSection.valenceKeepsNoCopyMakeANewOne")}
        </p>
      )}

      <ConfirmDialog
        title={t("screens.setupLinkSection.revokeThisLink")}
        detail={t("screens.setupLinkSection.theLinkStopsWorkingAtOnce", { name: account.name })}
        confirmLabel={t("common.withdrawIt")}
        isDestructive
        isOpen={isConfirmingRevoke}
        onClose={() => {
          setIsConfirmingRevoke(false);
        }}
        onConfirm={() => {
          void revoke();
        }}
      />
    </div>
  );
};

SetupLinkSection.displayName = "SetupLinkSection";

export { SetupLinkSection };
