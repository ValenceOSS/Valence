import { startTransition, useEffect, useRef, useState } from "react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { AskForThePassword } from "@ValenceMobile/components/AskForThePassword/AskForThePassword";
import { SignedIn } from "@ValenceMobile/components/SignedIn/SignedIn";
import { TheWayIn } from "@ValenceMobile/components/TheWayIn/TheWayIn";
import { TheDownloads } from "@ValenceMobile/components/TheDownloads/TheDownloads";
import { TheListeningPlayer } from "@ValenceMobile/components/TheListeningPlayer/TheListeningPlayer";
import { TheMusicPlayer } from "@ValenceMobile/components/TheMusicPlayer/TheMusicPlayer";
import { Watching } from "@ValenceMobile/components/Watching/Watching";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { TheServerIsAway } from "@ValenceMobile/components/TheServerIsAway/TheServerIsAway";
import { useTheServer } from "@ValenceMobile/hooks/useTheServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheHouseholdProps } from "@ValenceMobile/components/TheHousehold/TheHousehold.types";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import { faceTag } from "@ValenceMobile/carrying/faceTag";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { AWayInLights } from "@ValenceMobile/components/AWayInLights/AWayInLights";

const styles = StyleSheet.create({
  whole: { flex: 1 },
});

/**
 * What this phone shows once it knows where its Valence is: the way in, or what is behind it.
 *
 * Which of the two is decided by asking the server rather than by remembering, so a session that
 * ended somewhere else — signed out on another device, expired, revoked by an administrator —
 * puts the wall of faces back rather than showing a screen that cannot load anything.
 *
 * Signing out says so to the cache at once rather than asking again, and throws away everything
 * that was asked while somebody was in once nothing is showing it, so nothing is asked again of a
 * session that has gone and the way in is read afresh.
 *
 * It keeps an eye on whether the server is answering at all, so that one which went quiet — while
 * somebody was signed in or before they could — picks everything up again once it is back, and
 * that while it is gone, what this phone keeps can still be watched. A server that is not
 * answering when the app opens is not waited on: asking who is signed in can hang for minutes
 * against a machine that is off, so once the server is known to be away the way in is shown,
 * saying it cannot be reached, rather than a screen that is only waiting.
 *
 * The lights behind the way in are kept lit here, under the wall and the password alike, so that
 * picking a face turns them to its colour slowly rather than cutting from one screen's lights to
 * the next. Each change of screen lifts the face and Valence's mark off the screen it leaves, in
 * the same moment, so they fly to their places on the next: a face picked on the wall to the
 * password and back, and on into the library or the profile picker once somebody is in. Between
 * the wall and the password the face is lifted the moment it is pressed, and the next screen
 * follows as soon as it is ready, so it is already on its way while that screen is drawn.
 *
 * @param onElsewhere - Told that somebody wants to point this phone at a different server.
 */
const TheHousehold = ({ onElsewhere }: TheHouseholdProps) => {
  const answers = useQueryClient();
  const session = useQuery(sessionQueries.who());
  const colours = useTheColours();
  const [picked, setPicked] = useState<ViewerProfile | null>(null);
  const [cameInAs, setCameInAs] = useState<ViewerProfile | null>(null);
  const [returning, setReturning] = useState<string | null>(null);
  const [wallAt, setWallAt] = useState(0);
  const [isOffline, setIsOffline] = useState(false);
  const [watchingHeld, setWatchingHeld] = useState<HeldFile | null>(null);
  const [hearingHeld, setHearingHeld] = useState<"music" | "book" | null>(null);
  const isSignedIn = session.data !== null && session.data !== undefined;
  const wasSignedIn = useRef(isSignedIn);

  const { isAway } = useTheServer(isSignedIn ? "besideTheSocket" : "here");

  useEffect(() => {
    if (wasSignedIn.current && !isSignedIn) {
      answers.removeQueries({ type: "inactive" });
      setCameInAs(null);
    }

    if (!wasSignedIn.current && isSignedIn) {
      setCameInAs(picked);
      setPicked(null);
      setReturning(null);
      setWallAt(0);
    }

    wasSignedIn.current = isSignedIn;
  }, [isSignedIn, answers, picked]);

  if (session.isPending && !isAway) {
    return (
      <Screen centres>
        <ASpinner />
      </Screen>
    );
  }

  if (isSignedIn) {
    return (
      <View style={[styles.whole, { backgroundColor: colours.surface }]}>
        <SignedIn
          litBy={cameInAs ?? picked}
          onOut={() => {
            answers.setQueryData(sessionQueries.who().queryKey, null);
          }}
          onElsewhere={onElsewhere}
        />
        <TheServerIsAway />
      </View>
    );
  }

  if (watchingHeld !== null) {
    return (
      <Watching
        key={watchingHeld.downloadId}
        mediaId={watchingHeld.mediaId}
        kept={watchingHeld}
        onDone={() => {
          setWatchingHeld(null);
        }}
      />
    );
  }

  if (isOffline && hearingHeld === "book") {
    return (
      <TheListeningPlayer
        onBack={() => {
          setHearingHeld(null);
        }}
      />
    );
  }

  if (isOffline && hearingHeld === "music") {
    return (
      <TheMusicPlayer
        onArtist={() => {}}
        onAlbum={() => {}}
        onBack={() => {
          setHearingHeld(null);
        }}
      />
    );
  }

  if (isOffline) {
    return (
      <TheDownloads
        onWatch={setWatchingHeld}
        onPlaying={setHearingHeld}
        onBack={() => {
          setIsOffline(false);
        }}
      />
    );
  }

  return (
    <View style={[styles.whole, { backgroundColor: colours.surface }]}>
      <AWayInLights profile={picked} />

      {picked === null ? (
        <TheWayIn
          returningFrom={returning}
          startsAt={wallAt}
          onPicked={(profile, scrolledTo) => {
            THE_CARRIED.carry([faceTag(profile.id), MARK_TAG]);
            startTransition(() => {
              setReturning(null);
              setWallAt(scrolledTo);
              setPicked(profile);
            });
          }}
          onIn={() => {
            THE_CARRIED.carry([MARK_TAG]);
            void answers.invalidateQueries();
          }}
          onElsewhere={onElsewhere}
          onDownloads={() => {
            setIsOffline(true);
          }}
        />
      ) : (
        <View style={styles.whole}>
          <AskForThePassword
            profile={picked}
            onIn={() => {
              THE_CARRIED.carry([faceTag(picked.id), MARK_TAG]);
              void answers.invalidateQueries();
            }}
            onBack={() => {
              THE_CARRIED.carry([faceTag(picked.id), MARK_TAG]);
              startTransition(() => {
                setReturning(picked.id);
                setPicked(null);
              });
            }}
          />
        </View>
      )}
    </View>
  );
};

TheHousehold.displayName = "TheHousehold";

export { TheHousehold };
