import { StyleSheet, View } from "react-native";
import { Button } from "@ValenceTv/components/Button/Button";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { tokens } from "@ValenceTv/theme/tokens";
import type { SectionRowProps } from "@ValenceTv/components/SectionRow/SectionRow.types";

/**
 * A row of the parts of a page to move between, the part showing lit: the remote moves along it and
 * choosing one shows that part beneath, as the tabs above do for the whole screen.
 *
 * @param sections - The parts, each with what it is called.
 * @param chosen - The part showing.
 * @param onChoose - Told which part was chosen.
 * @param onFocus - Told when the remote reaches the row, for a page that hands up to its tabs from
 *   here.
 */
const SectionRow = <Section extends string>({
  sections,
  chosen,
  onChoose,
  onFocus,
}: SectionRowProps<Section>) => (
  <FocusGuide style={styles.row}>
    {sections.map((section) => (
      <View key={section.id}>
        <Button
          label={section.label}
          variant={section.id === chosen ? "primary" : "soft"}
          onPress={() => {
            onChoose(section.id);
          }}
          {...(onFocus === undefined ? {} : { onFocus })}
        />
      </View>
    ))}
  </FocusGuide>
);

SectionRow.displayName = "SectionRow";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.space.sm,
    paddingHorizontal: tokens.space.edge,
  },
});

export { SectionRow };
