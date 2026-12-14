import { useState } from 'react';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, StyleSheet, View } from 'react-native';
import { revokeShare } from '@ValenceClient/sharing/fetchShares';
import { shareStanding } from '@ValenceClient/sharing/shareStanding';
import { shareQueries } from '@ValenceClient/query/shareQueries';
import { AShareRow } from '@ValenceMobile/components/TheAccount/components/TheShares/components/AShareRow/AShareRow';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { Share } from '@ValenceContracts/schemas/Share';
import { say } from '@ValenceI18n/say';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

const styles = StyleSheet.create({
  none: { paddingHorizontal: 16, paddingVertical: 20 },
});

/**
 * The links this account has handed out, as the web's share panel lists them: those still live in
 * one group and those ended beneath, newest first, each with the poster of what it opens, and a way
 * to withdraw one that can be — asked about first, since a link withdrawn cannot be brought back.
 */
const TheShares = () => {
  const colours = useTheColours();
  const cache = useQueryClient();
  const read = useQuery(shareQueries.mine());
  const [now] = useState(() => Date.now());
  const shares = [...(read.data ?? [])].sort(
    (one, other) => Date.parse(other.createdAt) - Date.parse(one.createdAt),
  );
  const live = shares.filter((share) => shareStanding(share, now).isLive);
  const ended = shares.filter((share) => !shareStanding(share, now).isLive);

  /**
   * Asks whether to withdraw a link, and withdraws it if so.
   *
   * @param share - The link.
   */
  const withdraw = (share: Share) => {
    Alert.alert(
      say('phone.theAccount.theShares.withdrawTheLinkToTitle', { title: share.title }),
      say('phone.theAccount.theShares.anybodyWhoHasItWillNo'),
      [
        { text: say('common.keepIt'), style: 'cancel' },
        {
          text: say('common.withdraw'),
          style: 'destructive',
          onPress: () => {
            void revokeShare(share.id).then(async (isWithdrawn) => {
              if (!isWithdrawn) {
                Alert.alert(say('common.thatLinkCouldNotBeWithdrawn'));

                return;
              }

              await cache.invalidateQueries({ queryKey: shareQueries.key });
            });
          },
        },
      ],
    );
  };

  return (
    <>
      <Words tone="muted">{say('phone.theAccount.theShares.linksYouHaveHandedOutShare')}</Words>

      {read.isPending ? <ASpinner colour={colours.textMuted} /> : null}

      {read.isError ? <Words tone="danger">{say('common.yourLinksCouldNotBeRead')}</Words> : null}

      {read.isSuccess ? (
        <AGroup title={say('common.live')}>
          {live.length === 0 ? (
            <View style={styles.none}>
              <Words tone="muted">
                {shares.length === 0
                  ? say('phone.theAccount.theShares.youHaveNotSharedAnythingYet')
                  : say('screens.accountArea.sharePanel.noneLive')}
              </Words>
            </View>
          ) : (
            live.map((share) => (
              <AShareRow key={share.id} share={share} now={now} onWithdraw={withdraw} />
            ))
          )}
        </AGroup>
      ) : null}

      {ended.length === 0 ? null : (
        <AGroup title={say('common.ended')}>
          {ended.map((share) => (
            <AShareRow key={share.id} share={share} now={now} onWithdraw={withdraw} />
          ))}
        </AGroup>
      )}
    </>
  );
};

TheShares.displayName = 'TheShares';

export { TheShares };
