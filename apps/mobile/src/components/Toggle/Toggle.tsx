import { Switch, View } from "react-native";
import type { ToggleProps } from "@ValenceMobile/components/Toggle/Toggle.types";

/**
 * A switch, and the only place one is drawn, in the system's own colours, sitting where the row
 * around it puts it.
 *
 * @param label - What it turns on, for somebody who cannot see it.
 * @param isOn - Whether it is.
 * @param onToggle - Told what it was turned to.
 * @param isDisabled - Whether it can be touched.
 */
const Toggle = ({ label, isOn, onToggle, isDisabled = false }: ToggleProps) => (
  <View>
    <Switch
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      value={isOn}
      onValueChange={onToggle}
      disabled={isDisabled}
    />
  </View>
);

Toggle.displayName = "Toggle";

export { Toggle };
