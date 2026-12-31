import { ChevronLeft, LogOut } from "@keyline-icons/react-native";
import { FlatList, StyleSheet, Text, View } from "react-native";
import type { ChoosingStep } from "@ValenceClient/profiles/ChoosingStep";
import { useCallback, useEffect, useRef, useState } from "react";
import { chooseProfile } from "@ValenceClient/profiles/chooseProfile";
import { checkThePassword } from "@ValenceClient/profiles/checkThePassword";
import { sayWhoseProfiles } from "@ValenceClient/profiles/sayWhoseProfiles";
import type { ProfileChoice } from "@ValenceClient/profiles/chooseProfile";
import { Button } from "@ValenceTv/components/Button/Button";
import { Face } from "@ValenceTv/components/Face/Face";
import { Rising } from "@ValenceTv/components/Rising/Rising";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { TextField } from "@ValenceTv/components/TextField/TextField";
import { PinPad } from "@ValenceTv/components/PinPad/PinPad";
import { useChoosingAPin } from "@ValenceClient/profiles/useChoosingAPin";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import { useReportSpot } from "@ValenceTv/layout/useReportSpot";
import { liftedSpot } from "@ValenceTv/layout/liftedSpot";
import { whereOnScreen } from "@ValenceTv/layout/whereOnScreen";
import type { Spot } from "@ValenceTv/components/Flight/Flight.types";
import { useMenuButton } from "@ValenceTv/navigation/useMenuButton";
import { LayersMark } from "@ValenceTv/components/LayersMark/LayersMark";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { ChooseProfileProps } from "@ValenceTv/screens/ChooseProfile/ChooseProfile.types";
import { t } from "@ValenceI18n/t";
import { PIN_DIGITS } from "@ValenceContracts/constants/PIN_DIGITS";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const FACE_SIZE = 200;
const PIN_FACE_SIZE = 180;

const MARK = { width: 76, height: 56 };

/**
 * Asks who is watching on the television, once it is signed in to an account more than one person
 * shares: the account's faces along the screen, and then a profile's PIN where it has one, pressed
 * on a pad of digits with the remote and sent the moment its last digit is in. The face picked
 * flies from the row to the head of the PIN screen, as the phone carries it there, and its name,
 * the pad and the way back rise in after it. Once a face is pressed, the others wait until it is
 * answered. An owner who needs a PIN chooses one here, and anybody who forgot theirs can set a new
 * one with the account's password.
 *
 * @param profiles - The profiles on the account.
 * @param onChosen - Told once one is chosen.
 * @param onLitBy - Told whose colour lights the screen: the face the remote is on, or the one
 *   whose PIN is being asked for.
 * @param onSignOut - Told to sign the account out of this television.
 * @param isArriving - Whether a face is still flying in, and so not yet drawn here.
 * @param isMarkArriving - Whether Valence's mark is still flying in, and so not yet drawn here.
 * @param onFaceAt - Told where the face flying in lands: the owner's, grown as the remote lands on
 *   it, as the account's face arrives from the way in, or the one on the PIN screen.
 * @param onPicked - Told which profile with a PIN was picked and where its face was, grown by the
 *   remote, for it to fly from onto the PIN screen.
 * @param onMarkAt - Told where Valence's mark sits here, for it to fly to.
 */
