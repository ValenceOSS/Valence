import { FlatList, StyleSheet, Text, View } from "react-native";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { CalendarCard } from "@ValenceTv/screens/Account/components/CalendarCard/CalendarCard";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { ACCOUNT_LAYOUT } from "@ValenceTv/screens/Account/ACCOUNT_LAYOUT";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { CalendarDayShelfProps } from "@ValenceTv/screens/Account/components/CalendarDayShelf/CalendarDayShelf.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

/**
 * One day on the release calendar, as a shelf of wide cards under its name, on the calendar page of
 * somebody's account. It builds only the
 * cards near the remote, so a day with dozens of episodes costs a television's browser no more
 * than a quiet one, and it sends the remote back to the card it was last on.
 *
 * @param day - The day and what comes out on it.
 * @param name - What the day is called: today, tomorrow, or its date.
 * @param onFocus - Told when the remote lands on any of its cards.
 * @param onOpen - Told which entry was chosen.
 */
const CalendarDayShelf = ({ day, name, onFocus, onOpen }: CalendarDayShelfProps) => (
  <View style={styles.day}>
    <Text style={styles.name}>{name}</Text>

    <FocusGuide isRemembering>
      <FlatList
        {...roomAtTheEdge("along")}
        horizontal
        data={day.entries}
        keyExtractor={(entry) => `${entry.id}:${entry.date}`}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={5}
        windowSize={3}
        style={styles.row}
        contentContainerStyle={styles.inside}
        renderItem={({ item }) => <CalendarCard entry={item} onFocus={onFocus} onPress={onOpen} />}
      />
    </FocusGuide>
  </View>
);

CalendarDayShelf.displayName = "CalendarDayShelf";

const styles = StyleSheet.create({
  day: { gap: tokens.space.xs },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    fontWeight: "600",
  },
  row: { overflow: "hidden", marginHorizontal: -ACCOUNT_LAYOUT.room },
  inside: {
    gap: tokens.space.md,
    paddingHorizontal: ACCOUNT_LAYOUT.room,
    paddingVertical: tokens.space.md,
  },
});

export { CalendarDayShelf };
