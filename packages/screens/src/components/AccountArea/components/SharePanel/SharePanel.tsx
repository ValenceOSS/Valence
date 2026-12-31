import { List } from "@ValenceLabs/core/components/List/List";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Link as LinkIcon } from "@keyline-icons/react";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { revokeShare } from "@ValenceClient/sharing/fetchShares";
import { shareQueries } from "@ValenceClient/query/shareQueries";
import { shareStanding } from "@ValenceClient/sharing/shareStanding";
import { ShareRow } from "@ValenceScreens/components/AccountArea/components/SharePanel/components/ShareRow/ShareRow";
import type { Share } from "@ValenceContracts/schemas/Share";
import type { SharePanelProps } from "@ValenceScreens/components/AccountArea/components/SharePanel/SharePanel.types";
import { t } from "@ValenceI18n/t";

/**
 * The links this account has handed out, those still live in one card and those ended in another,
 * each drawn as a history row is: the poster of what it opens, when it was made and how often it has
 * been opened, how it stands with what will end it, and a button to revoke it.
 *
 * A revoked link stays in the list rather than disappearing. Somebody who has just revoked one wants
 * to see that it happened, and a link that ended on its own is the same kind of fact.
 *
 * @param now - What to treat as now, so how each link stands can be tested.
 */
const SharePanel = ({ now }: SharePanelProps) => {
  const cache = useQueryClient();
  const asked = useQuery(shareQueries.mine());
  const [withdrawing, setWithdrawing] = useState<Share | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  const at = now ?? Date.now();
  const shares = asked.data ?? [];
  const live = shares.filter((share) => shareStanding(share, at).isLive);
  const ended = shares.filter((share) => !shareStanding(share, at).isLive);

  return (
    <>
      <AlertDialog
        title={t("common.withdrawThisLink")}
        detail={
          withdrawing === null
            ? ""
            : t("screens.accountArea.sharePanel.theLinkToTitleStopsWorking", {
                title: withdrawing.title,
              })
        }
        confirmLabel={t("common.withdrawIt")}
        destructive
        busy={isWorking}
        open={withdrawing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setWithdrawing(null);
          }
        }}
        onConfirm={() => {
          const share = withdrawing;

          if (share === null) {
            return;
          }

          setIsWorking(true);

          void revokeShare(share.id)
            .then(async () => cache.invalidateQueries({ queryKey: shareQueries.key }))
            .finally(() => {
              setIsWorking(false);
              setWithdrawing(null);
            });
        }}
      />

      <Card title={t("common.live")} padding="none">
        {asked.isError ? (
          <ErrorState
            title={t("common.yourLinksCouldNotBeRead")}
            tryingAgain={asked.isFetching}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : asked.isPending ? (
          <Spinner
            center="area"
            label={t("screens.accountArea.sharePanel.readingYourLinks")}
            size="sm"
          />
        ) : live.length === 0 ? (
          <EmptyState
            icon={LinkIcon}
            title={
              shares.length === 0
                ? t("screens.accountArea.sharePanel.youHaveNotHandedOutAny")
                : t("screens.accountArea.sharePanel.noneLive")
            }
            size="compact"
          />
        ) : (
          <List inset>
            {live.map((share) => (
              <ShareRow key={share.id} share={share} now={at} onWithdraw={setWithdrawing} />
            ))}
          </List>
        )}
      </Card>

      {ended.length === 0 ? null : (
        <Card title={t("common.ended")} padding="none">
          <List inset>
            {ended.map((share) => (
              <ShareRow key={share.id} share={share} now={at} onWithdraw={setWithdrawing} />
            ))}
          </List>
        </Card>
      )}
    </>
  );
};

SharePanel.displayName = "SharePanel";

export { SharePanel };
