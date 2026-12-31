import { Download, RotateCw, Server } from "@keyline-icons/react-native";
import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { describeTheBuild } from "@ValenceClient/about/describeTheBuild";
import { theBuildInfo } from "@ValenceClient/about/theBuildInfo";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { useHeldFiles } from "@ValenceClient/downloads/useHeldFiles";
import { useKeptListening } from "@ValenceClient/downloads/useKeptListening";
import { ARising } from "@ValenceMobile/components/ARising/ARising";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { ACarriedMark } from "@ValenceMobile/components/ACarriedMark/ACarriedMark";
import { AWallFace } from "@ValenceMobile/components/TheWayIn/components/AWallFace/AWallFace";
import { UseAPasskey } from "@ValenceMobile/components/UseAPasskey/UseAPasskey";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheServer } from "@ValenceMobile/hooks/useTheServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheWayInProps } from "@ValenceMobile/components/TheWayIn/TheWayIn.types";
import { ABadge } from "@ValenceMobile/components/ABadge/ABadge";
import { useIsDemoServer } from "@ValenceClient/about/useIsDemoServer";
import { t } from "@ValenceI18n/t";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { AFadedEdge } from "@ValenceMobile/components/AFadedEdge/AFadedEdge";
import { SCREEN_EDGE } from "@ValenceMobile/components/Screen/SCREEN_EDGE";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { wallFaceSide } from "@ValenceMobile/components/AFace/wallFaceSide";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";

const MARK_HIGH = 40;

const FACES_IN_A_ROW = 3;

const ROWS_ONE_AFTER_ANOTHER = 3;

const FOOT_ABOVE_THE_EDGE = 8;

const FADES_OVER = 64;

const FADED_ABOVE_THE_FOOT = 20;

const FACES_APART = 24;

const styles = StyleSheet.create({
  centred: { alignItems: "center", gap: 12 },
  faces: {
    columnGap: FACES_APART,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    rowGap: 28,
  },
  foot: { alignItems: "center", gap: 10, marginHorizontal: SCREEN_EDGE },
  wall: { alignItems: "center", gap: 36 },
  whole: { flex: 1 },
});

/**
 * The way in: who lives here, drawn from the server this phone was told to watch, as the web's
 * wall of faces draws it — the mark carried in from the screen before, and the question and the
 * faces rising in beneath it a row at a time, the rows below the first few all together, so a big
 * household is not kept waiting for its last face. They stand three to a row on a tablet as on a
 * phone, much larger, rather than spreading across it.
 *
 * Coming back to it from a face, the face that was picked flies back into its place while the rest
 * of the wall rises in around it.
 *
 * A passkey is offered beside the faces rather than behind one, because it already says whose it
 * is. Pointing the phone at another server sits beneath it, and beneath that what this phone's copy
 * of Valence is and what the server runs, as the desktop's way in says it. All three stay at the
 * foot of the screen while the faces scroll above them, fading out as they reach them.
 *
 * Where the server cannot be reached — its answer failed, or it is known to be away while the
 * answer has not come — the faces give way to saying so, with a way to try again, to watch what the
 * phone keeps, and to point it at a different server.
 *
 * @param returningFrom - Whose face somebody is coming back from.
 * @param onPicked - Told whose face somebody chose, and how far down the wall had been scrolled, to
 *   open it there again on the way back.
 * @param startsAt - How far down the wall opens.
 * @param onIn - Told once somebody signed in without picking a face.
 * @param onElsewhere - Told that somebody wants to point this phone at a different server.
 * @param onDownloads - Told somebody wants what this phone keeps, while the server cannot be
 *   reached.
 */
