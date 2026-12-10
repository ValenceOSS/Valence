import { Pause, Play } from '@keyline-icons/react-native/fill';
import { StyleSheet, View } from 'react-native';
import { usePreview } from '@ValenceClient/music/usePreview';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { APreviewButtonProps } from './APreviewButton.types';
import { say } from '@ValenceI18n/say';

const styles = StyleSheet.create({
  filled: { bottom: 0, left: 0, opacity: 0.22, position: 'absolute', top: 0 },
  pill: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});

/**
 * A song's Preview button, playing a short preview of it in place of the music and filling from
 * the left as it plays; nothing at all where the song has no preview.
 *
 * @param src - Where the preview plays from, or nothing.
 * @param title - The song, for anybody who cannot see the button.
 */
const APreviewButton = ({ src, title }: APreviewButtonProps) => {
  const colours = useTheColours();
  const preview = usePreview(src);

  if (!preview.isAvailable) {
    return null;
  }

  return (
    <Button
      tone="bare"
      label={
        preview.isPlaying
          ? say('screens.previewButton.stopThePreviewOf', { title })
          : say('screens.previewButton.playAPreviewOf', { title })
      }
      isChosen={preview.isPlaying}
      onPress={preview.toggle}
    >
      <View style={[styles.pill, { borderColor: colours.border }]}>
        {preview.isPlaying ? (
          <View
            testID="preview-progress"
            style={[
              styles.filled,
              { backgroundColor: colours.text, width: `${(preview.progress * 100).toString()}%` },
            ]}
          />
        ) : null}
        <Icon of={preview.isPlaying ? Pause : Play} size={12} colour={colours.text} />
        <Words size="small">{say('screens.adminArea.mediaTitlePage.showInTheApp')}</Words>
      </View>
    </Button>
  );
};

APreviewButton.displayName = 'APreviewButton';

export { APreviewButton };
