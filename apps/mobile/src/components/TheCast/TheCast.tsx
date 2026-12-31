import { User } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { canOpenPerson } from "@ValenceContracts/schemas/Person";
import { AShelf } from "@ValenceMobile/components/AShelf/AShelf";
import { POSTER_WIDTH } from "@ValenceMobile/components/APoster/POSTER_WIDTH";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheCastProps } from "@ValenceMobile/components/TheCast/TheCast.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  face: {
    alignItems: "center",
    aspectRatio: 2 / 3,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    overflow: "hidden",
  },
  photo: { height: "100%", width: "100%" },
  said: { alignItems: "center", gap: 2 },
  whole: { gap: 10 },
});

/**
 * Who is in it, as the web's row draws them: a portrait each, taller than it is wide, with the
 * performer's name and the part under it, opening the page about anybody the catalogue knows. A
 * performer nobody has a photograph of keeps their place with a figure in it.
 *
 * @param cast - Who is in it, and as whom.
 * @param onLookAtPerson - Told whose page to open.
 */
const TheCast = ({ cast, onLookAtPerson }: TheCastProps) => {
  const colours = useTheColours();
  const wide = { width: POSTER_WIDTH };

  if (cast.length === 0) {
    return null;
  }

  return (
    <AShelf title={t("common.cast")}>
      {cast.map((member) => {
        const face = (
          <View style={[styles.whole, wide]}>
            <View
              style={[
                styles.face,
                wide,
                { backgroundColor: colours.surfaceRaised, borderColor: colours.border },
              ]}
            >
              {member.imageUrl === null ? (
                <Icon of={User} size={36} colour={colours.textMuted} />
              ) : (
                <ARemotePicture style={styles.photo} uri={member.imageUrl} />
              )}
            </View>
            <View style={styles.said}>
              <Words size="small" lines={2} isCentred>
                {member.name}
              </Words>
              <Words size="small" tone="muted" lines={2} isCentred>
                {member.role}
              </Words>
            </View>
          </View>
        );
        const { personId } = member;

        return canOpenPerson(personId) ? (
          <Button
            key={`${member.name}:${member.role}`}
            tone="bare"
            label={member.name}
            onPress={() => {
              onLookAtPerson(personId);
            }}
          >
            {face}
          </Button>
        ) : (
          <View key={`${member.name}:${member.role}`}>{face}</View>
        );
      })}
    </AShelf>
  );
};

TheCast.displayName = "TheCast";

export { TheCast };