const TheWayIn = ({
  returningFrom = null,
  onPicked,
  onIn,
  onElsewhere,
  onDownloads,
  startsAt,
}: TheWayInProps) => {
  const scrolledTo = useRef(startsAt ?? 0);
  const isDemoServer = useIsDemoServer();
  const asking = useQuery(sessionQueries.wayIn());
  const message = asking.data?.message ?? null;
  const server = useQuery(aboutQueries.server());
  const build = describeTheBuild(theBuildInfo(), server.data ?? null);
  const colours = useTheColours();
  const watched = useTheServer();
  const kept = useHeldFiles().filter((file) => file.state === "here");
  const listening = useKeptListening();
  const isAnythingKept = kept.length > 0 || listening.files.some((file) => file.state === "here");
  const profiles = asking.data?.profiles ?? [];
  const isUnreachable = asking.isError || (watched.isAway && !asking.isSuccess);
  const room = useSafeAreaInsets();
  const larger = useHowLargeToDraw();

  return (
    <View style={styles.whole}>
      <View style={[styles.whole, { marginBottom: FADED_ABOVE_THE_FOOT }]}>
        <AFadedEdge leading={0} trailing={FADES_OVER} isUpright>
          <Screen
            scrolls
            centres
            isSeeThrough
            {...(startsAt === undefined ? {} : { startsAt })}
            onScrolledTo={(y) => {
              scrolledTo.current = y;
            }}
          >
            <View
              style={[
                styles.wall,
                { paddingBottom: Math.max(FADES_OVER - room.bottom - SCREEN_EDGE_DRAWN, 0) },
              ]}
            >
              <ACarriedMark high={MARK_HIGH} />

              {isUnreachable ? (
                <ARising turn={1}>
                  <View style={styles.centred}>
                    <Words size="title" isCentred>
                      {watched.address === null
                        ? t("common.cantReachYourServer")
                        : t("common.cantReachAddress", { address: watched.address })}
                    </Words>
                    <Words tone="muted" isCentred>
                      {t("phone.theWayIn.itMayBeRestartingValenceTries")}
                    </Words>

                    <Button
                      tone="bold"
                      icon={RotateCw}
                      onPress={() => {
                        watched.tryNow();
                        void asking.refetch();
                      }}
                    >
                      {t("common.tryAgain")}
                    </Button>

                    {!isAnythingKept ? null : (
                      <Button tone="ghost" icon={Download} onPress={onDownloads}>
                        {t("phone.theWayIn.watchYourDownloads")}
                      </Button>
                    )}
                  </View>
                </ARising>
              ) : (
                <>
                  <ARising turn={1}>
                    <Words size="title">{t("common.whoIsWatching")}</Words>
                  </ARising>

                  {message === null ? null : (
                    <ARising turn={1}>
                      <Words
                        tone="muted"
                        isCentred
                        {...(message.colour === null ? {} : { colour: message.colour })}
                      >
                        {message.text}
                      </Words>
                    </ARising>
                  )}

                  {isDemoServer ? <ABadge>{t("common.demoMode")}</ABadge> : null}

                  {asking.isPending ? <ASpinner colour={colours.textMuted} /> : null}

                  <View
                    style={[
                      styles.faces,
                      {
                        maxWidth:
                          FACES_IN_A_ROW * wallFaceSide(larger) +
                          (FACES_IN_A_ROW - 1) * FACES_APART * larger,
                      },
                    ]}
                  >
                    {profiles.map((profile, at) => (
                      <ARising
                        key={profile.id}

                        turn={Math.min(Math.floor(at / FACES_IN_A_ROW), ROWS_ONE_AFTER_ANOTHER) + 2}
                        isArrived={returningFrom === profile.id}
                      >
                        <AWallFace
                          profile={profile}
                          isReturning={returningFrom === profile.id}
                          onPicked={(picked) => {
                            onPicked(picked, scrolledTo.current);
                          }}
                        />
                      </ARising>
                    ))}
                  </View>

                  {asking.isSuccess && profiles.length === 0 ? (
                    <Words tone="muted">{t("common.nobodyHasAnAccountOnThis")}</Words>
                  ) : null}
                </>
              )}
            </View>
          </Screen>
        </AFadedEdge>
      </View>

      <View style={[styles.foot, { paddingBottom: room.bottom + FOOT_ABOVE_THE_EDGE }]}>
        <ARising turn={ROWS_ONE_AFTER_ANOTHER + 3}>
          <View style={styles.centred}>
            <UseAPasskey label={t("phone.theWayIn.signInWithAPasskey")} onIn={onIn} />

            <Button tone="ghost" icon={Server} onPress={onElsewhere}>
              {t("common.changeServerButton")}
            </Button>
          </View>
        </ARising>

        {build === null ? null : (
          <ARising>
            <Words size="small" tone="muted" isCentred>
              {build}
            </Words>
          </ARising>
        )}
      </View>
    </View>
  );
};

TheWayIn.displayName = "TheWayIn";

export { TheWayIn };
