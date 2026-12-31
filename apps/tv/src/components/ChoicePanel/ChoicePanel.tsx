import { FlatList, StyleSheet, Text, View } from "react-native";
import { Check } from "@keyline-icons/react-native/fill";
import { X } from "@keyline-icons/react-native";
import { Button } from "@ValenceTv/components/Button/Button";
import { t } from "@ValenceI18n/t";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { useRoomToFill } from "@ValenceTv/layout/useRoomToFill";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ChoicePanelProps } from "@ValenceTv/components/ChoicePanel/ChoicePanel.types";
import { LinearGradient } from "expo-linear-gradient";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { DIMMED } from "@ValenceTv/theme/DIMMED";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const WIDTH = 720;

const DRAWN_PAST_THE_CHOSEN = 6;

/**
 * A list to choose one from, in a panel down the right of the screen as the player's settings are
 * — how fast to play, when to stop, which chapter — with a tick at the end of the one chosen now, as
 * the television's own Settings marks it, where the remote starts. It sits on a solid sheet over the
 * page, dimmed behind it, a long list scrolling inside it and fading at its ends; Menu closes it, as
 * does the close button at its head where it is given one, and the remote stays inside it until
 * then.
 *
 * @param title - What is being chosen.
 * @param choices - What there is to choose from, each saying whether it is the one chosen now and
 *   whether what it says beside it has been set, with its icon and a heading above it where it
 *   starts a group, such as the libraries of one server.
 * @param onChoose - Told which was chosen.
 * @param onClose - Told when the close button is pressed; without it, there is no close button.
 * @param isMultiple - Whether any number may be ticked at once.
 * @param startsOn - The choice the remote starts on, in place of the one chosen now or the top.
 */
const ChoicePanel = ({
  title,
  choices,
  onChoose,
  onClose,
  isMultiple = false,
  startsOn,
}: ChoicePanelProps) => {
  const startsAt = choices.findIndex((choice) => choice.id === startsOn);
  const chosenAt =
    startsAt >= 0
      ? startsAt
      : isMultiple
        ? 0
        : Math.max(
            choices.findIndex((choice) => choice.isCurrent),
            0,
          );
  const room = useRoomToFill();
  const hasTicks = isMultiple || choices.some((choice) => choice.isCurrent);

  return (
    <>
      <View pointerEvents="none" style={styles.dim} />
      <FocusGuide style={styles.panel} trapsLeft trapsRight trapsUp trapsDown>
        <FadeIn>
          <View style={styles.head}>
            <Text style={styles.title}>{title}</Text>

            {onClose === undefined ? null : (
              <Button
                label={t("common.close")}
                icon={X}
                variant="glass"
                size="md"
                isIconOnly
                onPress={onClose}
              />
            )}
          </View>

          <View style={styles.fill} onLayout={room.onLayout}>
            {room.height === null ? null : (
              <FlatList
                style={{ height: room.height }}
                data={choices}
                keyExtractor={(choice) => choice.id}
                initialNumToRender={chosenAt + DRAWN_PAST_THE_CHOSEN}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                renderItem={({ item, index }) => (
                  <View>
                    {item.above}
                    <Focusable
                      label={
                        item.detail === undefined ? item.label : `${item.label}, ${item.detail}`
                      }
                      scale={1}
                      {...(hasTicks ? { isChosen: item.isCurrent } : {})}
                      hasPreferredFocus={index === chosenAt}
                      onPress={() => {
                        onChoose(item.id);
                      }}
                    >
                      {(isFocused) => {
                        const ink = isFocused ? tokens.colours.onWhite : tokens.colours.text;
                        const quiet = isFocused ? tokens.colours.onWhite : tokens.colours.muted;

                        return (
                          <View style={[styles.row, isFocused && styles.focused]}>
                            {item.icon === undefined ? null : (
                              <Icon of={item.icon} size={28} colour={ink} />
                            )}

                            <Text numberOfLines={1} style={[styles.label, { color: ink }]}>
                              {item.label}
                            </Text>

                            {item.detail === undefined ? null : (
                              <Text
                                style={[
                                  styles.detail,
                                  item.isSet === true && styles.set,
                                  { color: item.isSet === true ? ink : quiet },
                                ]}
                              >
                                {item.detail}
                              </Text>
                            )}

                            {hasTicks ? (
                              <View style={styles.tick}>
                                {item.isCurrent ? <Icon of={Check} size={28} colour={ink} /> : null}
                              </View>
                            ) : null}
                          </View>
                        );
                      }}
                    </Focusable>
                  </View>
                )}
              />
            )}
            <LinearGradient
              pointerEvents="none"
              colors={[tokens.colours.raised, withAlpha(tokens.colours.raised, 0)]}
              style={[styles.fade, styles.fadeTop]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[withAlpha(tokens.colours.raised, 0), tokens.colours.raised]}
              style={[styles.fade, styles.fadeBottom]}
            />
          </View>
        </FadeIn>
      </FocusGuide>
    </>
  );
};

ChoicePanel.displayName = "ChoicePanel";

const styles = StyleSheet.create({
  dim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: DIMMED,
  },
  panel: {
    position: "absolute",
    top: tokens.space.lg,
    right: tokens.space.lg,
    bottom: tokens.space.lg,
    width: WIDTH,
    paddingTop: tokens.space.lg,
    paddingHorizontal: tokens.space.md,
    borderRadius: tokens.radii.xl,
    borderWidth: 1,
    borderColor: tokens.colours.line,
    backgroundColor: tokens.colours.raised,
  },
  fill: { flex: 1 },
  fade: { position: "absolute", right: 0, left: 0 },
  fadeTop: { top: 0, height: tokens.space.md },
  fadeBottom: { bottom: 0, height: tokens.space.xl },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: tokens.space.md,
    paddingHorizontal: tokens.space.md,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    lineHeight: lineFor(tokens.type.heading),
    fontWeight: "700",
  },
  list: { gap: tokens.space.xs, paddingTop: tokens.space.md, paddingBottom: tokens.space.xl },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.sm,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
    borderRadius: tokens.radii.lg,
  },
  focused: { backgroundColor: "#ffffff", borderRadius: tokens.radii.lg },
  tick: { width: 36, alignItems: "center" },
  label: {
    fontFamily: FONT_FAMILIES.sans,
    flex: 1,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    fontWeight: "500",
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    fontVariant: ["tabular-nums"],
  },
  set: { fontFamily: FONT_FAMILIES.sans, fontWeight: "700" },
});

export { ChoicePanel };
