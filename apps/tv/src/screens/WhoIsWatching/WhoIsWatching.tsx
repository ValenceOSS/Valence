import { RotateCcw, Server } from "@keyline-icons/react-native";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { RequestFailed } from "@ValenceClient/query/RequestFailed";
import { Face } from "@ValenceTv/components/Face/Face";
import { Rising } from "@ValenceTv/components/Rising/Rising";
import { theServersOrigin } from "@ValenceTv/platform/theServersOrigin";
import { whereOnScreen } from "@ValenceTv/layout/whereOnScreen";
import { useReportSpot } from "@ValenceTv/layout/useReportSpot";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Button } from "@ValenceTv/components/Button/Button";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import { LayersMark } from "@ValenceTv/components/LayersMark/LayersMark";
import { PhoneSignIn } from "@ValenceTv/components/PhoneSignIn/PhoneSignIn";
import type { WhoIsWatchingProps } from "@ValenceTv/screens/WhoIsWatching/WhoIsWatching.types";
import { useIsDemoServer } from "@ValenceClient/about/useIsDemoServer";
import { t } from "@ValenceI18n/t";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { canChangeServer } from "@ValenceTv/platform/canChangeServer";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const FACE_SIZE = 200;

const MARK = { width: 110, height: 80 };

const STAGGERED = 8;

/**
 * Who is watching: the household's faces in a row, for the remote to move along and pick one, as the
 * web's sign-in page has them — Valence's mark and the question under a glow of its blue, the faces
 * rising into place one after another, and the server named at the foot of the screen. The buttons
 * beneath catch the remote across the whole width, so pressing down from any face reaches them.
 *
 * Whatever the household wrote to greet people is said under the question, in its own colour.
 *
 * Picking a face asks for its password, with signing in from a phone offered beside it. Where the
 * server keeps its household to itself there are no faces to pick, and the screen asks for a phone
 * straight away instead. A server that cannot be reached can be asked again.
 *
 * @param onChoose - Told which face was picked, and where it and Valence's mark were on the screen,
 *   for them to fly from.
 * @param onLitBy - Told the colour of the face the remote is on, for the screen to be lit by.
 * @param onSignedIn - Told once somebody has signed in from a phone, where there are no faces.
 * @param onChangeServer - Told when somebody wants a different Valence.
 */
