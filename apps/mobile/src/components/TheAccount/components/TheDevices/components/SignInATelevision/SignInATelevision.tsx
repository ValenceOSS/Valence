import { ArrowRight, Check, ScanQrCode, Settings, Tv, X } from "@keyline-icons/react-native";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { answerDeviceRequest, readDeviceRequest } from "@ValenceClient/session/auth";
import type { DeviceRequest } from "@ValenceClient/session/auth";
import { isKodiAsking } from "@ValenceClient/session/isKodiAsking";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { theCodeInAScan } from "@ValenceClient/session/theCodeInAScan";
import { tidyTheCode } from "@ValenceCore/functions/tidyTheCode";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { AStepCard } from "@ValenceMobile/components/AStepCard/AStepCard";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Words } from "@ValenceMobile/components/Words/Words";
import { scanACode } from "@ValenceMobile/platform/scanACode";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import type { SignInATelevisionProps } from "@ValenceMobile/components/TheAccount/components/TheDevices/components/SignInATelevision/SignInATelevision.types";

type Standing = "asking" | "reading" | "waiting" | "allowed" | "refused" | "wrong";

type Trouble = "notATelevision" | "typeTheCode" | "noCamera" | "noScanner";

const TROUBLE: Record<Trouble, string> = {
  notATelevision: t("phone.theDevices.signInATelevision.thatQRCodeIsNotOne"),
  typeTheCode: t("phone.theDevices.signInATelevision.typeTheCodeTheTelevisionShows"),
  noCamera: t("phone.theDevices.signInATelevision.valenceMayNotUseTheCamera"),
  noScanner: t("phone.theDevices.signInATelevision.thisDeviceCannotScanCodesType"),
};

const A_HOST = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)/iu;

const styles = StyleSheet.create({
  section: { gap: 12, padding: 16 },
});

/**
 * The host an address names, lower-cased, for telling whether two addresses are one server.
 *
 * @param address - The address.
 * @returns Its host, or null where it names none.
 */
const hostOf = (address: string | null): string | null =>
  address === null ? null : (A_HOST.exec(address)?.[1]?.toLowerCase() ?? null);

/**
 * The phone's half of signing a television in, as the web's page for it has it: the code the
 * television shows — typed, or read off its QR code with the camera — checked against the server,
 * then a plain yes or no.
 *
 * Turning it down is offered as plainly as letting it in, because somebody who was not expecting to
 * be asked is the case this exists for.
 *
 * Opened from a television's QR code scanned with the camera, it starts with that code already
 * asked about; where the code is not this server's, it says which server the television was asking.
 *
 * @param startsWith - A code to ask about straight away, where one came with the page.
 * @param askedFrom - The server the television asked, where the code came from a link.
 */
