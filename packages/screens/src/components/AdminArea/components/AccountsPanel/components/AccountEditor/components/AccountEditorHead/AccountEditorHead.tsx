import { Badge } from "@ValenceUI/Badge";
import { Button } from "@ValenceUI/Button";
import { AccountFace } from "@ValenceScreens/components/AdminArea/components/AccountFace/AccountFace";
import { AccountStanding } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountStanding/AccountStanding";
import { t } from "@ValenceI18n/t";
import type { AccountEditorHeadProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountEditorHead/AccountEditorHead.types";

/**
 * Whose account an administrator has open, at the top of its list as somebody's own account heads
 * theirs: its face large in the middle in a ring of glass, its name with where it stands and whether
 * it administers the server beside it, why it was banned where it was, and since when it has been
 * watching. Pressing the face
 * changes it, where the administrator may.
 *
 * @param account - The account.
 * @param now - When it is, which its standing is told.
 * @param isSendingFace - Whether a new face is on its way, which the face shows it is busy with.
 * @param onChangeFace - Told to change its face, or nothing where it may not be changed.
 */
const AccountEditorHead = ({
  account,
  now,
  isSendingFace,
  onChangeFace,
}: AccountEditorHeadProps) => {
  const since = new Date(account.createdAt).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const face = (
    <span className="flex size-23 rounded-full bg-on-scrim/15 p-1.5">
      <AccountFace account={account} className="size-full text-2xl" />
    </span>
  );

  return (
    <div className="flex flex-col items-center gap-2 px-1 pb-1 text-center">
      {onChangeFace === null ? (
        face
      ) : (
        <Button
          variant="ghost"
          size="none"
          isPill
          isIconOnly
          label={t("common.changePicture")}
          isLoading={isSendingFace}
          onClick={onChangeFace}
        >
          {face}
        </Button>
      )}

      <div className="flex max-w-full min-w-0 flex-col items-center gap-1">
        <span className="max-w-full truncate text-lg font-semibold text-text">{account.name}</span>

        <span className="flex flex-wrap items-center justify-center gap-1.5">
          <AccountStanding account={account} now={now} hasDetail={false} />

          {account.isAdministrator ? (
            <Badge size="sm" tone="solid">
              {t("screens.accountDialog.admin")}
            </Badge>
          ) : null}
        </span>

        {account.isBanned && account.banReason !== null ? (
          <span className="max-w-full text-xs text-text-muted [overflow-wrap:anywhere]">
            {account.banReason}
          </span>
        ) : null}

        <span className="truncate text-xs font-medium text-text/80">
          {t("common.watchingSince", { when: since })}
        </span>
      </div>
    </div>
  );
};

AccountEditorHead.displayName = "AccountEditorHead";

export { AccountEditorHead };
