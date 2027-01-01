import { ChevronLeft, ChevronRight } from "@keyline-icons/react-native";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { signInAsProfile } from "@ValenceClient/profiles/fetchEveryone";
import { askForPasswordReset } from "@ValenceClient/session/askForPasswordReset";
import { useCanResetPassword } from "@ValenceClient/about/useCanResetPassword";
import { ACarriedMark } from "@ValenceMobile/components/ACarriedMark/ACarriedMark";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { ARising } from "@ValenceMobile/components/ARising/ARising";
import { AskForTheCode } from "@ValenceMobile/components/AskForTheCode/AskForTheCode";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { UNDER_THE_STATUS_BAR } from "@ValenceMobile/components/Screen/UNDER_THE_STATUS_BAR";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { UseAPasskey } from "@ValenceMobile/components/UseAPasskey/UseAPasskey";
import { Words } from "@ValenceMobile/components/Words/Words";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";
import type { AskForThePasswordProps } from "@ValenceMobile/components/AskForThePassword/AskForThePassword.types";
import { useIsDemoServer } from "@ValenceClient/about/useIsDemoServer";
import { t } from "@ValenceI18n/t";

const NAMED_AFTER = 100;

const MARK_HIGH = 40;

const FACE = 168;

const RESET_PAGE = "/reset-password";

const styles = StyleSheet.create({
  asking: { alignSelf: "stretch", gap: 14 },
  rest: { alignItems: "center", alignSelf: "stretch", gap: 28 },
  markAtTheTop: { alignItems: "center", left: 0, position: "absolute", right: 0 },
  page: { flex: 1 },
  whole: { alignItems: "center", gap: 28 },
});

/**
 * Asks for the password of the face somebody picked, as the web asks for it: their face flying up
 * from where it was on the wall to sit large at the head of the screen, their name beneath it, and
 * the password, a way to use a passkey instead, and a way back to the other faces rising in under
 * it. Going back carries the face home.
 *
 * An account with a second factor goes on to be asked for it once the password has been accepted,
 * rather than the two being asked for together: somebody whose password was wrong should hear
 * that, not be asked for a code they will then be refused over.
 *
 * @param profile - Whose face was picked.
 * @param onIn - Told once they are through.
 * @param onBack - Told they want a different face.
 */
const AskForThePassword = ({ profile, onIn, onBack }: AskForThePasswordProps) => {
  const canReset = useCanResetPassword();
  const room = useSafeAreaInsets();
  const larger = useHowLargeToDraw();
  const [password, setPassword] = useState("");
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const [wantsCode, setWantsCode] = useState(false);
  const [reset, setReset] = useState<"idle" | "asking" | "sent" | "failed">("idle");
  const isDemoServer = useIsDemoServer();
  const hasWalkedIn = useRef(false);

  const tryIt = async () => {
    setIsTrying(true);
    setRefusal(null);

    const outcome = await signInAsProfile(profile.id, password);

    setIsTrying(false);

    if (outcome.kind === "signedIn") {
      onIn();

      return;
    }

    if (outcome.kind === "needsCode") {
      THE_CARRIED.carry([MARK_TAG]);
      setWantsCode(true);

      return;
    }

    setRefusal(outcome.reason);
  };

  const askForAReset = async () => {
    const server = platformInUse().serverAddress();

    if (server === null) {
      setReset("failed");

      return;
    }

    setReset("asking");

    const isTaken = await askForPasswordReset(
      { profileId: profile.id },
      new URL(RESET_PAGE, server).toString(),
    );

    setReset(isTaken ? "sent" : "failed");
  };

  const latestTry = useRef(tryIt);

  useEffect(() => {
    latestTry.current = tryIt;
  });

  useEffect(() => {
    if (isDemoServer && !hasWalkedIn.current) {
      hasWalkedIn.current = true;
      void latestTry.current();
    }
  }, [isDemoServer]);

  if (wantsCode) {
    return <AskForTheCode onIn={onIn} onBack={onBack} />;
  }

  return (
    <View style={styles.page}>
      <Screen
        scrolls
        centres
        isNarrow
        holdsStillWhileItFits
        isSeeThrough
        foot={
          <ARising after={NAMED_AFTER} turn={2}>
            <Button tone="ghost" icon={ChevronLeft} onPress={onBack}>
              {t("common.somebodyElse")}
            </Button>
          </ARising>
        }
      >
        <View style={styles.whole}>
          <AFace profile={profile} side={FACE * larger} isCarried />

          <View style={styles.rest}>
            <ARising after={NAMED_AFTER}>
              <Words size="title">{profile.name}</Words>
            </ARising>

            <ARising after={NAMED_AFTER} turn={1} stretches>
              <View style={styles.asking}>
                <TextField
                  label={t("common.name")}
                  value={profile.name}
                  onValueChange={() => undefined}
                  fills="username"
                  isOffScreen
                />

                <TextField
                  label={t("common.password")}
                  value={password}
                  onValueChange={setPassword}
                  placeholder={t("common.password")}
                  isLabelHidden
                  isSecret
                  onSubmit={() => {
                    void tryIt();
                  }}
                />

                {refusal === null ? null : <Words tone="danger">{refusal}</Words>}

                <Button
                  tone="bold"
                  icon={ChevronRight}
                  isBusy={isTrying}
                  isDisabled={password === ""}
                  onPress={() => {
                    void tryIt();
                  }}
                >
                  {t("screens.profileGate.signIn")}
                </Button>

                <UseAPasskey
                  label={t("common.useAPasskeyInstead")}
                  onIn={onIn}
                  profileId={profile.id}
                  isWide
                />

                {!canReset ? (
                  <Words size="small" tone="muted" isCentred>
                    {t("common.askYourServerAdminForANewPassword")}
                  </Words>
                ) : reset === "sent" ? (
                  <Words size="small" tone="muted" isCentred>
                    {t("phone.askForThePassword.aLinkIsOnItsWay", { name: profile.name })}
                  </Words>
                ) : (
                  <Button
                    tone="quiet"
                    isBusy={reset === "asking"}
                    onPress={() => {
                      void askForAReset();
                    }}
                  >
                    {t("common.forgotYourPassword")}
                  </Button>
                )}

                {reset === "failed" ? (
                  <Words tone="danger" isCentred>
                    {t("error.common.thatCouldNotBeDone")}
                  </Words>
                ) : null}
              </View>
            </ARising>
          </View>
        </View>
      </Screen>

      <View
        style={[styles.markAtTheTop, { top: room.top + UNDER_THE_STATUS_BAR }]}
        pointerEvents="none"
      >
        <ACarriedMark high={MARK_HIGH} />
      </View>
    </View>
  );
};

AskForThePassword.displayName = "AskForThePassword";

export { AskForThePassword };
