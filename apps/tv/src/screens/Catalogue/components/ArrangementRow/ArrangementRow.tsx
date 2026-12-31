import { StyleSheet, View } from "react-native";
import { Check } from "@keyline-icons/react-native/fill";
import { BrowseOrderSchema } from "@ValenceClient/library/BrowseOrder";
import { nameBrowseOrder } from "@ValenceClient/library/nameBrowseOrder";
import { Button } from "@ValenceTv/components/Button/Button";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ArrangementRowProps } from "@ValenceTv/screens/Catalogue/components/ArrangementRow/ArrangementRow.types";
import { t } from "@ValenceI18n/t";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { rowsRememberTheirPlace } from "@ValenceTv/focus/rowsRememberTheirPlace";

/**
 * The web's order, its filters and its choice to leave out what has been watched, as a row of pills
 * above a wall of posters: one for each order, the chosen one white, one that opens the filters, lit
 * while any is set, and one that leaves out what has been watched while it is on. It catches the remote across the whole width, so Up reaches it from any
 * poster on the top row.
 *
 * @param arrangement - The order chosen, and whether what has been watched is left out.
 * @param onArrange - Told the arrangement chosen now.
 * @param onFocus - Told when the remote lands on any of its pills.
 * @param isFiltered - Whether any filter narrows the wall, which lights its pill.
 * @param onFilters - Told to open the filters.
 * @param where - Which server's titles are shown and how to choose another, where any come from a
 *   linked server.
 */
const ArrangementRow = ({
  arrangement,
  onArrange,
  onFocus,
  isFiltered,
  onFilters,
  where,
}: ArrangementRowProps) => (
  <FocusGuide isRemembering={rowsRememberTheirPlace} style={styles.row}>
    <View style={styles.orders}>
      {BrowseOrderSchema.options.map((order) => (
        <Button
          key={order}
          label={nameBrowseOrder(order)}
          variant={arrangement.order === order ? "primary" : "soft"}
          size="md"
          isPill
          onFocus={onFocus}
          onPress={() => {
            onArrange({ ...arrangement, order });
          }}
        />
      ))}
    </View>

    <View style={styles.orders}>
      {where === undefined ? null : (
        <Button
          label={where.label}
          variant="soft"
          size="md"
          isPill
          onFocus={onFocus}
          onPress={where.onPress}
        />
      )}

      <Button
        label={t("common.filters")}
        variant={isFiltered ? "primary" : "soft"}
        size="md"
        isPill
        {...(isFiltered ? { icon: Check } : {})}
        onFocus={onFocus}
        onPress={onFilters}
      />

      <Button
        label={t("common.onlyWhatYouHaveNotWatched")}
        variant={arrangement.isHidingWatched ? "primary" : "soft"}
        size="md"
        isPill
        {...(arrangement.isHidingWatched ? { icon: Check } : {})}
        onFocus={onFocus}
        onPress={() => {
          onArrange({ ...arrangement, isHidingWatched: !arrangement.isHidingWatched });
        }}
      />
    </View>
  </FocusGuide>
);

ArrangementRow.displayName = "ArrangementRow";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.space.md,
    marginBottom: tokens.space.sm,
  },
  orders: { flexDirection: "row", gap: tokens.space.sm },
});

export { ArrangementRow };
