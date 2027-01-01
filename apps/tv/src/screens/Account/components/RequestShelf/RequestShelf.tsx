import { FlatList, StyleSheet, Text, View } from "react-native";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { RequestCard } from "@ValenceTv/components/RequestCard/RequestCard";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { ACCOUNT_LAYOUT } from "@ValenceTv/screens/Account/ACCOUNT_LAYOUT";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { RequestShelfProps } from "@ValenceTv/screens/Account/components/RequestShelf/RequestShelf.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

/**
 * One part of the requests list, by what its requests need next, as a shelf of posters under its
 * name, on the requests page of somebody's account. It builds only the cards near the remote, so a
 * long list of requests costs a television's browser no more than a short one, and it sends the
 * remote back to the card it was last on.
 *
 * @param name - What the part is called.
 * @param requests - What is in it, newest first.
 * @param goingOf - How a request's download is going, while it downloads.
 * @param onFocus - Told when the remote lands on any of its cards.
 * @param onOpen - Told which request was chosen.
 */
const RequestShelf = ({ name, requests, goingOf, onFocus, onOpen }: RequestShelfProps) => (
  <View style={styles.shelf}>
    <Text style={styles.name}>{name}</Text>

    <FocusGuide isRemembering>
      <FlatList
        {...roomAtTheEdge("along")}
        horizontal
        data={requests}
        keyExtractor={(request) => request.id}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={7}
        windowSize={3}
        style={styles.row}
        contentContainerStyle={styles.inside}
        renderItem={({ item }) => (
          <RequestCard request={item} going={goingOf(item)} onFocus={onFocus} onPress={onOpen} />
        )}
      />
    </FocusGuide>
  </View>
);

RequestShelf.displayName = "RequestShelf";

const styles = StyleSheet.create({
  shelf: { gap: tokens.space.xs },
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

export { RequestShelf };
