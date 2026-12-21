import { ChevronLeft, ChevronRight, LogOut } from '@keyline-icons/react-native';
import type { ChoosingStep } from '@ValenceClient/profiles/ChoosingStep';
import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import Animated from 'react-native-reanimated';
import type { ReactNode } from 'react';
import { MARK_AT_THE_TOP_HIGH } from '@ValenceMobile/components/AMarkAtTheTop/MARK_AT_THE_TOP_HIGH';
import { Keyboard, StyleSheet, View } from 'react-native';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import { checkThePassword } from '@ValenceClient/profiles/checkThePassword';
import type { ProfileChoice } from '@ValenceClient/profiles/chooseProfile';
import { AFace } from '@ValenceMobile/components/AFace/AFace';
import { ARising } from '@ValenceMobile/components/ARising/ARising';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { TextField } from '@ValenceMobile/components/TextField/TextField';
import { APinEntry } from '@ValenceMobile/components/APinEntry/APinEntry';
import { useChoosingAPin } from '@ValenceClient/profiles/useChoosingAPin';
import { Words } from '@ValenceMobile/components/Words/Words';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { AWhoIsWatchingProps } from './AWhoIsWatching.types';
import { say } from '@ValenceI18n/say';
import { arrangeAroundTheOwner } from '@ValenceMobile/components/AWhoIsWatching/arrangeAroundTheOwner';
import { sayWhoseProfiles } from '@ValenceClient/profiles/sayWhoseProfiles';
import { AWayInLights } from '@ValenceMobile/components/AWayInLights/AWayInLights';
import { AFaceRow } from '@ValenceMobile/components/AWhoIsWatching/components/AFaceRow/AFaceRow';
import { THE_CARRIED } from '@ValenceMobile/carrying/THE_CARRIED';
import { MARK_TAG } from '@ValenceMobile/carrying/MARK_TAG';
import { faceTag } from '@ValenceMobile/carrying/faceTag';
import { STEP_GOES } from '@ValenceMobile/carrying/STEP_GOES';
import { STEP_GOES_FOR } from '@ValenceMobile/carrying/STEP_GOES_FOR';
import { STEP_MOVES } from '@ValenceMobile/carrying/STEP_MOVES';
import { useIsShortScreen } from '@ValenceMobile/hooks/useIsShortScreen';

const SHORT_FACE_SIDE = 96;

const styles = StyleSheet.create({
  asked: { alignItems: 'center', gap: 22 },
  shortAsked: { gap: 12 },
  asking: { alignSelf: 'stretch', gap: 14 },
  page: { flex: 1 },
  stretched: { alignSelf: 'stretch' },
  underTheMark: { height: MARK_AT_THE_TOP_HIGH },
  whole: { alignItems: 'center', gap: 28 },
});

/**
 * Asks who is watching on the phone, once somebody has signed in to an account more than one
 * person shares: the account's faces, and then a profile's PIN where it has one, a new PIN for an
 * owner who needs one, or the account's password and a new PIN for anybody who forgot theirs.
 *
 * A face carried in from the way in, or back from a PIN, lands on the same face in the row, so the
 * row is laid out where it stays rather than rising, for the face to land where it settles.
 *
 * @param profiles - The profiles on the account.
 * @param onChosen - Told once one is chosen.
 * @param onSignOut - Told to sign the account out of this phone.
 */
