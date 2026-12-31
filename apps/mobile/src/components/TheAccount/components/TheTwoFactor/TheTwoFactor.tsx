import {
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  ShieldCheck,
  ShieldOff,
  X,
} from "@keyline-icons/react-native";
import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import type { ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Linking, StyleSheet, View } from "react-native";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { disableTwoFactor, enableTwoFactor, verifyTotp } from "@ValenceClient/session/auth";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { AStepCard } from "@ValenceMobile/components/AStepCard/AStepCard";
import { APinEntry } from "@ValenceMobile/components/APinEntry/APinEntry";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Words } from "@ValenceMobile/components/Words/Words";
import { ABackupCodes } from "@ValenceMobile/components/TheAccount/components/TheTwoFactor/components/ABackupCodes/ABackupCodes";
import { t } from "@ValenceI18n/t";

const A_SECRET = /[?&]secret=([^&]+)/u;

const CODE_DIGITS = 6;

const styles = StyleSheet.create({
  section: { gap: 10, padding: 16 },
  entry: { paddingBottom: 20, paddingHorizontal: 16, paddingTop: 20 },
});

type AStep = "resting" | "password" | "adding" | "checking" | "saving";

/**
 * Two-factor authentication for this account, turned on in three short steps as phone apps
 * do it — added to an authenticator app in one press, with the key to copy for one that cannot
 * take it that way; a code from it typed or pasted, checked as the last digit goes in; and only
 * once it is on, the backup codes to copy and keep — or turned off again, each asking
 * for the password first.
 */