const ChooseProfile = ({
  profiles,
  onChosen,
  onLitBy,
  onSignOut,
  isArriving,
  isMarkArriving,
  onFaceAt,
  onPicked,
  onMarkAt,
}: ChooseProfileProps) => {
  const [faceAt, setFaceAt] = useState<Spot | null>(null);
  const [ownerAt, setOwnerAt] = useState<Spot | null>(null);
  const { ref: holdFace, onLayout: faceLaidOut } = useReportSpot(setFaceAt);
  const { ref: holdOwner, onLayout: ownerLaidOut } = useReportSpot(setOwnerAt);
  const { ref: holdPinFace, onLayout: pinFaceLaidOut } = useReportSpot(onFaceAt);
  const faceViews = useRef(new Map<string, View>());
  const personViews = useRef(new Map<string, View>());
  const isOwnerFirst = profiles[0]?.isOwner === true;

  useEffect(() => {
    if (faceAt !== null && ownerAt !== null) {
      onFaceAt(isOwnerFirst ? liftedSpot(faceAt, ownerAt, tokens.FOCUS_SCALE) : faceAt);
    }
  }, [faceAt, ownerAt, isOwnerFirst, onFaceAt]);
  const { ref: holdMark, onLayout: markLaidOut } = useReportSpot(onMarkAt);
  const [step, setStep] = useState<ChoosingStep>({ kind: "faces" });
  const [pin, setPin] = useState("");
  const choosing = useChoosingAPin();
  const [password, setPassword] = useState("");
  const [hasThePassword, setHasThePassword] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const isPicking = useRef(false);
  const passwordTurn = useRef(0);

  const { reset } = choosing;

  const clear = useCallback(() => {
    passwordTurn.current += 1;
    setIsAsking(false);
    setPin("");
    reset();
    setPassword("");
    setHasThePassword(false);
    setProblem(null);
  }, [reset]);

  const toFaces = useCallback(() => {
    isPicking.current = false;
    clear();
    setStep({ kind: "faces" });
  }, [clear]);

  useMenuButton(step.kind === "faces" ? null : toFaces);

  const settle = (profile: ViewerProfile, choice: ProfileChoice) => {
    isPicking.current = false;
    setIsAsking(false);

    switch (choice.kind) {
      case "chosen":
        onChosen();
        break;
      case "needsPin":
        setStep({ kind: "pin", profile });
        setPin("");
        choosing.reset();
        setProblem(choice.reason);
        break;
      case "needsNewPin":
        clear();
        setStep({ kind: "newPin", profile, why: choice.reason });
        break;
      case "needsPassword":
        clear();
        setStep({ kind: "forgot", profile, why: choice.reason });
        break;
      case "waiting":
      case "refused":
        setPin("");
        choosing.reset();
        setProblem(choice.reason);

        if (step.kind === "forgot") {
          setPassword("");
          setHasThePassword(false);
        }
        break;
    }
  };

  const flyToThePin = async (profile: ViewerProfile) => {
    const face = faceViews.current.get(profile.id);
    const person = personViews.current.get(profile.id);

    if (face !== undefined && person !== undefined) {
      const [faceIs, personIs] = await Promise.all([whereOnScreen(face), whereOnScreen(person)]);

      onPicked(profile, liftedSpot(faceIs, personIs, tokens.FOCUS_SCALE));
    }

    setStep({ kind: "pin", profile });
  };

  const ask = async (profile: ViewerProfile, proof: Parameters<typeof chooseProfile>[1]) => {
    setIsAsking(true);
    setProblem(null);
    settle(profile, await chooseProfile(profile.id, proof));
  };

  if (step.kind === "faces") {
    return (
      <View style={styles.screen}>
        <View
          ref={holdMark}
          collapsable={false}
          style={[styles.mark, isMarkArriving && styles.hidden]}
          onLayout={markLaidOut}
        >
          <LayersMark width={MARK.width} height={MARK.height} />
        </View>

        <Rising>
          <Text style={styles.title}>{sayWhoseProfiles(profiles)}</Text>
        </Rising>

        <FlatList
          horizontal
          data={profiles}
          keyExtractor={(profile) => profile.id}
          style={styles.faces}
          contentContainerStyle={styles.facesInside}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <Rising turn={1 + index} isArrived={isArriving && item.isOwner}>
              <Focusable
                label={item.name}
                hasPreferredFocus={index === 0}
                onFocus={() => {
                  onLitBy(item.colour);
                }}
                onPress={() => {
                  if (isPicking.current) {
                    return;
                  }

                  isPicking.current = true;
                  clear();

                  if (item.hasPin) {
                    void flyToThePin(item);
                  } else {
                    void ask(item, {});
                  }
                }}
              >
                {(isFocused) => (
                  <View
                    ref={(view) => {
                      remember(personViews.current, item.id, view);

                      if (item.isOwner) {
                        holdOwner(view);
                      }
                    }}
                    collapsable={false}
                    style={styles.person}
                    onLayout={item.isOwner ? ownerLaidOut : undefined}
                  >
                    <View style={item.needsAPin === true && styles.waiting}>
                      <View
                        ref={(view) => {
                          remember(faceViews.current, item.id, view);

                          if (item.isOwner) {
                            holdFace(view);
                          }
                        }}
                        collapsable={false}
                        style={item.isOwner && isArriving && styles.hidden}
                        onLayout={item.isOwner ? faceLaidOut : undefined}
                      >
                        <Face profile={item} size={FACE_SIZE} isFocused={isFocused} showsPin />
                      </View>
                    </View>
                    <Text style={[styles.name, isFocused && styles.nameFocused]}>{item.name}</Text>
                    {item.needsAPin === true ? (
                      <Text style={styles.waitingNote}>
                        {t("screens.profileFace.pinSetupRequired")}
                      </Text>
                    ) : null}
                  </View>
                )}
              </Focusable>
            </Rising>
          )}
        />

        {problem === null ? null : <Text style={styles.problem}>{problem}</Text>}

        <FocusGuide isRemembering style={styles.across}>
          <Rising turn={1 + profiles.length}>
            <Button
              label={t("common.signOut")}
              icon={LogOut}
              isIconAfter
              isPill
              variant="soft"
              isDisabled={isAsking}
              onPress={onSignOut}
            />
          </Rising>
        </FocusGuide>
      </View>
    );
  }

  const { profile } = step;
  const isSettingAPin = step.kind === "newPin" || step.kind === "forgot";
  const asksThePassword = step.kind === "forgot" && !hasThePassword;

  /**
   * Checks the account's password before the new PIN is asked for, so a wrong one is said at once,
   * keeping the button focusable while it is checked and ignoring presses meanwhile.
   */
  const takeThePassword = async () => {
    if (password === "" || isAsking) {
      return;
    }

    passwordTurn.current += 1;

    const turn = passwordTurn.current;

    setIsAsking(true);
    setProblem(null);

    const why = await checkThePassword(profile.id, password);

    if (turn !== passwordTurn.current) {
      return;
    }

    setIsAsking(false);

    if (why === null) {
      setHasThePassword(true);
    } else {
      setProblem(why);
    }
  };

  /**
   * Sends a PIN once all its digits are in: the PIN to open the profile, or a new one once it has
   * been typed twice alike.
   *
   * @param typed - The digits.
   */
  const send = (typed: string) => {
    if (!isSettingAPin) {
      void ask(profile, { pin: typed });

      return;
    }

    const newPin = choosing.full(typed);

    if (newPin !== null) {
      void ask(profile, step.kind === "forgot" ? { password, newPin } : { newPin });
    }
  };

  return (
    <View style={[styles.screen, styles.underTheMark]}>
      <View
        ref={holdMark}
        collapsable={false}
        style={[styles.mark, isMarkArriving && styles.hidden]}
        onLayout={markLaidOut}
      >
        <LayersMark width={MARK.width} height={MARK.height} />
      </View>

      <View style={styles.side}>
        <View
          ref={holdPinFace}
          collapsable={false}
          style={isArriving && styles.hidden}
          onLayout={pinFaceLaidOut}
        >
          <Face profile={profile} size={PIN_FACE_SIZE} showsPin />
        </View>

        <Rising turn={1}>
          <Text style={styles.heading}>
            {step.kind === "newPin" ? t("screens.whoIsWatching.choosePin") : profile.name}
          </Text>
        </Rising>

        {step.kind === "newPin" ? (
          <Rising turn={2}>
            <Text style={styles.note}>{step.why}</Text>
          </Rising>
        ) : asksThePassword ? (
          <Rising turn={2}>
            <Text style={styles.note}>
              {step.why ??
                t("screens.whoIsWatching.enterThePasswordToChoose", { name: profile.name })}
            </Text>
          </Rising>
        ) : null}

        <Rising turn={3} stretches>
          <View style={styles.form}>
            {asksThePassword ? (
              <>
                <TextField
                  key="password"
                  label={t("common.password")}
                  value={password}
                  onChange={(typed) => {
                    setProblem(null);
                    setPassword(typed);
                  }}
                  onSubmit={() => {
                    void takeThePassword();
                  }}
                  isSecret
                  hasPreferredFocus
                />

                {problem === null ? null : <Text style={styles.problem}>{problem}</Text>}

                <Button
                  label={t("common.continue")}
                  variant="secondary"
                  isWide
                  isDisabled={password === ""}
                  onPress={() => {
                    void takeThePassword();
                  }}
                />
              </>
            ) : (
              <>
                <Text style={styles.note}>
                  {!isSettingAPin
                    ? t("screens.whoIsWatching.pin")
                    : choosing.isAgain
                      ? t("screens.whoIsWatching.typeThePinAgain")
                      : t("screens.whoIsWatching.newPin")}
                </Text>

                <PinPad
                  value={isSettingAPin ? choosing.typed : pin}
                  digits={PIN_DIGITS}
                  onValueChange={(typed) => {
                    setProblem(null);

                    if (isSettingAPin) {
                      choosing.type(typed);
                    } else {
                      setPin(typed);
                    }
                  }}
                  onFull={send}
                  isWrong={problem !== null || choosing.isMismatched}
                  isDisabled={isAsking}
                  hasPreferredFocus
                />

                {choosing.isMismatched ? (
                  <Text style={styles.problem}>
                    {t("screens.whoIsWatching.thosePinsDoNotMatch")}
                  </Text>
                ) : null}

                {problem === null ? null : <Text style={styles.problem}>{problem}</Text>}
              </>
            )}

            {step.kind === "pin" ? (
              <FocusGuide isRemembering style={styles.across}>
                <Button
                  label={t("screens.whoIsWatching.forgotThePin")}
                  isPill
                  variant="soft"
                  onPress={() => {
                    clear();
                    setStep({ kind: "forgot", profile });
                  }}
                />
              </FocusGuide>
            ) : null}
          </View>
        </Rising>
      </View>

      <FocusGuide isRemembering style={styles.across}>
        <Rising turn={4}>
          <Button
            label={t("common.somebodyElse")}
            icon={ChevronLeft}
            isIconAfter
            isPill
            variant="soft"
            onPress={toFaces}
          />
        </Rising>
      </FocusGuide>
    </View>
  );
};

