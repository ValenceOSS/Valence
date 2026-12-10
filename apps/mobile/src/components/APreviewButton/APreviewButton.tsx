import { Pause, Play } from '@keyline-icons/react-native/fill';
import { StyleSheet, View } from 'react-native';
import { usePreview } from '@ValenceClient/music/usePreview';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { APreviewButtonProps } from './APreviewButton.types';
import { say } from '@ValenceI18n/say';

const NUMBER_EDGE = 30;

const styles = StyleSheet.create({
  cover: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  number: {
    alignItems: 'center',
    borderRadius: NUMBER_EDGE / 2,
    borderWidth: 1,
    height: NUMBER_EDGE,
    justifyContent: 'center',
    overflow: 'hidden',
    width: NUMBER_EDGE,
  },
  played: { bottom: 0, height: 3, left: 0, position: 'absolute' },
});

/**
 * A song's preview, played in place of the music from a mark laid over its cover, or in place of
 * its number where the list shows no covers, a bar along its foot filling as the preview plays.
 * Where the song has no preview, what was given to stand there otherwise is drawn, or nothing.
 *
 * @param src - Where the preview plays from, or nothing.
 * @param title - The song, for anybody who cannot see the mark.
 * @param over - Whether it lies over the song's cover or stands in for its number.
 * @param otherwise - What stands in its place where the song has no preview.
 */
const APreviewButton = ({ src, title, over, otherwise = null }: APreviewButtonProps) => {
  const colours = useTheColours();
  const preview = usePreview(src);

  if (!preview.isAvailable) {
    return otherwise;
  }

  const isOnCover = over === 'cover';
  const ink = isOnCover ? '#ffffff' : colours.text;

  return (
    <Button
      tone="bare"
      fills={isOnCover}
      label={
        preview.isPlaying
          ? say('screens.previewButton.stopThePreviewOf', { title })
          : say('screens.previewButton.playAPreviewOf', { title })
      }
      isChosen={preview.isPlaying}
      onPress={preview.toggle}
    >
      <View
        style={
          isOnCover
            ? styles.cover
            : [
                styles.number,
                { backgroundColor: colours.surfaceRaised, borderColor: colours.border },
              ]
        }
      >
        {preview.isPlaying ? (
          <View
            testID="preview-progress"
            style={[
              styles.played,
              { backgroundColor: ink, width: `${(preview.progress * 100).toString()}%` },
            ]}
          />
        ) : null}
        <Icon of={preview.isPlaying ? Pause : Play} size={isOnCover ? 16 : 12} colour={ink} />
      </View>
    </Button>
  );
};

APreviewButton.displayName = 'APreviewButton';

export { APreviewButton };
