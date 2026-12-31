import { Words } from "@ValenceMobile/components/Words/Words";
import { ARequest } from "@ValenceMobile/components/TheSearch/components/ARequest/ARequest";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { useAsked } from "@ValenceMobile/hooks/useAsked";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AskedProps } from "@ValenceMobile/components/TheSearch/components/Asked/Asked.types";
import { t } from "@ValenceI18n/t";

/**
 * Everything asked for — films, programmes, music and books — newest first, each on a card saying
 * where it has got to and with the faces of whoever asked for it.
 *
 * @param onAsk - Told which one somebody wants to see.
 */
const Asked = ({ onAsk }: AskedProps) => {
  const asked = useAsked();
  const colours = useTheColours();

  if (asked.isPending) {
    return <ASpinner colour={colours.textMuted} />;
  }

  if (asked.isError) {
    return <Words tone="danger">{t("common.thoseCouldNotBeRead")}</Words>;
  }

  if (asked.mine.length === 0) {
    return <Words tone="muted">{t("phone.theSearch.asked.nothingAskedForYet")}</Words>;
  }

  return asked.mine.map((request) => (
    <ARequest
      key={request.id}
      request={request}
      progress={asked.progress}
      me={asked.me}
      faces={asked.faces}
      onAsk={onAsk}
    />
  ));
};

Asked.displayName = "Asked";

export { Asked };
