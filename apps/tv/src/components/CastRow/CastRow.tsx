import { FlatList, StyleSheet, Text, View } from "react-native";
import { canOpenPerson } from "@ValenceContracts/schemas/Person";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { CastPortrait } from "@ValenceTv/components/CastRow/components/CastPortrait/CastPortrait";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { CastRowProps } from "@ValenceTv/components/CastRow/CastRow.types";
import { t } from "@ValenceI18n/t";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { rowsRememberTheirPlace } from "@ValenceTv/focus/rowsRememberTheirPlace";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const PORTRAIT = { width: 200, height: 300 };

const SHADOW_REACH = 12;

const AT_MOST = 16;

/**
 * Who is in a film or a programme, as a row of portraits beneath its page, each the shape the
 * catalogue took it in so no face is cut, lifting as the remote reaches it, with their name and the
 * part they played beneath, each given two lines rather than cut short, opening their own page.
 * Only somebody the catalogue knows enough about to open is shown, since a face that opens an empty
 * page is worse than no face. Somebody with no photograph, or one that will not load, keeps their
 * place with a figure, as on the web. Every portrait is built at once and kept as the row moves, so
 * none waits to be built or is dropped once off the screen. Nothing is drawn where nobody can be
 * opened. The row catches the remote across the whole width of the page.
 *
 * @param cast - Who is in it, in billing order.
 * @param onOpen - Told whose page to open.
 */
const CastRow = ({ cast, onOpen }: CastRowProps) => {
  const shown = cast.filter((member) => canOpenPerson(member.personId)).slice(0, AT_MOST);

  if (shown.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{t("common.cast")}</Text>

      <FocusGuide isRemembering={rowsRememberTheirPlace}>
        <FlatList
          {...roomAtTheEdge("along")}
          horizontal
          initialNumToRender={AT_MOST}
          removeClippedSubviews={false}
          data={shown}
          keyExtractor={(member) => `${String(member.personId)}:${member.role}`}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.inside}
          style={styles.row}
          renderItem={({ item }) => (
            <Focusable
              label={`${item.name}, ${item.role}`}
              shadow={{
                height: PORTRAIT.height,
                cornerRadius: tokens.radii.lg,
                reach: SHADOW_REACH,
              }}
              scale={1.06}
              onPress={() => {
                if (canOpenPerson(item.personId)) {
                  onOpen(item.personId);
                }
              }}
            >
              <View style={styles.member}>
                <View style={styles.portrait}>
                  <CastPortrait imageUrl={item.imageUrl} size={PORTRAIT} />
                </View>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.role} numberOfLines={2}>
                  {item.role}
                </Text>
              </View>
            </Focusable>
          )}
        />
      </FocusGuide>
    </View>
  );
};

CastRow.displayName = "CastRow";

const styles = StyleSheet.create({
  section: { gap: tokens.space.xs },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
    paddingHorizontal: tokens.space.edge,
  },
  row: { overflow: "visible" },
  inside: {
    paddingHorizontal: tokens.space.edge,
    paddingVertical: tokens.space.md,
    gap: tokens.space.md,
  },
  member: { width: PORTRAIT.width },
  portrait: { marginBottom: tokens.space.sm },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
  },
  role: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small - 4,
    ...lineOnAndroid(tokens.type.small - 4),
  },
});

export { CastRow };
