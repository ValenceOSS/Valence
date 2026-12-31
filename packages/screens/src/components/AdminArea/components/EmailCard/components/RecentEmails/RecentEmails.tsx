import { Mail as EmptyMailIcon } from "@keyline-icons/react/fill";
import { NothingHere } from "@ValenceUI/NothingHere";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import type { EmailKind } from "@ValenceContracts/schemas/EmailSend";
import type { RecentEmailsProps } from "@ValenceScreens/components/AdminArea/components/EmailCard/components/RecentEmails/RecentEmails.types";

const KIND_WORDS: Record<EmailKind, string> = {
  setupLink: t("screens.adminArea.emailCard.recentEmails.setupLink"),
  passwordReset: t("screens.adminArea.emailCard.recentEmails.passwordReset"),
  test: t("screens.adminArea.emailCard.recentEmails.testEmail"),
};

/**
 * The emails Valence tried lately, newest first: what each was, who it went to, when, and whether it
 * went — with the mail server's reason beside any that did not, so a failure is never quiet.
 *
 * @param sends - The latest emails tried.
 * @param now - The moment their ages are counted from.
 */
const RecentEmails = ({ sends, now }: RecentEmailsProps) => (
  <div className="flex flex-col gap-2">
    {sends.length === 0 ? (
      <NothingHere
        of={EmptyMailIcon}
        title={t("screens.adminArea.emailCard.recentEmails.nothingHasBeenSentYet")}
        isCompact
      />
    ) : (
      <ul className="flex flex-col divide-y divide-border">
        {sends.map((send) => (
          <li key={send.id} className="flex flex-col gap-0.5 py-2">
            <span className="flex items-baseline gap-2 font-body text-sm">
              <span className="font-medium text-text">{KIND_WORDS[send.kind]}</span>
              <span className="min-w-0 truncate text-text-muted">{send.recipient}</span>
              <span className="ms-auto shrink-0 text-xs tabular-nums text-text-muted">
                {describeSince(send.createdAt, now)}
              </span>
            </span>

            {send.state === "sent" ? null : (
              <span className="font-body text-xs text-danger">
                {t("screens.adminArea.emailCard.recentEmails.failedBecause", {
                  reason:
                    send.failure === null
                      ? t("screens.adminArea.emailCard.recentEmails.noReasonGiven")
                      : translateMessage(send.failure),
                })}
              </span>
            )}
          </li>
        ))}
      </ul>
    )}
  </div>
);

RecentEmails.displayName = "RecentEmails";

export { RecentEmails };
