import { Smartphone } from "@keyline-icons/react-native";
import { CornerCard } from "@ValenceTv/components/CornerCard/CornerCard";
import type { StartedFromProps } from "@ValenceTv/screens/Player/components/StartedFrom/StartedFrom.types";
import { t } from "@ValenceI18n/t";

/**
 * Which device started the film here, on a dark card in the top right corner, level with the
 * player's title, as the film begins, so the room knows a phone put it on.
 *
 * @param label - The device's own name, such as Dan's iPhone.
 */
const StartedFrom = ({ label }: StartedFromProps) => (
  <CornerCard icon={Smartphone} says={t("tv.player.startedFromLabel", { label })} />
);

StartedFrom.displayName = "StartedFrom";

export { StartedFrom };
