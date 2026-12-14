import { PanelCard } from '@ValenceUI/PanelCard';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { Spinner } from '@ValenceUI/Spinner';
import { revokeShare } from '@ValenceClient/sharing/fetchShares';
import { shareQueries } from '@ValenceClient/query/shareQueries';
import { shareStanding } from '@ValenceClient/sharing/shareStanding';
import { ShareRow } from '@ValenceScreens/components/AccountArea/components/SharePanel/components/ShareRow/ShareRow';
import type { Share } from '@ValenceContracts/schemas/Share';
import type { SharePanelProps } from './SharePanel.types';
import { say } from '@ValenceI18n/say';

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
      <ConfirmDialog
        title={say('common.withdrawThisLink')}
        detail={
          withdrawing === null
            ? ''
            : say('screens.accountArea.sharePanel.theLinkToTitleStopsWorking', {
                title: withdrawing.title,
              })
        }
        confirmLabel={say('common.withdrawIt')}
        isDestructive
        isBusy={isWorking}
        isOpen={withdrawing !== null}
        onClose={() => {
          setWithdrawing(null);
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

      <PanelCard title={say('common.live')} isFlush>
        {asked.isError ? (
          <CouldNotRead
            said={say('common.yourLinksCouldNotBeRead')}
            isTryingAgain={asked.isFetching}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : asked.isPending ? (
          <Spinner
            isCentered
            label={say('screens.accountArea.sharePanel.readingYourLinks')}
            size="sm"
          />
        ) : live.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-text-muted">
            {shares.length === 0
              ? say('screens.accountArea.sharePanel.youHaveNotHandedOutAny')
              : say('screens.accountArea.sharePanel.noneLive')}
          </p>
        ) : (
          <div role="list">
            {live.map((share) => (
              <ShareRow key={share.id} share={share} now={at} onWithdraw={setWithdrawing} />
            ))}
          </div>
        )}
      </PanelCard>

      {ended.length === 0 ? null : (
        <PanelCard title={say('common.ended')} isFlush>
          <div role="list">
            {ended.map((share) => (
              <ShareRow key={share.id} share={share} now={at} onWithdraw={setWithdrawing} />
            ))}
          </div>
        </PanelCard>
      )}
    </>
  );
};

SharePanel.displayName = 'SharePanel';

export { SharePanel };