ChooseProfile.displayName = "ChooseProfile";

/**
 * Keeps a view under its profile, or lets it go once it is gone.
 *
 * @param views - The views kept.
 * @param id - Whose view it is.
 * @param view - The view, or nothing once it is gone.
 */
const remember = (views: Map<string, View>, id: string, view: View | null) => {
  if (view === null) {
    views.delete(id);
  } else {
    views.set(id, view);
  }
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.space.xl,
    paddingVertical: tokens.space.xl,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    lineHeight: lineFor(tokens.type.hero),
    fontWeight: "700",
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
  waiting: { opacity: 0.4 },
  waitingNote: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
  },
  nameFocused: { fontFamily: FONT_FAMILIES.sans, color: tokens.colours.text, fontWeight: "600" },
  side: { minWidth: 700, alignItems: "center", gap: tokens.space.md },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.title,
    lineHeight: lineFor(tokens.type.title),
    fontWeight: "700",
  },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    textAlign: "center",
  },
  form: { alignSelf: "stretch", gap: tokens.space.md, alignItems: "center" },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.danger,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    textAlign: "center",
  },
  hidden: { opacity: 0 },
  across: { alignSelf: "stretch", alignItems: "center" },
  mark: { position: "absolute", top: tokens.space.xl, alignSelf: "center" },
  underTheMark: { paddingTop: tokens.space.xl + MARK.height + tokens.space.lg },
});

export { ChooseProfile };
