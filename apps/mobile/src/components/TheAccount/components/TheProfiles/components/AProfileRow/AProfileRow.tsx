import { StyleSheet, View } from "react-native";
import { ChevronRight } from "@keyline-icons/react-native";
import { marksOf } from "@ValenceClient/profiles/marksOf";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { AFaceMarks } from "@ValenceMobile/components/AFaceMarks/AFaceMarks";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AProfileRowProps } from "@ValenceMobile/components/TheAccount/components/TheProfiles/components/AProfileRow/AProfileRow.types";
import { t } from "@ValenceI18n/t";

const FACE = 52;

const styles = StyleSheet.create({
  face: { borderRadius: FACE / 2, height: FACE, overflow: "hidden", width: FACE },
  marked: { height: FACE, width: FACE },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 76,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  said: { flex: 1, gap: 2 },
});

/**
 * One of the account's profiles in the owner's list of them: its face, marked as the web marks one
 * (a pram for a child, a lock for a PIN, a struck-through one where it needs one), its name, and
 * what it is said quietly beneath, as the web's list says it, or that it needs a PIN before it can
 * be chosen.
 *
 * @param profile - The profile.
 * @param onPress - Told to open it.
 */
const AProfileRow = ({ profile, onPress }: AProfileRowProps) => {
  const colours = useTheColours();
  const marks = [
    ...marksOf(profile),
    ...(profile.needsAPin === true ? [t("screens.profileFace.pinSetupRequired")] : []),
  ];

  return (
    <Button tone="bare" label={profile.name} onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.marked}>
          <View style={styles.face}>
            <AFace profile={profile} side={FACE} isUnmarked />
          </View>
          <AFaceMarks profile={profile} side={FACE} showsPin />
        </View>

        <View style={styles.said}>
          <Words size="lead" lines={1}>
            {profile.name}
          </Words>
          <Words size="small" tone="muted" lines={1}>
            {marks.join(" · ")}
          </Words>
        </View>

        <Icon of={ChevronRight} colour={colours.textMuted} size={18} />
      </View>
    </Button>
  );
};

AProfileRow.displayName = "AProfileRow";

export { AProfileRow };
