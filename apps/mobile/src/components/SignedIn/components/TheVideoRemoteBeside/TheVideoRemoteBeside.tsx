import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { AVideoRemoteBar } from "@ValenceMobile/components/AVideoRemoteBar/AVideoRemoteBar";
import type { TheVideoRemoteBesideProps } from "@ValenceMobile/components/SignedIn/components/TheVideoRemoteBeside/TheVideoRemoteBeside.types";

const styles = StyleSheet.create({
  place: { position: "absolute" },
});

/**
 * The strip of a television's remote beside the tabs, where the screen is wide enough for a player
 * either side of them: across the tabs from the music or book playing, as wide as it is and level
 * with the tabs, so the two never take each other's place.
 *
 * @param beside - Where a player sits beside the tabs, which this mirrors.
 * @param onOpen - Told to open the whole remote.
 */
const TheVideoRemoteBeside = ({ beside, onOpen }: TheVideoRemoteBesideProps) => {
  const { width } = useWindowDimensions();
  const [high, setHigh] = useState(0);

  return (
    <View
      pointerEvents="box-none"
      onLayout={(event) => {
        setHigh(event.nativeEvent.layout.height);
      }}
      style={[
        styles.place,
        {
          bottom: beside.middle - high / 2,
          left: width - beside.playerFrom - beside.playerWide,
          width: beside.playerWide,
        },
      ]}
    >
      <AVideoRemoteBar onOpen={onOpen} isBeside />
    </View>
  );
};

TheVideoRemoteBeside.displayName = "TheVideoRemoteBeside";

export { TheVideoRemoteBeside };
