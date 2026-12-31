import { StyleSheet, View } from "react-native";
import { ListFilter } from "@keyline-icons/react-native";
import { AMenu } from "@ValenceMobile/components/AMenu/AMenu";
import { Button } from "@ValenceMobile/components/Button/Button";
import type { AWhoAskedMenuProps } from "@ValenceMobile/components/TheRequests/components/AWhoAskedMenu/AWhoAskedMenu.types";
import { t } from "@ValenceI18n/t";

const EVERYONE = "everyone";

const styles = StyleSheet.create({ filter: { alignItems: "center" } });

/**
 * A pill saying whose requests are shown, dropping the phone's own menu of everybody who asked for
 * anything, each with their face, to narrow the list to one of them or show everyone's again. It
 * is left out where only one person has asked for things.
 *
 * @param people - Everybody who asked, by who they are, with their names and faces.
 * @param chosen - Whose requests are shown, or nobody for everyone's.
 * @param onChoose - Told whose to show, or nobody for everyone's.
 */
const AWhoAskedMenu = ({ people, chosen, onChoose }: AWhoAskedMenuProps) =>
  people.length < 2 ? null : (
    <View style={styles.filter}>
      <AMenu
        label={t("phone.theRequests.showRequestsFrom")}
        title={t("phone.theRequests.showRequestsFrom")}
        items={[
          {
            id: EVERYONE,
            label: t("common.everyone"),
            symbol: "person.2",
            isChosen: chosen === null,
            onChoose: () => {
              onChoose(null);
            },
          },
          ...people.map(([id, { name, face }], at) => ({
            id,
            label: name,
            symbol: "person.crop.circle" as const,
            ...(face === null ? {} : { picture: face }),
            isChosen: chosen?.[0] === id,
            startsAGroup: at === 0,
            onChoose: () => {
              onChoose(id);
            },
          })),
        ]}
      >
        <Button tone="ghost" icon={ListFilter}>
          {chosen === null ? t("common.everyone") : chosen[1].name}
        </Button>
      </AMenu>
    </View>
  );

AWhoAskedMenu.displayName = "AWhoAskedMenu";

export { AWhoAskedMenu };
