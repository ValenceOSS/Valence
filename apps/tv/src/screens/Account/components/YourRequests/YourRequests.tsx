import { useMe } from '@ValenceClient/requests/useMe';
import { isAskedByMe } from '@ValenceContracts/functions/isAskedByMe';
import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { useQuery } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { progressOfRequest } from '@ValenceClient/requests/progressOfRequest';
import { tokens } from '@ValenceTv/theme/tokens';
import { RequestCard } from '@ValenceTv/components/RequestCard/RequestCard';
import type { YourRequestsProps } from './YourRequests.types';
import { say } from '@ValenceI18n/say';
import { FocusGuide } from '@ValenceTv/components/FocusGuide/FocusGuide';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

const WATCHABLE_KINDS = new Set(['film', 'series']);

const AT_MOST = 12;

/**
 * This viewer's own most recent requests, as a row of posters on their profile, each saying where
 * it stands and, while it downloads, how far through it is. Nothing is drawn where they have asked
 * for nothing. The row catches the remote across the whole width of the page.
 *
 * @param onOpen - Told which request was chosen.
 * @param onFocus - Told when the remote comes onto the row.
 * @param onLight - Told the picture of the request the remote rests on — its backdrop where the
 *   library holds it, otherwise its poster — to light the page.
 */
const YourRequests = ({ onOpen, onFocus, onLight }: YourRequestsProps) => {
  const requests = useQuery(requestsQueries.mediaRequests());
  const asMe = useMe();

  const mine = useMemo(
    () =>
      (requests.data ?? [])
        .filter((request) => WATCHABLE_KINDS.has(request.kind) && isAskedByMe(request, asMe))
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .slice(0, AT_MOST),
    [requests.data, asMe],
  );

  const progress = useQuery(
    requestsQueries.requestProgress(mine.some((request) => request.state === 'downloading')),
  );

  if (mine.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{say('tv.account.yourRequests.yourRequests')}</Text>

      <FocusGuide isRemembering>
        <FlatList
          horizontal
          data={mine}
          keyExtractor={(request) => request.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.inside}
          style={styles.row}
          renderItem={({ item }) => (
            <RequestCard
              request={item}
              going={progressOfRequest(item, progress.data ?? [])}
              onPress={onOpen}
              onFocus={() => {
                onFocus();

                onLight(
                  item.mediaId === null
                    ? item.posterUrl
                    : artworkUrl(item.mediaId, 'backdrop', { isOfTitle: true, size: 'medium' }),
                );
              }}
            />
          )}
        />
      </FocusGuide>
    </View>
  );
};

YourRequests.displayName = 'YourRequests';

const styles = StyleSheet.create({
  section: { alignSelf: 'stretch', gap: tokens.space.xs, marginTop: tokens.space.lg },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    fontWeight: '600',
    paddingLeft: tokens.space.md,
  },
  row: { overflow: 'hidden' },
  inside: { gap: tokens.space.md, padding: tokens.space.md },
});

export { YourRequests };
