import { Server } from '@keyline-icons/react-native';
import { ChooseProfile } from '@ValenceTv/screens/ChooseProfile/ChooseProfile';
import { useProfileChoice } from '@ValenceClient/profiles/useProfileChoice';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { rememberServerAddress } from '@ValenceClient/session/serverAddress';
import { theServersOrigin } from '@ValenceTv/platform/theServersOrigin';
import { theSessionToken } from '@ValenceTv/platform/theSessionToken';
import { holdTheSession } from '@ValenceTv/session/holdTheSession';
import { signOutHere } from '@ValenceTv/session/signOutHere';
import { forgetWhatWasRead } from '@ValenceClient/session/forgetWhatWasRead';
import { useMenuButton } from '@ValenceTv/navigation/useMenuButton';
import { Face } from '@ValenceTv/components/Face/Face';
import { FadesFocus } from '@ValenceTv/components/Focusable/FadesFocus';
import { Flight } from '@ValenceTv/components/Flight/Flight';
import { WayInBackdrop } from '@ValenceTv/components/WayInBackdrop/WayInBackdrop';
import { Splash } from '@ValenceTv/components/Splash/Splash';
import { ChooseServer } from '@ValenceTv/screens/ChooseServer/ChooseServer';
import { EnterPassword } from '@ValenceTv/screens/EnterPassword/EnterPassword';
import { WhoIsWatching } from '@ValenceTv/screens/WhoIsWatching/WhoIsWatching';
import { SignedIn } from '@ValenceTv/screens/SignedIn/SignedIn';
import { lineFor } from '@ValenceTv/theme/lineFor';
import { tokens } from '@ValenceTv/theme/tokens';
import { LayersMark } from '@ValenceTv/components/LayersMark/LayersMark';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { useThisAppIsTurnedOff } from '@ValenceClient/about/useThisAppIsTurnedOff';
import { Button } from '@ValenceTv/components/Button/Button';
import { say } from '@ValenceI18n/say';
import type { Leaving, Spot } from '@ValenceTv/components/Flight/Flight.types';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

const SPLASH_LINGERS_MS = 700;

type Leg = { from: Spot; to: Spot | null };

type Landing = { look: (size: number) => ReactNode; lift: number };

type Flights = {
  profile: ViewerProfile;
  face: Leg | null;
  mark: Leg | null;
  isPickedFromARow: boolean;
  landsAs: Landing | null;
};

type Step = { kind: 'faces' } | { kind: 'password'; profile: ViewerProfile };

/**
 * The way in to Valence on a television: which server, who is watching, and their password or their
 * phone — and then everything else, once somebody is in.
 *
 * The face somebody picks, and Valence's mark with it, fly into place on the password screen, and on
 * from there into the bar once they are in, as they do on the web and the desktop app. On an account
 * with profiles the account's face flies on to its place among them, and a profile picked there
 * flies to its PIN, focused as it was picked and landing as it is drawn there.
 *
 * Landing on anything on the way in fades its focused look in and out, as the phone's way in moves
 * gently; the library keeps the television's own instant highlight.
 *
 * Opening the app shows Valence's splash, carried on from the television's launch screen, until it
 * is known who is signed in, and for long enough not to flash past.
 *
 * Nothing is drawn behind the question being asked. A television with no server has nothing to show,
 * and one with nobody signed in has no library to show them. Only a server that has never answered
 * is asked about again: one that answered once and then failed to, as on slow Wi-Fi waking from
 * standby, leaves everything as it was, the film playing included. Somebody let in whose session
 * then cannot be read stays where they signed in, their face back in place, to try again.
 *
 * Somebody still signed in whose session token was not kept — the television's secure store can
 * refuse it — has it read back from the session, since the video player cannot sign its requests
 * any other way.
 */
