import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";
import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { FormattedBytes } from "@ValenceScreens/components/FormattedBytes/FormattedBytes";
import type { NetworkInfoProps } from "@ValenceScreens/components/AdminArea/components/NetworkInfo/NetworkInfo.types";
import { t } from "@ValenceI18n/t";

/**
 * What the network is moving: coming in, going out, how much of what goes out is Valence streaming to
 * viewers and how much is everything else, with "—" for any figure that could not be read.
 *
 * @param network - The machine's speeds in and out, where its counters could be read.
 * @param streamedBytesPerSecond - How fast Valence is sending viewers what they watch, hear or keep.
 */
const NetworkInfo = ({ network, streamedBytesPerSecond }: NetworkInfoProps) => (
  <>
    <ListFact label={t("screens.adminArea.networkFigure.comingIn")}>
      {network === null ? (
        "—"
      ) : (
        <FormattedBytes bytes={network.receivedBytesPerSecond} suffix="/s" />
      )}
    </ListFact>

    <ListFact label={t("screens.adminArea.networkFigure.goingOut")}>
      {network === null ? "—" : <FormattedBytes bytes={network.sentBytesPerSecond} suffix="/s" />}
    </ListFact>

    <ListFact label={t("screens.adminArea.networkFigure.streamingToViewers")}>
      {streamedBytesPerSecond === null ? (
        "—"
      ) : (
        <FormattedBytes bytes={streamedBytesPerSecond} suffix="/s" />
      )}
    </ListFact>

    <ListFact label={t("screens.adminArea.networkFigure.everythingElseGoingOut")}>
      {network === null || streamedBytesPerSecond === null ? (
        "—"
      ) : (
        <FormattedBytes
          bytes={Math.max(0, network.sentBytesPerSecond - streamedBytesPerSecond)}
          suffix="/s"
        />
      )}
    </ListFact>

    {network === null ? (
      <ListNote>{t("screens.adminArea.networkFigure.countersCouldNotBeRead")}</ListNote>
    ) : null}
  </>
);

NetworkInfo.displayName = "NetworkInfo";

export { NetworkInfo };
