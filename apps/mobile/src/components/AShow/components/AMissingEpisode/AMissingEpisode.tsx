import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ABadge } from '@ValenceMobile/components/ABadge/ABadge';
import { ATonedPicture } from '@ValenceMobile/components/ATonedPicture/ATonedPicture';
import { Words } from '@ValenceMobile/components/Words/Words';
import { EPISODE_STILL } from '@ValenceMobile/components/AShow/components/EPISODE_STILL';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { AMissingEpisodeProps } from './AMissingEpisode.types';
import { describeMissingEpisode } from '@ValenceClient/library/describeMissingEpisode';
import { nameEpisodeOnTheWay } from '@ValenceClient/requests/nameEpisodeOnTheWay';
import { say } from '@ValenceI18n/say';
import { numberedEpisodeTitle } from '@ValenceCore/functions/numberedEpisodeTitle';
import type { PictureTone } from '@ValenceCore/pictures/PictureTone';

const GREY: PictureTone = { saturate: 0, hueRotate: 0, contrast: 1, brightness: 1, layer: null };

const styles = StyleSheet.create({
  facts: { flex: 1, gap: 4 },
  faded: { height: '100%', opacity: 0.4, position: 'absolute', width: '100%' },
  whole: { height: '100%', width: '100%' },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 12 },
});

/**
 * An episode the catalogue says exists and this library does not have, drawn in its place among the
 * ones it does, as the web draws it — its still faded and grey in a dashed frame — so a gap is seen
 * where it falls rather than found by counting.
 *
 * @param at - Which episode is missing.
 * @param title - What the catalogue calls it, where it says.
 * @param stillUrl - The catalogue's own still, where it has one.
 * @param airs - When it aired or airs, where the catalogue dates it.
 * @param onTheWay - How far it has got, where somebody asked for it, shown at the end of its row.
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
          <View style={styles.faded}>
            <ATonedPicture
              style={styles.whole}
              uri={stillUrl}
              tone={GREY}
              onMissing={() => {
                setIsMissing(true);
              }}
            />
          </View>
        )}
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
      </View>

      {onTheWay === null ? null : (
        <ABadge tone={onTheWay === 'downloading' ? 'busy' : 'quiet'}>
          {nameEpisodeOnTheWay(onTheWay)}
        </ABadge>
      )}
    </View>
  );
};

AMissingEpisode.displayName = 'AMissingEpisode';

export { AMissingEpisode };