const TheWayIn = () => {
  const cache = useQueryClient();
  const [server, setServer] = useState(theServersOrigin);
  const isTurnedOff = useThisAppIsTurnedOff(server !== null);
  const [step, setStep] = useState<Step>({ kind: 'faces' });
  const [flights, setFlights] = useState<Flights | null>(null);
  const [litBy, setLitBy] = useState<string | null>(null);
  const [hasLingered, setHasLingered] = useState(false);
  const [isSplashGone, setIsSplashGone] = useState(false);

  useEffect(() => {
    const lingering = setTimeout(() => {
      setHasLingered(true);
    }, SPLASH_LINGERS_MS);

    return () => {
      clearTimeout(lingering);
    };
  }, []);

  const splashGone = useCallback(() => {
    setIsSplashGone(true);
  }, []);

  const takeOff = useCallback(
    (
      profile: ViewerProfile,
      from: Leaving,
      isPickedFromARow = false,
      landsAs: Landing | null = null,
    ) => {
      setFlights({
        profile,
        face: from.face === null ? null : { from: from.face, to: null },
        mark: from.mark === null ? null : { from: from.mark, to: null },
        isPickedFromARow,
        landsAs,
      });
    },
    [],
  );

  const landFace = useCallback((at: Spot) => {
    setFlights((was) =>
      was === null || was.face === null || was.face.to !== null
        ? was
        : { ...was, face: { ...was.face, to: at } },
    );
  }, []);

  const landMark = useCallback((at: Spot) => {
    setFlights((was) =>
      was === null || was.mark === null || was.mark.to !== null
        ? was
        : { ...was, mark: { ...was.mark, to: at } },
    );
  }, []);

  const faceLanded = useCallback(() => {
    setFlights((was) => (was === null || was.mark === null ? null : { ...was, face: null }));
  }, []);

  const markLanded = useCallback(() => {
    setFlights((was) => (was === null || was.face === null ? null : { ...was, mark: null }));
  }, []);
  const session = useQuery({ ...sessionQueries.who(), enabled: server !== null });
  const asksWhoIsWatching = useServerHas('profiles.chosenPerSession') !== false;
  const choice = useProfileChoice(
    asksWhoIsWatching && server !== null ? (session.data?.id ?? null) : null,
  );

  const toFaces = useCallback(() => {
    setStep({ kind: 'faces' });
    setLitBy(null);
  }, []);

  const signedIn = useCallback(async (): Promise<boolean> => {
    await cache.invalidateQueries();

    const who = cache.getQueryData(sessionQueries.who().queryKey);
    const isIn = who !== undefined && who !== null;

    if (!isIn) {
      setFlights(null);
    }

    return isIn;
  }, [cache]);

  const changeServer = useCallback(() => {
    setLitBy(null);
    void signOutHere().finally(() => {
      rememberServerAddress(null);
      cache.clear();
      setServer(null);
    });
  }, [cache]);

  useMenuButton(server !== null && session.data === null && step.kind !== 'faces' ? toFaces : null);

  const isSignedIn = session.data !== undefined && session.data !== null;

  useEffect(() => {
    if (isSignedIn && theSessionToken() === null) {
      void holdTheSession();
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (isSignedIn) {
      setStep({ kind: 'faces' });
    }
  }, [isSignedIn]);

  const page = (): ReactNode => {
    if (server === null) {
      return (
        <ChooseServer
          onChosen={(address) => {
            rememberServerAddress(address);
            cache.clear();
            setServer(address);
          }}
        />
      );
    }

    if (isTurnedOff) {
      return (
        <View style={[styles.waiting, styles.turnedOff]}>
          <Text style={styles.headline}>{say('common.thisAppIsTurnedOffHere')}</Text>
          <Text style={styles.reason}>{say('common.whoeverRunsThisServerHasTurned')}</Text>
          <Button
            label={say('common.changeServerButton')}
            icon={Server}
            variant="secondary"
            hasPreferredFocus
            onPress={changeServer}
          />
        </View>
      );
    }

    if (session.isPending) {
      return (
        <View style={styles.waiting}>
          <ActivityIndicator size="large" color={tokens.colours.text} />
        </View>
      );
    }

    if (session.isError && session.data === undefined) {
      return (
        <ChooseServer
          couldNotReach={server}
          onChosen={(address) => {
            rememberServerAddress(address);
            cache.clear();
            setServer(address);
          }}
        />
      );
    }

    if (session.data !== null && choice.state.kind === 'reading') {
      return (
        <View style={styles.waiting}>
          <ActivityIndicator size="large" color={tokens.colours.text} />
        </View>
      );
    }

    if (session.data !== null && choice.state.kind === 'choosing') {
      return (
        <ChooseProfile
          profiles={choice.state.profiles}
          onChosen={choice.chose}
          onLitBy={setLitBy}
          onSignOut={() => {
            setLitBy(null);
            void signOutHere().finally(() => {
              void forgetWhatWasRead(cache);
            });
          }}
          isArriving={flights !== null}
          isMarkArriving={flights !== null && flights.mark !== null}
          onFaceAt={landFace}
          onPicked={(profile, from) => {
            takeOff(profile, { face: from, mark: null }, true, {
              look: (size) => <Face profile={profile} size={size} showsPin />,
              lift: 1,
            });
          }}
          onMarkAt={landMark}
        />
      );
    }

    if (session.data !== null) {
      return (
        <SignedIn
          user={session.data}
          onChangeServer={changeServer}
          isArriving={flights !== null}
          onFaceAt={landFace}
          onMarkAt={landMark}
        />
      );
    }

    if (step.kind === 'password') {
      const { profile } = step;

      return (
        <EnterPassword
          profile={profile}
          onSignedIn={(from) => {
            takeOff(profile, from);

            return signedIn();
          }}
          onBack={toFaces}
          isArriving={flights !== null}
          onFaceAt={landFace}
          onMarkAt={landMark}
        />
      );
    }

    return (
      <WhoIsWatching
        onChoose={(profile, from) => {
          takeOff(profile, from);
          setLitBy(profile.colour);
          setStep({ kind: 'password', profile });
        }}
        onLitBy={setLitBy}
        onSignedIn={() => {
          void signedIn();
        }}
        onChangeServer={changeServer}
      />
    );
  };

  const owner =
    session.data !== null && choice.state.kind === 'choosing'
      ? (choice.state.profiles.find((profile) => profile.isOwner) ?? null)
      : null;
  const isOwnerFirst =
    choice.state.kind === 'choosing' && choice.state.profiles[0]?.isOwner === true;
  const landsAs =
    owner === null
      ? undefined
      : {
          look: (size: number) => (
            <Face profile={owner} size={size} isFocused={isOwnerFirst} showsPin />
          ),
          lift: isOwnerFirst ? tokens.FOCUS_SCALE : 1,
        };

  const isInTheLibrary =
    isSignedIn && choice.state.kind !== 'reading' && choice.state.kind !== 'choosing';
  const isAskingForAServer = server === null || (session.isError && session.data === undefined);

  return (
    <View style={styles.whole}>
      {isInTheLibrary ? null : <WayInBackdrop tint={isAskingForAServer ? null : litBy} />}

      <FadesFocus value={!isInTheLibrary}>{page()}</FadesFocus>

      {isSplashGone ? null : (
        <Splash
          isDone={hasLingered && (server === null || !session.isPending)}
          onGone={splashGone}
        />
      )}

      {flights === null || flights.mark === null ? null : (
        <Flight
          key={`mark:${flights.mark.from.x.toString()}:${flights.mark.from.y.toString()}`}
          from={flights.mark.from}
          to={flights.mark.to}
          onLanded={markLanded}
        >
          <LayersMark width={flights.mark.from.width} height={flights.mark.from.height} />
        </Flight>
      )}

      {flights === null || flights.face === null ? null : (
        <Flight
          key={`face:${flights.face.from.x.toString()}:${flights.face.from.y.toString()}`}
          from={flights.face.from}
          to={flights.face.to}
          onLanded={faceLanded}
          landsAs={flights.landsAs ?? landsAs}
        >
          <Face
            profile={flights.profile}
            size={flights.face.from.width}
            isFocused={flights.isPickedFromARow}
            showsPin={flights.isPickedFromARow}
          />
        </Flight>
      )}
    </View>
  );
};

TheWayIn.displayName = 'TheWayIn';

const styles = StyleSheet.create({
  whole: { flex: 1 },
  waiting: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnedOff: { gap: tokens.space.md, paddingHorizontal: tokens.space.edge },
  headline: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.title,
    lineHeight: lineFor(tokens.type.title),
    fontWeight: '700',
  },
  reason: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    marginBottom: tokens.space.md,
    textAlign: 'center',
  },
});

export { TheWayIn };
