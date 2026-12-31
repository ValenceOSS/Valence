import { Fragment, useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { RotateCcw } from "@keyline-icons/react-native";
import { Button } from "@ValenceTv/components/Button/Button";
import { askWhetherTheDeviceMayIn, startDeviceGrant } from "@ValenceClient/session/auth";
import { anAddressAPhoneCanReach } from "@ValenceClient/session/anAddressAPhoneCanReach";
import { whereToTypeTheCode } from "@ValenceClient/session/whereToTypeTheCode";
import { QrCode } from "@ValenceTv/components/QrCode/QrCode";
import { theServersOrigin } from "@ValenceTv/platform/theServersOrigin";
import { holdTheSession } from "@ValenceTv/session/holdTheSession";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import type { DeviceGrant } from "@ValenceClient/session/auth";
import type { PhoneSignInProps } from "@ValenceTv/components/PhoneSignIn/PhoneSignIn.types";
import { t } from "@ValenceI18n/t";
import { tParts } from "@ValenceI18n/tParts";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const SLOWS_BY_SECONDS = 5;

const A_SECOND = 1000;

/**
 * Signing in from a phone: a code to scan that opens the page for letting a television in, or its
 * address to type, and the code to enter there, while the television waits for the phone to say
 * yes. The scanned code carries only the address, never the code to enter, so whoever says yes has
 * to be able to read this screen. A code that runs out, or a phone that says no, is
 * answered with a new code rather than a dead end, and a server that will not start one can be asked
 * again. The address is put on the server this
 * television reached rather than the one the server believes it is, since a self-hosted server often
 * calls itself `localhost` — true on its own machine and useless on a phone across the room.
 *
 * @param onSignedIn - Told once the phone has let the television in.
 * @param isStacked - Whether the words sit beneath the code to scan, for a narrow column, rather
 *   than beside it.
 */
const PhoneSignIn = ({ onSignedIn, isStacked = false }: PhoneSignInProps) => {
  const [grant, setGrant] = useState<DeviceGrant | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const toldIn = useRef(onSignedIn);

  useEffect(() => {
    toldIn.current = onSignedIn;
  });

  useEffect(() => {
    let isAbandoned = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const ask = async (started: DeviceGrant, everySeconds: number) => {
      const outcome = await askWhetherTheDeviceMayIn(started.deviceCode);

      if (isAbandoned) {
        return;
      }

      if (outcome.kind === "signedIn") {
        await holdTheSession(outcome.token);
        toldIn.current();

        return;
      }

      if (outcome.kind === "refused" || outcome.kind === "expired" || outcome.kind === "failed") {
        setProblem(
          outcome.kind === "refused"
            ? t("tv.phoneSignIn.thatPhoneSaidNo")
            : outcome.kind === "expired"
              ? t("tv.phoneSignIn.thatCodeRanOutHereIs")
              : outcome.reason,
        );
        setAttempt((was) => was + 1);

        return;
      }

      const next = outcome.kind === "slowDown" ? everySeconds + SLOWS_BY_SECONDS : everySeconds;

      timer = setTimeout(() => {
        void ask(started, next);
      }, next * A_SECOND);
    };

    void startDeviceGrant().then((started) => {
      if (isAbandoned) {
        return;
      }

      if (started === null) {
        setGrant(null);
        setProblem(t("tv.phoneSignIn.thisValenceWouldNotStartA"));

        return;
      }

      setGrant(started);
      timer = setTimeout(() => {
        void ask(started, started.intervalSeconds);
      }, started.intervalSeconds * A_SECOND);
    });

    return () => {
      isAbandoned = true;

      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [attempt]);

  const origin = theServersOrigin() ?? "";

  if (grant === null) {
    return (
      <View style={styles.waiting}>
        {problem === null ? (
          <ActivityIndicator size="large" color={tokens.colours.text} />
        ) : (
          <>
            <Text style={styles.problem}>{problem}</Text>
            <Button
              label={t("common.tryAgain")}
              icon={RotateCcw}
              isIconAfter
              variant="secondary"
              hasPreferredFocus
              onPress={() => {
                setProblem(null);
                setAttempt((was) => was + 1);
              }}
            />
          </>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.handoff, isStacked && styles.stacked]}>
      <QrCode
        value={anAddressAPhoneCanReach(grant.verificationUri, origin)}
        size={isStacked ? 300 : 360}
        label={t("common.aCodeToScanWithYour")}
      />

      <View style={[styles.steps, isStacked && styles.stackedSteps]}>
        {tParts("tv.phoneSignIn.scanTheCodeOrGoToAndEnter", {
          address: (
            <Text style={styles.address}>
              {whereToTypeTheCode(anAddressAPhoneCanReach(grant.verificationUri, origin))}
            </Text>
          ),
          code: (
            <Text style={[styles.code, isStacked && styles.stackedCode]}>{grant.userCode}</Text>
          ),
        }).map((part, at) =>
          typeof part === "string" ? (
            <Text key={at.toString()} style={styles.step}>
              {part.trim()}
            </Text>
          ) : (
            <Fragment key={at.toString()}>{part}</Fragment>
          ),
        )}
        {problem === null ? null : <Text style={styles.problem}>{problem}</Text>}
      </View>
    </View>
  );
};

PhoneSignIn.displayName = "PhoneSignIn";

const styles = StyleSheet.create({
  waiting: {
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.space.md,
  },
  handoff: { flexDirection: "row", alignItems: "center", gap: tokens.space.xl },
  stacked: { flexDirection: "column", gap: tokens.space.lg },
  steps: { gap: tokens.space.sm, maxWidth: 720 },
  stackedSteps: { alignItems: "center" },
  step: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
  },
  address: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    lineHeight: lineFor(tokens.type.heading),
    fontWeight: "600",
  },
  code: {
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    lineHeight: lineFor(tokens.type.hero),
    fontWeight: "700",
    letterSpacing: 12,
    fontFamily: "Menlo",
  },
  stackedCode: { fontSize: tokens.type.title, lineHeight: lineFor(tokens.type.title) },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.danger,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
  },
});

export { PhoneSignIn };
