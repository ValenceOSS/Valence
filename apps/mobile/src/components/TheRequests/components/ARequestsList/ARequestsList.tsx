import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { Button } from "@ValenceMobile/components/Button/Button";
import { ARequest } from "@ValenceMobile/components/TheSearch/components/ARequest/ARequest";
import { AWhoAskedMenu } from "@ValenceMobile/components/TheRequests/components/AWhoAskedMenu/AWhoAskedMenu";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useAskedBy } from "@ValenceMobile/hooks/useAskedBy";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ARequestsListProps } from "@ValenceMobile/components/TheRequests/components/ARequestsList/ARequestsList.types";
import { t } from "@ValenceI18n/t";

const A_PAGE = 30;

const styles = StyleSheet.create({ list: { gap: 10 } });

/**
 * Everything this household has asked for, to draw inside a page that scrolls by itself: the menu of
 * who asked, then a page of requests at a time, each on a card saying where it has got to, with a
 * way to show more, so a long run of them opens at once.
 *
 * @param onAsk - Told which one somebody wants to see.
 */
const ARequestsList = ({ onAsk }: ARequestsListProps) => {
  const { asked, people, chosen, shown, choose } = useAskedBy();
  const colours = useTheColours();
  const [howMany, setHowMany] = useState(A_PAGE);

  return (
    <>
      <AWhoAskedMenu
        people={people}
        chosen={chosen}
        onChoose={(who) => {
          setHowMany(A_PAGE);
          choose(who);
        }}
      />

      {asked.isPending ? (
        <ASpinner colour={colours.textMuted} />
      ) : asked.isError ? (
        <Words tone="danger">{t("common.thoseCouldNotBeRead")}</Words>
      ) : asked.mine.length === 0 ? (
        <Words tone="muted">{t("phone.theSearch.asked.nothingAskedForYet")}</Words>
      ) : (
        <View style={styles.list}>
          {shown.slice(0, howMany).map((request) => (
            <ARequest
              key={request.id}
              request={request}
              progress={asked.progress}
              me={asked.me}
              faces={asked.faces}
              onAsk={onAsk}
            />
          ))}
        </View>
      )}

      {shown.length > howMany ? (
        <Button
          tone="quiet"
          onPress={() => {
            setHowMany((was) => was + A_PAGE);
          }}
        >
          {t("common.showMore")}
        </Button>
      ) : null}
    </>
  );
};

ARequestsList.displayName = "ARequestsList";

export { ARequestsList };
