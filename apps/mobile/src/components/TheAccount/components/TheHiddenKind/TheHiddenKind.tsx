import { Eye } from "@keyline-icons/react-native";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import { hiddenByKind } from "@ValenceClient/library/hiddenByKind";
import { useHidden } from "@ValenceClient/library/useHidden";
import { useWatchingProfile } from "@ValenceClient/profiles/useWatchingProfile";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { t } from "@ValenceI18n/t";
import type { TheHiddenKindProps } from "@ValenceMobile/components/TheAccount/components/TheHiddenKind/TheHiddenKind.types";

const styles = StyleSheet.create({
  bringBack: { padding: 6 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  words: { flex: 1, gap: 2 },
});

/**
 * The titles of one kind of media this viewer has hidden one by one, most recently hidden first,
 * each with when it was hidden and a way to bring it back.
 *
 * @param kind - Which kind.
 */
const TheHiddenKind = ({ kind }: TheHiddenKindProps) => {
  const colours = useTheColours();
  const hiding = useHidden(useWatchingProfile());
  const listed = useQuery(libraryQueries.all()).data ?? [];
  const titles =
    hiddenByKind(listed, hiding.entries).find((one) => one.kind === kind)?.hidden ?? [];

  return (
    <AGroup>
      {titles.length === 0 ? (
        <View style={styles.row}>
          <Words tone="muted">{t("phone.theAccount.theHidden.nothingHidden")}</Words>
        </View>
      ) : (
        titles.map((entry) => {
          const hidden = saidWhen(entry.hiddenAt);

          return (
            <View key={`${entry.kind}:${entry.subjectId}`} style={styles.row}>
              <View style={styles.words}>
                <Words lines={2}>{entry.title}</Words>
                {hidden === null ? null : (
                  <Words size="small" tone="muted">
                    {t("common.hiddenHiddenAt", { hiddenAt: hidden })}
                  </Words>
                )}
              </View>

              <Button
                tone="bare"
                label={t("common.bringTitleBack", { title: entry.title })}
                onPress={() => {
                  hiding.show({ kind: entry.kind, subjectId: entry.subjectId });
                }}
              >
                <View style={styles.bringBack}>
                  <Icon of={Eye} size={18} colour={colours.textMuted} />
                </View>
              </Button>
            </View>
          );
        })
      )}
    </AGroup>
  );
};

TheHiddenKind.displayName = "TheHiddenKind";

export { TheHiddenKind };
