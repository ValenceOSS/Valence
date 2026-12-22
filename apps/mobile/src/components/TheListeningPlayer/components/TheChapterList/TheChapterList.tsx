import { useRef } from 'react';
import type { ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { describeLength } from '@ValenceClient/books/describeLength';
import { TheChapterLines } from '@ValenceMobile/components/TheListeningPlayer/components/TheChapterLines/TheChapterLines';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheBook } from '@ValenceMobile/hooks/useTheBook';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const ABOVE_THE_CURRENT = 120;

const styles = StyleSheet.create({
  head: { gap: 4, paddingBottom: 12, paddingHorizontal: 14 },
  list: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  whole: { flex: 1 },
});

/**
 * Every chapter of the book playing, for the side of a player held wide: headed with how many
 * there are, how long the book lasts and how long is left of it, then each in order, the one
 * playing lit with how far into it the book has got and those already heard dimmed. It sits in the
 * middle of the room it is given while it fits and scrolls once it does not, starting with the one
 * playing in view, and pressing one goes to its start.
 */
const TheChapterList = () => {
  const { state } = useTheBook({ followsPosition: true });
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const hasShownCurrent = useRef(false);
  const left = (state.durationSeconds - state.bookPositionSeconds) / state.speed;

  return (
    <View style={styles.whole}>
      <ScrollView ref={scroller} contentContainerStyle={styles.list}>
        <View style={styles.head}>
          <Words size="heading">{say('common.chapters')}</Words>
          <Words size="small" tone="muted">
            {[
              sayCount('common.count.chapters', state.chapters.length),
              describeLength(state.durationSeconds),
              say('common.durationLeft', { timeLeft: describeLength(left) }),
            ].join(' · ')}
          </Words>
        </View>
        <TheChapterLines
          onCurrentLaidOut={(y) => {
            if (!hasShownCurrent.current) {
              hasShownCurrent.current = true;
              scroller.current?.scrollTo({
                animated: false,
                y: Math.max(y - ABOVE_THE_CURRENT, 0),
              });
            }
          }}
        />
      </ScrollView>
    </View>
  );
};

TheChapterList.displayName = 'TheChapterList';

export { TheChapterList };