const TheTwoFactor = () => {
  const cache = useQueryClient();
  const who = useQuery(sessionQueries.who());
  const isOn = who.data?.twoFactorEnabled === true;
  const [step, setStep] = useState<AStep>("resting");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [wrongs, setWrongs] = useState(0);
  const [enrollment, setEnrollment] = useState<{ totpURI: string; backupCodes: string[] } | null>(
    null,
  );
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [hasStepped, setHasStepped] = useState(false);
  const [copied, setCopied] = useState<"key" | "codes" | null>(null);

  /**
   * Moves to another step of turning it on or off.
   *
   * @param next - The step.
   */
  const goTo = (next: AStep) => {
    setHasStepped(true);
    setRefusal(null);
    setStep(next);
  };

  /**
   * Goes back to the start, forgetting everything typed and made on the way.
   */
  const reset = () => {
    goTo("resting");
    setPassword("");
    setCode("");
    setWrongs(0);
    setEnrollment(null);
    setCopied(null);
  };

  /**
   * Turns it off with the password, or starts turning it on.
   */
  const withThePassword = async () => {
    setIsWorking(true);
    setRefusal(null);

    if (isOn) {
      const isOff = await disableTwoFactor(password);

      setIsWorking(false);

      if (!isOff) {
        setRefusal(t("common.thatIsNotYourPassword"));

        return;
      }

      reset();
      await cache.invalidateQueries({ queryKey: sessionQueries.key });

      return;
    }

    const enrolled = await enableTwoFactor(password);

    setIsWorking(false);

    if (enrolled === null) {
      setRefusal(t("common.thatIsNotYourPassword"));

      return;
    }

    setEnrollment(enrolled);
    goTo("adding");
  };

  /**
   * Checks a code from the authenticator app, which turns it on, and shows the backup codes.
   *
   * @param typed - The code.
   */
  const check = async (typed: string) => {
    setIsWorking(true);
    setRefusal(null);

    const isRight = await verifyTotp(typed);

    setIsWorking(false);

    if (!isRight) {
      setRefusal(t("phone.theAccount.theSecurity.thatCodeIsNotRightTry"));
      setWrongs((was) => was + 1);
      setCode("");

      return;
    }

    goTo("saving");
    await cache.invalidateQueries({ queryKey: sessionQueries.key });
  };

  /**
   * Copies something to keep, and says so on its row.
   *
   * @param what - Which it is.
   * @param value - What is copied.
   */
  const copy = (what: "key" | "codes", value: string) => {
    void setStringAsync(value).then(() => {
      setCopied(what);
    });
  };

  /**
   * One card of a step, in place already as the page opens and moving with every step after.
   *
   * @param key - Which step and card it is.
   * @param turn - How many cards of the step arrive before it.
   * @param card - The card.
   * @returns It, moving.
   */
  const stepped = (key: string, turn: number, card: ReactNode) => (
    <AStepCard key={key} turn={turn} isArrived={!hasStepped}>
      {card}
    </AStepCard>
  );

  const secret =
    enrollment === null ? null : decodeURIComponent(A_SECRET.exec(enrollment.totpURI)?.[1] ?? "");
  const cancel = <AnAccountRow icon={X} says={t("common.cancel")} onPress={reset} />;

  return (
    <>
      {step === "resting"
        ? stepped(
            "resting",
            0,
            <AGroup>
              <View style={styles.section}>
                <Words tone="muted">
                  {isOn
                    ? t("common.yourAccountAsksForACode")
                    : t("common.aCodeFromAnAuthenticatorApp")}
                </Words>
              </View>
              <AnAccountRow
                icon={isOn ? ShieldOff : ShieldCheck}
                says={isOn ? t("common.turnOff") : t("common.setUp")}
                isDestructive={isOn}
                onPress={() => {
                  goTo("password");
                }}
              />
            </AGroup>,
          )
        : null}

      {step === "password"
        ? stepped(
            "password",
            0,
            <AGroup>
              <View style={styles.section}>
                <Words tone="muted">{t("common.confirmItIsYouBeforeChanging")}</Words>
                <TextField
                  label={t("common.password")}
                  value={password}
                  onValueChange={setPassword}
                  placeholder={t("common.password")}
                  isSecret
                  onSubmit={() => {
                    void withThePassword();
                  }}
                />
                {refusal === null ? null : <Words tone="danger">{refusal}</Words>}
              </View>
              <AnAccountRow
                icon={ArrowRight}
                says={t("common.continue")}
                isBusy={isWorking}
                isDisabled={password === ""}
                onPress={() => {
                  void withThePassword();
                }}
              />
              {cancel}
            </AGroup>,
          )
        : null}

      {step === "adding" && enrollment !== null
        ? stepped(
            "adding",
            0,
            <AGroup>
              <View style={styles.section}>
                <Words tone="muted">
                  {t("phone.theAccount.theSecurity.addValenceToYourAuthenticator")}
                </Words>
              </View>
              <AnAccountRow
                icon={KeyRound}
                says={t("phone.theAccount.theSecurity.addToPasswords")}
                onPress={() => {
                  void Linking.openURL(enrollment.totpURI);
                }}
              />
              {secret === null || secret === "" ? null : (
                <AnAccountRow
                  icon={Copy}
                  says={t("screens.twoFactorSetup.setupKey")}
                  value={copied === "key" ? t("common.copied") : t("common.copy")}
                  onPress={() => {
                    copy("key", secret);
                  }}
                />
              )}
              <AnAccountRow
                icon={ArrowRight}
                says={t("common.next")}
                onPress={() => {
                  goTo("checking");
                }}
              />
              {cancel}
            </AGroup>,
          )
        : null}

      {step === "checking"
        ? stepped(
            "checking",
            0,
            <AGroup>
              <View style={styles.entry}>
                <APinEntry
                  label={t("common.enterTheCodeFromYourAuthenticator")}
                  value={code}
                  onValueChange={(typed) => {
                    setCode(typed);

                    if (typed !== "") {
                      setRefusal(null);
                    }
                  }}
                  onFull={(typed) => {
                    void check(typed);
                  }}
                  error={refusal}
                  wrongs={wrongs}
                  isAccepted={false}
                  isBusy={isWorking}
                  digits={CODE_DIGITS}
                  isShown
                  canPaste
                />
              </View>
              {cancel}
            </AGroup>,
          )
        : null}

      {step === "saving" && enrollment !== null
        ? stepped(
            "saving",
            0,
            <AGroup>
              <View style={styles.section}>
                <Words isStrong>{t("common.yourAccountAsksForACode")}</Words>
                <Words size="small" tone="muted">
                  {t("common.saveTheseNowEachWorksOnce")}
                </Words>
                <ABackupCodes codes={enrollment.backupCodes} />
              </View>
              <AnAccountRow
                icon={Copy}
                says={t("common.copyToClipboard")}
                value={copied === "codes" ? t("common.copied") : t("common.copy")}
                onPress={() => {
                  copy("codes", enrollment.backupCodes.join("\n"));
                }}
              />
              <AnAccountRow icon={Check} says={t("common.done")} onPress={reset} />
            </AGroup>,
          )
        : null}
    </>
  );
};

TheTwoFactor.displayName = "TheTwoFactor";

export { TheTwoFactor };
