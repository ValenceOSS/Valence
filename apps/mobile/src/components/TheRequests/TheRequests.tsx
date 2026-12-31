import { ACardHead } from "@ValenceMobile/components/ACardHead/ACardHead";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { ARequest } from "@ValenceMobile/components/TheSearch/components/ARequest/ARequest";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useAskedBy } from "@ValenceMobile/hooks/useAskedBy";
import { AWhoAskedMenu } from "@ValenceMobile/components/TheRequests/components/AWhoAskedMenu/AWhoAskedMenu";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheRequestsProps } from "@ValenceMobile/components/TheRequests/TheRequests.types";
import { t } from "@ValenceI18n/t";

const APART = 10;

/**
 * Everything this household has asked for, as a card page: its name lit from behind, then each
 * request on a card saying where it has got to, drawn only as it scrolls into view so a long run of
 * them opens at once. Where more than one person has asked for things, a menu under the name
 * narrows the list to what one of them asked for.
 *
 * @param onAsk - Told which one somebody wants to see.
 * @param onBack - Told somebody is done with it.
 */
const TheRequests = ({ onAsk, onBack }: TheRequestsProps) => {
  const { asked, people, chosen, shown, choose } = useAskedBy();
  const colours = useTheColours();

  return (
    <Screen
      scrolls
      title={t("common.requests")}
      onBack={onBack}
      rows={{
        count: shown.length,
        apart: APART,
        keyOf: (at) => shown[at]?.id ?? at.toString(),
        draw: (at) => {
          const request = shown[at];

          return request === undefined ? null : (
            <ARequest
              request={request}
              progress={asked.progress}
              me={asked.me}
              faces={asked.faces}
              onAsk={onAsk}
            />
          );
        },
      }}
    >
      <ACardHead title={t("common.requests")} />
      <AWhoAskedMenu people={people} chosen={chosen} onChoose={choose} />
      {asked.isPending ? (
        <ASpinner colour={colours.textMuted} />
      ) : asked.isError ? (
        <Words tone="danger">{t("common.thoseCouldNotBeRead")}</Words>
      ) : asked.mine.length === 0 ? (
        <Words tone="muted">{t("phone.theSearch.asked.nothingAskedForYet")}</Words>
      ) : null}
    </Screen>
  );
};

TheRequests.displayName = "TheRequests";

export { TheRequests };
