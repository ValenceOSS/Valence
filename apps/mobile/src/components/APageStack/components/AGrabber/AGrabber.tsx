import { StyleSheet, View } from 'react-native';

const GRABBER_WIDE = 56;

const GRABBER_HIGH = 5;

const styles = StyleSheet.create({
  grabber: {
    alignSelf: 'center',
    backgroundColor: 'rgba(128, 128, 128, 0.55)',
    borderRadius: GRABBER_HIGH / 2,
    height: GRABBER_HIGH,
    position: 'absolute',
    top: 6,
    width: GRABBER_WIDE,
  },
});

/**
 * Draws the small pill across the top of a card that says it can be dragged down.
 *
 * @returns The pill.
 */
const AGrabber = () => <View pointerEvents="none" style={styles.grabber} />;

AGrabber.displayName = 'AGrabber';

export { AGrabber };