const AWhoIsWatching = ({ profiles, onChosen, onSignOut }: AWhoIsWatchingProps) => {
  const { arranged, ownerAt } = arrangeAroundTheOwner(profiles);
  const [middleId, setMiddleId] = useState<string | null>(null);
  const middle = arranged.find((one) => one.id === middleId) ?? arranged[ownerAt] ?? null;
  const middleAt = middle === null ? ownerAt : arranged.indexOf(middle);
  const [isLanding, setIsLanding] = useState(() =>
    arranged.some((one) => THE_CARRIED.now().flights.has(faceTag(one.id))),
  );

  const [step, setStep] = useState<ChoosingStep>({ kind: 'faces' });
  const [pin, setPin] = useState('');
  const choosing = useChoosingAPin();
  const [password, setPassword] = useState('');
  const [hasThePassword, setHasThePassword] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [wrongs, setWrongs] = useState(0);
  const asked = useRef(0);
  const isShort = useIsShortScreen();

  const clear = () => {
    setPin('');
    choosing.reset();
    setPassword('');
    setHasThePassword(false);
    setProblem(null);
  };

  /**
   * Carries a face from the faces to the page that asks for its PIN, where the faces are what is
   * showing, as a face with a PIN is carried the moment it is chosen.
   *
   * @param profile - The profile whose PIN is asked for.
   */
  const carryFromTheFaces = (profile: ViewerProfile) => {
    if (step.kind === 'faces') {
      THE_CARRIED.carry([faceTag(profile.id)]);
    }
  };

  const settle = (profile: ViewerProfile, choice: ProfileChoice, hadAPin: boolean) => {
    setIsAsking(false);

    if (choice.kind !== 'chosen' && hadAPin) {
      setWrongs((was) => was + 1);
      choosing.reset();
    }

    switch (choice.kind) {
      case 'chosen':
        if (hadAPin) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        THE_CARRIED.carry([MARK_TAG, faceTag(profile.id)]);
        onChosen();
        break;
      case 'needsPin':
        carryFromTheFaces(profile);
        setStep({ kind: 'pin', profile });
        setPin('');
        setProblem(choice.reason);
        break;
      case 'needsNewPin':
        clear();
        carryFromTheFaces(profile);
        setStep({ kind: 'newPin', profile, why: choice.reason });
        break;
      case 'needsPassword':
        clear();
        carryFromTheFaces(profile);
        setStep({ kind: 'forgot', profile, why: choice.reason });
        break;
      case 'waiting':
      case 'refused':
        setPin('');
        setProblem(choice.reason);

        if (step.kind === 'forgot') {
          setPassword('');
          setHasThePassword(false);
        }
        break;
    }
  };

  /**
   * Asks the server to open a profile with what was typed for it, and settles on its answer unless
   * somebody has moved on from the step it was asked from by then.
   *
   * @param profile - The profile to open.
   * @param proof - Its PIN, a new PIN or the account's password, where it needs one.
   */
  const ask = async (profile: ViewerProfile, proof: Parameters<typeof chooseProfile>[1]) => {
    asked.current += 1;

    const asking = asked.current;

    setIsAsking(true);
    setProblem(null);

    const choice = await chooseProfile(profile.id, proof);

    if (asking === asked.current) {
      settle(profile, choice, proof?.pin !== undefined || proof?.newPin !== undefined);
    }
  };

  /**
   * Checks the account's password before the new PIN is asked for, so a wrong one is said at once,
   * unless somebody has moved on by the time it is answered.
   *
   * @param profile - Whose PIN was forgotten.
   */
  const takeThePassword = async (profile: ViewerProfile) => {
    Keyboard.dismiss();
    asked.current += 1;

    const asking = asked.current;

    setIsAsking(true);
    setProblem(null);

    const why = await checkThePassword(profile.id, password);

    if (asking !== asked.current) {
      return;
    }

    setIsAsking(false);

    if (why === null) {
      setHasThePassword(true);
    } else {
      setProblem(why);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  /**
   * Stops waiting on whatever was being asked, so an answer that comes after somebody moved on from
   * the step it was asked from is ignored.
   */
  const stopAsking = () => {
    asked.current += 1;
    setIsAsking(false);
  };

  /**
   * Draws a step of the picker over the way in's lights, so the picker is lit as the wall and the
   * password are, leaving room at the top for Valence's mark, which whoever holds the picker draws
   * over it.
   *
   * @param screen - The step.
   * @returns It, lit.
   */
  const lit = (screen: ReactNode) => (
    <View style={styles.page}>
      <AWayInLights profile={step.kind === 'faces' ? middle : step.profile} />

      {screen}
    </View>
  );

  /**
   * Opens a profile, or asks for its PIN first where it has one, carrying its face from the row to
   * the PIN.
   *
   * @param profile - The profile chosen.
   */
  const choose = (profile: ViewerProfile) => {
    clear();

    if (!profile.hasPin) {
      void ask(profile, {});

      return;
    }

    THE_CARRIED.carry([faceTag(profile.id)]);
    setStep({ kind: 'pin', profile });
  };

  if (step.kind === 'faces') {
    return lit(
      <Screen
        scrolls
        centres
        isNarrow
        holdsStillWhileItFits
        isSeeThrough
        foot={
          <ARising turn={2}>
            <Button tone="ghost" icon={LogOut} isDisabled={isAsking} onPress={onSignOut}>
              {say('common.signOut')}
            </Button>
          </ARising>
        }
      >
        <View style={styles.whole}>
          <ARising key="faces-title">
            <Words size="title" isCentred>
              {sayWhoseProfiles(profiles)}
            </Words>
          </ARising>

          <ARising key="faces-row" turn={1} isArrived={isLanding}>
            <AFaceRow
              profiles={arranged}
              startAt={middleAt}
              onCentred={(profile) => {
                setMiddleId(profile.id);
              }}
              drawFace={(profile, { side, isCentred, bringIn }) => (
                <Button
                  tone="bare"
                  dims
                  label={
                    profile.isKids
                      ? say('screens.profileFace.nameKidsProfile', { name: profile.name })
                      : profile.name
                  }
                  isDisabled={isAsking}
                  onPress={() => {
                    if (!isCentred) {
                      bringIn();

                      return;
                    }

                    choose(profile);
                  }}
                >
                  <AFace profile={profile} side={side} showsPin isCarried />
                </Button>
              )}
            />
          </ARising>

          {problem === null ? null : <Words tone="danger">{problem}</Words>}

          <ARising key="faces-continue" turn={2}>
            <Button
              tone="bold"
              icon={ChevronRight}
              isBusy={isAsking}
              isDisabled={middle === null}
              onPress={() => {
                if (middle !== null) {
                  choose(middle);
                }
              }}
            >
              {say('common.continue')}
            </Button>
          </ARising>
        </View>
      </Screen>,
    );
  }

  const { profile } = step;
  const isSettingAPin = step.kind === 'newPin' || step.kind === 'forgot';
  const asksThePassword = step.kind === 'forgot' && !hasThePassword;
  const page = asksThePassword ? 'password' : step.kind;
  const title = step.kind === 'newPin' ? say('screens.whoIsWatching.choosePin') : profile.name;
  const description =
    step.kind === 'newPin'
      ? step.why
      : asksThePassword
        ? (step.why ??
          say('screens.whoIsWatching.enterThePasswordToChoose', { name: profile.name }))
        : null;

  /**
   * Turns to setting a new PIN with the account's password, for somebody who forgot theirs.
   */
  const forgetThePin = () => {
    stopAsking();
    clear();
    setStep({ kind: 'forgot', profile });
  };

  /**
   * Sends a PIN once all four digits are in: the PIN to open the profile, or a new one once it has
   * been typed twice alike.
   *
   * @param typed - The four digits.
   */
  const sendThe = (typed: string) => {
    if (!isSettingAPin) {
      void ask(profile, { pin: typed });

      return;
    }

    const newPin = choosing.full(typed);

    if (newPin === null) {
      return;
    }

    void ask(profile, step.kind === 'forgot' ? { password, newPin } : { newPin });
  };

  return lit(
    <Screen scrolls centres isNarrow holdsStillWhileItFits isSeeThrough>
      <View style={[styles.asked, isShort && styles.shortAsked]}>
        <View style={styles.underTheMark} />

        <Animated.View layout={STEP_MOVES}>
          <AFace
            profile={profile}
            isLarge
            {...(isShort ? { side: SHORT_FACE_SIDE } : {})}
            showsPin
            isCarried
          />
        </Animated.View>

        <Animated.View key={`title-${title}`} layout={STEP_MOVES} exiting={STEP_GOES}>
          <ARising>
            <Words size="title" isCentred>
              {title}
            </Words>
          </ARising>
        </Animated.View>

        {description === null ? null : (
          <Animated.View key={`description-${page}`} layout={STEP_MOVES} exiting={STEP_GOES}>
            <ARising turn={1} after={STEP_GOES_FOR}>
              <Words tone="muted" isCentred>
                {description}
              </Words>
            </ARising>
          </Animated.View>
        )}

        <Animated.View
          key={`asking-${page}`}
          layout={STEP_MOVES}
          exiting={STEP_GOES}
          style={styles.stretched}
        >
          <ARising turn={2} after={STEP_GOES_FOR} stretches>
            <View style={styles.asking}>
              {asksThePassword ? (
                <>
                  <TextField
                    label={say('common.password')}
                    value={password}
                    onValueChange={(typed) => {
                      setProblem(null);
                      setPassword(typed);
                    }}
                    placeholder={say('common.password')}
                    isSecret
                    fills="password"
                    onSubmit={() => {
                      if (password !== '' && !isAsking) {
                        void takeThePassword(profile);
                      }
                    }}
                  />

                  {problem === null ? null : (
                    <Words tone="danger" isCentred>
                      {problem}
                    </Words>
                  )}

                  <Button
                    tone="bold"
                    icon={ChevronRight}
                    isDisabled={password === ''}
                    isBusy={isAsking}
                    onPress={() => {
                      void takeThePassword(profile);
                    }}
                  >
                    {say('common.continue')}
                  </Button>
                </>
              ) : (
                <APinEntry
                  label={
                    !isSettingAPin
                      ? say('screens.whoIsWatching.pin')
                      : choosing.isAgain
                        ? say('screens.whoIsWatching.typeThePinAgain')
                        : say('screens.whoIsWatching.newPin')
                  }
                  value={isSettingAPin ? choosing.typed : pin}
                  onValueChange={(typed) => {
                    setProblem(null);

                    if (isSettingAPin) {
                      choosing.type(typed);
                    } else {
                      setPin(typed);
                    }
                  }}
                  onFull={sendThe}
                  error={
                    problem ??
                    (choosing.isMismatched
                      ? say('screens.whoIsWatching.thosePinsDoNotMatch')
                      : null)
                  }
                  wrongs={wrongs + choosing.misses}
                  isAccepted={false}
                  isBusy={isAsking}
                  corner={
                    isShort && step.kind === 'pin'
                      ? { label: say('screens.whoIsWatching.forgotThePin'), onPress: forgetThePin }
                      : undefined
                  }
                />
              )}

              {step.kind === 'pin' && !isShort ? (
                <Button tone="ghost" onPress={forgetThePin}>
                  {say('screens.whoIsWatching.forgotThePin')}
                </Button>
              ) : null}

              <Button
                tone="ghost"
                icon={ChevronLeft}
                onPress={() => {
                  stopAsking();
                  THE_CARRIED.carry([faceTag(profile.id)]);
                  setIsLanding(true);
                  clear();
                  setStep({ kind: 'faces' });
                }}
              >
                {say('common.somebodyElse')}
              </Button>
            </View>
          </ARising>
        </Animated.View>
      </View>
    </Screen>,
  );
};

AWhoIsWatching.displayName = 'AWhoIsWatching';

export { AWhoIsWatching };
