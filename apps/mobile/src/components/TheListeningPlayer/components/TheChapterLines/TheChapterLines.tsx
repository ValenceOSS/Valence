import { View } from "react-native";
import { chapterPlaying } from "@ValenceClient/books/chapterPlaying";
import { AChapterLine } from "@ValenceMobile/components/AChapterLine/AChapterLine";
import { useTheBook } from "@ValenceMobile/hooks/useTheBook";
import type { TheChapterLinesProps } from "@ValenceMobile/components/TheListeningPlayer/components/TheChapterLines/TheChapterLines.types";

/**
 * Every chapter of the book playing, one line each, the one playing lit with how far into it the
 * book has got and those already heard dimmed, as both the list beside a player held wide and the
 * sheet of chapters draw them. Pressing one goes to its start.
 *
 * @param onChosen - Told a chapter was pressed, after the book has gone to it.
 * @param onCurrentLaidOut - Told how far down the one playing was first laid out, to scroll to it.
 */
const TheChapterLines = ({ onChosen, onCurrentLaidOut }: TheChapterLinesProps) => {
  const { player, state } = useTheBook({ followsPosition: true });
  const at = chapterPlaying(state);

  return state.chapters.map((chapter, index) => (
    <View
      key={`${index.toString()}:${chapter.title}`}
      onLayout={({ nativeEvent }) => {
        if (index === at) {
          onCurrentLaidOut?.(nativeEvent.layout.y);
        }
      }}
    >
      <AChapterLine
        number={index + 1}
        title={chapter.title}
        lasts={chapter.bookEndSeconds - chapter.bookStartSeconds}
        heard={state.bookPositionSeconds - chapter.bookStartSeconds}
        isCurrent={index === at}
        onChosen={() => {
          player.goToChapter(index);
          onChosen?.();
        }}
      />
    </View>
  ));
};

TheChapterLines.displayName = "TheChapterLines";

export { TheChapterLines };
