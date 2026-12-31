import { Server } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { useThisAppIsTurnedOff } from "@ValenceClient/about/useThisAppIsTurnedOff";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { IfThisAppIsOnProps } from "@ValenceMobile/components/IfThisAppIsOn/IfThisAppIsOn.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  whole: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center", padding: 32 },
});

/**
 * The phone app, unless the server's administrator has turned it off, when it says so instead and
 * offers another server — Valence still works in a browser, which cannot be turned off.
 *
 * @param children - The app, for a server that lets it in.
 * @param onElsewhere - Told somebody wants a different server.
 */
const IfThisAppIsOn = ({ children, onElsewhere }: IfThisAppIsOnProps) => {
  const isTurnedOff = useThisAppIsTurnedOff();
  const colours = useTheColours();

  if (!isTurnedOff) {
    return children;
  }

  return (
    <View style={[styles.whole, { backgroundColor: colours.surface }]}>
      <Words size="title" isCentred>
        {t("common.thisAppIsTurnedOffHere")}
      </Words>
      <Words tone="muted" isCentred>
        {t("common.whoeverRunsThisServerHasTurned")}
      </Words>
      <Button tone="quiet" icon={Server} onPress={onElsewhere}>
        {t("common.changeServerButton")}
      </Button>
    </View>
  );
};

IfThisAppIsOn.displayName = "IfThisAppIsOn";

export { IfThisAppIsOn };