const WhoIsWatching = ({ onChoose, onLitBy, onSignedIn, onChangeServer }: WhoIsWatchingProps) => {
  const isDemoServer = useIsDemoServer();
  const wayIn = useQuery(sessionQueries.wayIn());
  const profiles = wayIn.data?.profiles ?? [];
  const isKeptPrivate =
    wayIn.error instanceof RequestFailed &&
    (wayIn.error.status === 401 || wayIn.error.status === 403);
  const isHidden = (wayIn.isSuccess && profiles.length === 0) || isKeptPrivate;
  const isAway = wayIn.isError && !isKeptPrivate;
  const message = isHidden || isAway ? null : (wayIn.data?.message ?? null);
  const mayChangeServer = canChangeServer();
  const faces = useRef(new Map<string, View>());
  const { ref: holdMark, whereNow: whereMarkIs } = useReportSpot();
  const origin = theServersOrigin();

  return (
    <View style={styles.screen}>
      <Rising>
        <View style={styles.top}>
          <View ref={holdMark} collapsable={false}>
            <LayersMark width={MARK.width} height={MARK.height} />
          </View>
          <Text style={styles.title}>
            {isHidden ? t("common.signInWithYourPhone") : t("common.whoIsWatching")}
          </Text>
          {message === null ? null : (
            <Text
              style={[styles.message, message.colour === null ? null : { color: message.colour }]}
            >
              {message.text}
            </Text>
          )}
          {isDemoServer ? <Text style={styles.demo}>{t("common.demoMode")}</Text> : null}
        </View>
      </Rising>

      {wayIn.isPending ? (
        <ActivityIndicator size="large" color={tokens.colours.text} />
      ) : isHidden ? (
        <PhoneSignIn onSignedIn={onSignedIn} />
      ) : isAway ? (
        <Text style={styles.problem}>{t("tv.whoIsWatching.thisValenceCouldNotBeReached")}</Text>
      ) : (
        <FlatList
          horizontal
          data={profiles}
          keyExtractor={(profile) => profile.id}
          style={styles.faces}
          contentContainerStyle={styles.facesInside}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <Rising turn={1 + Math.min(index, STAGGERED)}>
              <Focusable
                label={item.name}
                hasPreferredFocus={index === 0}
                onFocus={() => {
                  onLitBy(item.colour);
                }}
                onPress={() => {
                  const face = faces.current.get(item.id);

                  void Promise.all([
                    face === undefined ? Promise.resolve(null) : whereOnScreen(face),
                    whereMarkIs(),
                  ]).then(([faceAt, markAt]) => {
                    onChoose(item, { face: faceAt, mark: markAt });
                  });
                }}
              >
                {(isFocused) => (
                  <View style={styles.person}>
                    <View
                      ref={(face) => {
                        if (face === null) {
                          faces.current.delete(item.id);
                        } else {
                          faces.current.set(item.id, face);
                        }
                      }}
                      collapsable={false}
                    >
                      <Face profile={item} size={FACE_SIZE} isFocused={isFocused} />
                    </View>
                    <Text style={[styles.name, isFocused && styles.nameFocused]}>{item.name}</Text>
                  </View>
                )}
              </Focusable>
            </Rising>
          )}
        />
      )}

      {isAway || mayChangeServer ? (
        <Rising turn={1 + STAGGERED}>
          <FocusGuide isRemembering style={styles.actions}>
            {isAway ? (
              <Button
                label={t("common.tryAgain")}
                icon={RotateCcw}
                isIconAfter
                variant="secondary"
                hasPreferredFocus
                onPress={() => {
                  void wayIn.refetch();
                }}
              />
            ) : null}
            {mayChangeServer ? (
              <Button
                label={t("common.changeServerButton")}
                icon={Server}
                isIconAfter
                isPill
                variant="soft"
                onPress={onChangeServer}
              />
            ) : null}
          </FocusGuide>
        </Rising>
      ) : null}

      <Text style={styles.footer}>
        {origin === null
          ? t("tv.whoIsWatching.copyrightThisValence")
          : t("tv.whoIsWatching.copyrightAddress", {
              address: origin.replace(/^https?:\/\//u, ""),
            })}
      </Text>
    </View>
  );
};

WhoIsWatching.displayName = "WhoIsWatching";

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingVertical: tokens.space.xl,
    justifyContent: "center",
    gap: tokens.space.xl,
  },
  top: { alignItems: "center", gap: tokens.space.lg },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    lineHeight: lineFor(tokens.type.hero),
    fontWeight: "700",
    textAlign: "center",
  },
  message: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    textAlign: "center",
    maxWidth: 1200,
  },
  demo: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    fontWeight: "600",
    letterSpacing: 1,
    marginTop: tokens.space.sm,
    textAlign: "center",
    textTransform: "uppercase",
  },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    textAlign: "center",
  },
  faces: { flexGrow: 0 },
  facesInside: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: tokens.space.edge,
    gap: tokens.space.lg,
    paddingVertical: 30,
  },
  person: { alignItems: "center", gap: tokens.space.sm, width: FACE_SIZE + 20 },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
  },
  nameFocused: { fontFamily: FONT_FAMILIES.sans, color: tokens.colours.text, fontWeight: "600" },
  actions: { flexDirection: "row", justifyContent: "center", gap: tokens.space.md },
  footer: {
    fontFamily: FONT_FAMILIES.sans,
    position: "absolute",
    bottom: tokens.space.lg,
    alignSelf: "center",
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small - 4,
    lineHeight: lineFor(tokens.type.small - 4),
  },
});

export { WhoIsWatching };
