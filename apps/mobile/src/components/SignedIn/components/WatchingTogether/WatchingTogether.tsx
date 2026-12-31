import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStayWithTheParty } from "@ValenceClient/party/useStayWithTheParty";
import { useWhereToBegin } from "@ValenceClient/party/useWhereToBegin";
import { usePreRoll } from "@ValenceClient/playback/usePreRoll";
import { APreRoll } from "@ValenceMobile/components/APreRoll/APreRoll";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { Watching } from "@ValenceMobile/components/Watching/Watching";
import { PLAYER_LOOK } from "@ValenceMobile/components/Watching/PLAYER_LOOK";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { WatchingTogetherProps } from "@ValenceMobile/components/SignedIn/components/WatchingTogether/WatchingTogether.types";
import { t } from "@ValenceI18n/t";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";

const styles = StyleSheet.create({
  asking: { alignItems: "center", backgroundColor: "#000000", flex: 1, justifyContent: "center" },
});

/**
 * The player, for somebody who may be arriving into a watch party: the party they were invited to
 * is joined, and the film is held back a moment until the room says where it is, so it opens where
 * everybody else has got to rather than where this account last left it. Stopping watching leaves
 * the party, as closing the web's player does, including one still being joined. The party moving
 * on to another title, such as the next episode, takes this viewer with it, and this viewer moving
 * on to a title the party is not watching leaves it. A pre-roll clip plays first where the server has one, before
 * the title this was opened on, from the beginning and outside a watch party.
 *
 * @param watchParty - The party this phone holds.
 * @param invitedTo - The party they were invited to, or nothing.
 * @param mediaId - What to watch.
 * @param startSeconds - Where this account had got to, used outside a party.
 * @param onDone - Told they have stopped watching.
 * @param onLookAtPerson - Told whose page to open, once they have left the film for it.
 * @param onAlbum - Told which album to open, once they have left the film for it.
 * @param onPartyMovesTo - Told the party has moved on to another title, to watch it with them.
 */
const WatchingTogether = ({
  watchParty,
  invitedTo,
  mediaId,
  startSeconds = 0,
  onDone,
  onPartyMovesTo,
  onLookAtPerson,
  onAlbum,
  ...rest
}: WatchingTogetherProps) => {
  const colours = useTheColours();
  const partyMediaId = watchParty.party?.kind === "watch" ? watchParty.party.mediaId : null;

  useStayWithTheParty({ watchParty, invitedTo, mediaId, onMovedTo: onPartyMovesTo });

  const beginning = useWhereToBegin({
    watchParty,
    invitedTo,
    mediaId,
    resumeSeconds: startSeconds,
    isReady: true,
  });
  const [openedOn] = useState(mediaId);
  const preRoll = usePreRoll(
    mediaId,
    beginning.kind !== "wait" &&
      beginning.atSeconds === 0 &&
      invitedTo === null &&
      partyMediaId === null
      ? mediaId === openedOn
        ? "start"
        : "between"
      : null,
  );
  const leaveTheParty = () => {
    if (invitedTo !== null || watchParty.party?.kind === "watch") {
      watchParty.leave();
    }
  };
  const stop = () => {
    leaveTheParty();
    onDone();
  };

  if (beginning.kind === "wait") {
    return (
      <Screen centres onBack={stop}>
        <ASpinner colour={colours.textMuted} />
        <Words tone="muted">{t("common.joiningTheWatchParty")}</Words>
      </Screen>
    );
  }

  if (preRoll.kind === "asking") {
    return (
      <View style={styles.asking}>
        <ASpinner colour="#ffffff" size={PLAYER_LOOK.middle} />
      </View>
    );
  }

  if (preRoll.kind === "clip") {
    return (
      <APreRoll
        key={preRoll.address}
        address={preRoll.address}
        isSkippable={preRoll.isSkippable}
        onDone={preRoll.onDone}
      />
    );
  }

  return (
    <Watching
      {...rest}
      mediaId={mediaId}
      startSeconds={beginning.atSeconds}
      onDone={stop}
      {...(onLookAtPerson === undefined
        ? {}
        : {
            onLookAtPerson: (personId: number) => {
              leaveTheParty();
              onLookAtPerson(personId);
            },
          })}
      {...(onAlbum === undefined
        ? {}
        : {
            onAlbum: (albumId: string) => {
              leaveTheParty();
              onAlbum(albumId);
            },
          })}
      watchParty={watchParty}
    />
  );
};

WatchingTogether.displayName = "WatchingTogether";

export { WatchingTogether };