const SignInATelevision = ({ startsWith, askedFrom = null }: SignInATelevisionProps) => {
  const [typed, setTyped] = useState(startsWith ?? "");
  const [standing, setStanding] = useState<Standing>("asking");
  const [isAnswering, setIsAnswering] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [asking, setAsking] = useState<DeviceRequest["asking"]>(null);
  const [hasStepped, setHasStepped] = useState(false);

  const check = async (code: string) => {
    setTrouble(null);
    setStanding("reading");

    const found = await readDeviceRequest(code);

    setAsking(found?.asking ?? null);
    setHasStepped(true);
    setStanding(found?.status === "pending" ? "waiting" : "wrong");
  };

  const elsewhere =
    askedFrom !== null && hostOf(askedFrom) !== hostOf(platformInUse().serverAddress())
      ? hostOf(askedFrom)
      : null;

  useEffect(() => {
    if (startsWith !== undefined && tidyTheCode(startsWith) !== "") {
      void check(tidyTheCode(startsWith));
    }
  }, [startsWith]);

  const scan = async () => {
    const scanned = await scanACode();

    if (scanned.kind === "closed") {
      return;
    }

    if (scanned.kind !== "read") {
      setTrouble(scanned.kind === "refused" ? "noCamera" : "noScanner");

      return;
    }

    const code = theCodeInAScan(scanned.text);

    if (code === null) {
      setTrouble(hostOf(scanned.text.trim()) === null ? "notATelevision" : "typeTheCode");

      return;
    }

    setTyped(code);
    await check(code);
  };

  const answer = async (isAllowed: boolean) => {
    setIsAnswering(true);

    const recorded = await answerDeviceRequest(tidyTheCode(typed), isAllowed);

    setIsAnswering(false);
    setHasStepped(true);
    setStanding(!recorded ? "wrong" : isAllowed ? "allowed" : "refused");
  };

  const isKodi = isKodiAsking(asking);

  const again = () => {
    setTyped("");
    setTrouble(null);
    setHasStepped(true);
    setStanding("asking");
  };

  const isDone = standing === "allowed" || standing === "refused";
  const step = isDone ? "done" : standing === "waiting" ? "waiting" : "asking";

  return step === "done" ? (
    <AStepCard key="done" isArrived={!hasStepped}>
      <AGroup>
        <View style={styles.section}>
          <Words>
            {standing === "allowed"
              ? isKodi
                ? t("phone.theDevices.signInATelevision.doneKodiWillBeSignedIn")
                : t("phone.theDevices.signInATelevision.doneTheTelevisionShouldBeWatching")
              : isKodi
                ? t("phone.theDevices.signInATelevision.declinedKodiWasNotSignedIn")
                : t("phone.theDevices.signInATelevision.turnedDownNothingWasSignedIn")}
          </Words>
        </View>
        <AnAccountRow
          icon={Tv}
          says={t("phone.theDevices.signInATelevision.anotherTelevision")}
          onPress={again}
        />
      </AGroup>
    </AStepCard>
  ) : step === "waiting" ? (
    <AStepCard key="waiting" isArrived={!hasStepped}>
      <AGroup>
        <View style={styles.section}>
          <Words isStrong>
            {isKodi ? t("common.kodiIsAskingToSignIn") : t("common.aTelevisionIsAskingToSign")}
          </Words>
          {asking === null ? null : (
            <Words tone="muted">
              {t("common.deviceThroughClient", {
                device: translateMessage(asking.device),
                client: translateMessage(asking.client),
              })}
            </Words>
          )}
          {asking?.address === null || asking?.address === undefined ? null : (
            <Words size="small" tone="muted">
              {t("common.askedFromAddress", { address: asking.address })}
            </Words>
          )}
        </View>
        <AnAccountRow
          icon={Check}
          says={t("common.yesThatIsMine")}
          isBusy={isAnswering}
          onPress={() => {
            void answer(true);
          }}
        />
        <AnAccountRow
          icon={X}
          says={t("common.noIDidNotAskFor")}
          isDisabled={isAnswering}
          onPress={() => {
            void answer(false);
          }}
        />
      </AGroup>
    </AStepCard>
  ) : (
    <AStepCard key="asking" isArrived={!hasStepped}>
      <AGroup>
        <View style={styles.section}>
          <Words tone="muted">
            {t("phone.theDevices.signInATelevision.aTelevisionShowingACodeCan")}
          </Words>
          <TextField
            label={t("common.theCodeOnTheTelevision")}
            value={typed}
            onValueChange={setTyped}
            placeholder="ABCD-1234"
            onSubmit={() => {
              if (tidyTheCode(typed) !== "") {
                void check(tidyTheCode(typed));
              }
            }}
            action={{
              icon: ScanQrCode,
              label: t("phone.theDevices.signInATelevision.scanTheQRCode"),
              onPress: () => {
                void scan();
              },
            }}
          />
          {trouble === null ? null : <Words tone="danger">{TROUBLE[trouble]}</Words>}
          {standing === "wrong" ? (
            <Words tone="danger">
              {elsewhere === null
                ? t("common.thatCodeHasRunOutOr")
                : t("phone.theDevices.signInATelevision.thatTelevisionIsAskingElsewhereAnd", {
                    elsewhere,
                  })}
            </Words>
          ) : null}
        </View>
        {trouble === "noCamera" ? (
          <AnAccountRow
            icon={Settings}
            says={t("phone.theDevices.signInATelevision.openSettings")}
            onPress={() => {
              void Linking.openSettings();
            }}
          />
        ) : null}
        <AnAccountRow
          icon={ArrowRight}
          says={t("common.continue")}
          isBusy={standing === "reading"}
          isDisabled={tidyTheCode(typed) === ""}
          onPress={() => {
            void check(tidyTheCode(typed));
          }}
        />
      </AGroup>
    </AStepCard>
  );
};

SignInATelevision.displayName = "SignInATelevision";

export { SignInATelevision };
