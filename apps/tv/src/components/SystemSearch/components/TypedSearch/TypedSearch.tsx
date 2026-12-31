import { StyleSheet, View } from "react-native";
import { TextField } from "@ValenceTv/components/TextField/TextField";
import { tokens } from "@ValenceTv/theme/tokens";
import type { SystemSearchProps } from "@ValenceTv/components/SystemSearch/SystemSearch.types";

/**
 * Search where the television has no search screen of its own for an app to put its results in, as
 * on Android TV: a search box across the top — pressing it brings up the television's keyboard, with
 * its voice typing — and the results beneath, measured for however much room they are left. As on
 * tvOS, opening search leaves the remote where it was, on the bar, until somebody presses down into
 * the box.
 *
 * @param placeholder - What the search box says while empty.
 * @param onChangeText - Told what has been typed, each time it changes.
 * @param onResultsLayout - Told how much room the results have.
 * @param chosen - Words picked from elsewhere, which the box starts again holding.
 * @param onSubmit - Told the keyboard's done button was pressed.
 * @param children - The results.
 */
const TypedSearch = ({
  placeholder,
  onChangeText,
  onResultsLayout,
  chosen = null,
  onSubmit,
  children,
}: Omit<SystemSearchProps, "upTo">) => (
  <View style={styles.page}>
    <View style={styles.box}>
      <TextField
        key={chosen?.at ?? 0}
        label={placeholder}
        value={chosen?.words ?? ""}
        placeholder={placeholder}
        onChange={onChangeText}
        onSubmit={() => {
          onSubmit?.();
        }}
      />
    </View>

    <View
      testID="search-results"
      style={styles.page}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;

        onResultsLayout({ width, height });
      }}
    >
      {children}
    </View>
  </View>
);

const styles = StyleSheet.create({
  page: { flex: 1 },
  box: { paddingHorizontal: tokens.space.edge, paddingTop: tokens.space.edge },
});

TypedSearch.displayName = "TypedSearch";

export { TypedSearch };
