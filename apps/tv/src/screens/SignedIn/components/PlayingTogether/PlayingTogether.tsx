import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { mayMoveTheParty } from "@ValenceClient/party/mayMoveTheParty";
import { useStayWithTheParty } from "@ValenceClient/party/useStayWithTheParty";
import { useWhereToBegin } from "@ValenceClient/party/useWhereToBegin";
import { usePreRoll } from "@ValenceClient/playback/usePreRoll";
import { PreRollClip } from "@ValenceTv/components/PreRollClip/PreRollClip";
import { useMenuButton } from "@ValenceTv/navigation/useMenuButton";
import { Player } from "@ValenceTv/screens/Player/Player";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { PlayingTogetherProps } from "@ValenceTv/screens/SignedIn/components/PlayingTogether/PlayingTogether.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

/**
 * The player, for somebody who may be arriving into a watch party: the party they were invited to
 * is joined, and the film is held back a moment until the room says where it is, so it opens where
 * everybody else has got to rather than where this account last left it. Leaving the film leaves
 * the party, as closing the web's player does, including one still being joined. The party moving
 * on to another title, such as the next episode, takes this viewer with it, and this viewer moving
 * on to a title the party is not watching leaves it. In a watch party, following on to another
 * episode moves the whole party there, for whoever may, and is not offered to anybody else. A
 * pre-roll clip plays first where the server has one, before
 * a title chosen rather than one that followed on, from the beginning and outside a watch party.
 *
 * @param watchParty - The party this television holds.
 * @param invitedTo - The party they were invited to, or nothing.
 * @param mediaId - What to play.
 * @param startSeconds - Where this account had got to, used outside a party.
 * @param onLeave - Told they have left the film.
 * @param onNext - Told to play the next episode outside a watch party.
 * @param onOpenPerson - Told whose page to open, once any party has been left for it.
 * @param onOpenAlbum - Told which album to open, once any party has been left for it.
 * @param onPartyMovesTo - Told the party has moved on to another title, to watch it with them.
 */
const PlayingTogether = ({
  watchParty,
  invitedTo,
  mediaId,
  startSeconds,
  onLeave,
  onNext,
  onPartyMovesTo,
  onOpenPerson,
  onOpenAlbum,
  ...rest
}: PlayingTogetherProps) => {
  const filmParty = watchParty.party?.kind === "watch" ? watchParty.party : null;
  const partyMediaId = filmParty?.mediaId ?? null;

  useStayWithTheParty({ watchParty, invitedTo, mediaId, onMovedTo: onPartyMovesTo });

  const moveOn =
    filmParty === null
      ? onNext
      : mayMoveTheParty(filmParty, watchParty.meConnectionId)
        ? (episode: { id: string }) => {
            watchParty.send({ kind: "changeWhatIsPlaying", mediaId: episode.id });
          }
        : undefined;

  const beginning = useWhereToBegin({
    watchParty,
    invitedTo,
    mediaId,
    resumeSeconds: startSeconds,
    isReady: true,
  });
  const preRoll = usePreRoll(
    mediaId,
    beginning.kind !== "wait" &&
      beginning.atSeconds === 0 &&
      invitedTo === null &&
      partyMediaId === null
      ? rest.carriedOn === 0
        ? "start"
        : "between"
      : null,
  );
  const leaveTheParty = () => {
    if (invitedTo !== null || watchParty.party?.kind === "watch") {
      watchParty.leave();
    }
  };
  const leave = () => {
    leaveTheParty();
    onLeave();
  };

  useMenuButton(beginning.kind === "wait" ? leave : null, true);

  if (beginning.kind === "wait") {
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" color={tokens.colours.text} />
        <Text style={styles.words}>{t("common.joiningTheWatchParty")}</Text>
      </View>
    );
  }

  if (preRoll.kind === "asking") {
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" color={tokens.colours.text} />
      </View>
    );
  }

  if (preRoll.kind === "clip") {
    return (
      <PreRollClip
        key={preRoll.address}
        address={preRoll.address}
        isSkippable={preRoll.isSkippable}
        onDone={preRoll.onDone}
      />
    );
  }

  return (
    <Player
      {...rest}
      mediaId={mediaId}
      startSeconds={beginning.atSeconds}
      onLeave={leave}
      {...(onOpenPerson === undefined
        ? {}
        : {
            onOpenPerson: (personId: number, atSeconds: number) => {
              leaveTheParty();
              onOpenPerson(personId, atSeconds);
            },
          })}
      {...(onOpenAlbum === undefined
        ? {}
        : {
            onOpenAlbum: (albumId: string, atSeconds: number) => {
              leaveTheParty();
              onOpenAlbum(albumId, atSeconds);
            },
          })}
      {...(moveOn === undefined ? {} : { onNext: moveOn })}
      watchParty={watchParty}
    />
  );
};

PlayingTogether.displayName = "PlayingTogether";

const styles = StyleSheet.create({
  waiting: { flex: 1, alignItems: "center", justifyContent: "center", gap: tokens.space.md },
  words: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
});

export { PlayingTogether };
