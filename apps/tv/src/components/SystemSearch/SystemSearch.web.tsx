import { TypedSearch } from "@ValenceTv/components/SystemSearch/components/TypedSearch/TypedSearch";
import type { SystemSearchProps } from "@ValenceTv/components/SystemSearch/SystemSearch.types";

/**
 * Search for a television's browser, which has no system search screen: a field typed into with
 * the television's own keyboard, above the results.
 *
 * @param placeholder - What the field says while empty.
 * @param onChangeText - Told what has been typed.
 * @param onResultsLayout - Told how much room the results have.
 * @param chosen - Words picked from elsewhere to be put in the field.
 * @param onSubmit - Told the keyboard's done button was pressed.
 * @param children - The results.
 */
const SystemSearch = ({
  placeholder,
  onChangeText,
  onResultsLayout,
  chosen = null,
  onSubmit,
  children,
}: SystemSearchProps) => (
  <TypedSearch
    placeholder={placeholder}
    onChangeText={onChangeText}
    onResultsLayout={onResultsLayout}
    chosen={chosen}
    {...(onSubmit === undefined ? {} : { onSubmit })}
  >
    {children}
  </TypedSearch>
);

SystemSearch.displayName = "SystemSearch";

export { SystemSearch };
