import { ChevronRight } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AnAccountRowProps } from "@ValenceMobile/components/AnAccountRow/AnAccountRow.types";

const ICON = 20;

const CHEVRON = 18;

const styles = StyleSheet.create({
  count: {
    alignItems: "center",
    borderRadius: 999,
    justifyContent: "center",
    minWidth: 22,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  icon: { alignItems: "center", width: ICON },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  heldOff: { opacity: 0.4 },
  said: { flex: 1, gap: 2 },
  value: { flexShrink: 1, maxWidth: "50%" },
});

/**
 * One row of the account page that opens a page of its own, laid out as one line: the page's icon,
 * what the page is, how it stands where that is worth saying — a figure, a choice, an address — or
 * how many things are waiting in it, and a chevron.
 *
 * @param icon - The page's icon.
 * @param iconColour - What colour its icon is, where the thing it stands for has a colour of its
 *   own.
 * @param says - What the page is called.
 * @param detail - A quieter line under it, such as what a device is and when it was last used.
 * @param value - How it stands, in quieter words before the chevron.
 * @param count - How many things are waiting in the page, drawn as a pill before the chevron.
 * @param isDestructive - Whether it does something that cannot be taken back, such as signing out,
 *   rather than opening a page: drawn in red, with no chevron.
 * @param isBusy - Whether what it does is under way: a spinner in place of the chevron, and it
 *   cannot be pressed again until it is done.
 * @param isDisabled - Whether it cannot be pressed yet, such as before what it needs is filled in:
 *   drawn faded.
 * @param onPress - Told to open the page.
 */
const AnAccountRow = ({
  icon,
  iconColour,
  says,
  detail,
  value,
  count,
  isDestructive = false,
  isBusy = false,
  isDisabled = false,
  onPress,
}: AnAccountRowProps) => {
  const colours = useTheColours();
  const ink = isDestructive ? colours.danger : colours.text;

  return (
    <Button tone="bare" label={says} isDisabled={isDisabled || isBusy} onPress={onPress}>
      <View style={[styles.row, isDisabled && styles.heldOff]}>
        <View style={styles.icon}>
          <Icon of={icon} colour={iconColour ?? ink} size={ICON} />
        </View>

        <View style={styles.said}>
          <Words size="lead" lines={1} {...(isDestructive ? { tone: "danger" } : {})}>
            {says}
          </Words>
          {detail === undefined ? null : (
            <Words size="small" tone="muted" lines={1}>
              {detail}
            </Words>
          )}
        </View>

        {value === undefined ? null : (
          <View style={styles.value}>
            <Words tone="muted" lines={1}>
              {value}
            </Words>
          </View>
        )}

        {count === undefined || count === 0 ? null : (
          <View style={[styles.count, { backgroundColor: colours.danger }]}>
            <Words size="small" tone="onArtwork">
              {count.toString()}
            </Words>
          </View>
        )}

        {isBusy ? (
          <ASpinner colour={colours.textMuted} size={CHEVRON} />
        ) : isDestructive ? null : (
          <Icon of={ChevronRight} colour={colours.textMuted} size={CHEVRON} />
        )}
      </View>
    </Button>
  );
};

AnAccountRow.displayName = "AnAccountRow";

export { AnAccountRow };
