import { Download } from '@keyline-icons/react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ABadge } from '@ValenceMobile/components/ABadge/ABadge';
import { ARemotePicture } from '@ValenceMobile/components/ARemotePicture/ARemotePicture';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { Words } from '@ValenceMobile/components/Words/Words';
import { EPISODE_STILL } from '@ValenceMobile/components/AShow/components/EPISODE_STILL';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { AMissingEpisodeProps } from './AMissingEpisode.types';
import { describeMissingEpisode } from '@ValenceClient/library/describeMissingEpisode';
import { nameEpisodeOnTheWay } from '@ValenceClient/requests/nameEpisodeOnTheWay';
import { say } from '@ValenceI18n/say';
import { numberedEpisodeTitle } from '@ValenceCore/functions/numberedEpisodeTitle';

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start' },
  facts: { flex: 1, gap: 4 },
  faded: { height: '100%', opacity: 0.4, position: 'absolute', width: '100%' },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 12 },
});

/**
 * An episode the catalogue says exists and this library does not have, drawn in its place among the
 * ones it does, as the web draws it — so a gap is seen where it falls rather than found by counting.
 *
 * @param at - Which episode is missing.
 * @param title - What the catalogue calls it, where it says.
 * @param stillUrl - The catalogue's own still, where it has one.
 * @param airs - When it aired or airs, where the catalogue dates it.
 * @param onTheWay - How far it has got, where somebody asked for it, shown beneath its line.
 */
const AMissingEpisode = ({ at, title, stillUrl, airs, onTheWay = null }: AMissingEpisodeProps) => {
  const colours = useTheColours();
  const [isMissing, setIsMissing] = useState(false);

  return (
    <View style={styles.row}>
      <View
        style={[
          EPISODE_STILL,
          {
            backgroundColor: colours.surfaceRaised,
            borderColor: colours.border,
            borderStyle: 'dashed',
          },
        ]}
      >
        {stillUrl === null || isMissing ? null : (
          <ARemotePicture
            style={styles.faded}
            uri={stillUrl}
            onMissing={() => {
              setIsMissing(true);
            }}
          />
        )}
        <Icon of={Download} size={20} colour={colours.textMuted} />
      </View>

      <View style={styles.facts}>
        <Words lines={1} tone="muted">
          {title === null
            ? say('phone.aShow.aMissingEpisode.episodeAt', { at: at.toString() })
            : numberedEpisodeTitle(title, at)}
        </Words>
        <Words size="small" tone="muted">
          {describeMissingEpisode(airs, null)}
        </Words>
        {onTheWay === null ? null : (
          <View style={styles.badge}>
            <ABadge tone={onTheWay === 'downloading' ? 'busy' : 'plain'}>
              {nameEpisodeOnTheWay(onTheWay)}
            </ABadge>
          </View>
        )}
      </View>
    </View>
  );
};

AMissingEpisode.displayName = 'AMissingEpisode';

export { AMissingEpisode };
