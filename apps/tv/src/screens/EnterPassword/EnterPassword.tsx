import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, KeyRound, Smartphone } from '@keyline-icons/react-native';
import { signInAsProfile } from '@ValenceClient/profiles/fetchEveryone';
import { verifyBackupCode, verifyTotp } from '@ValenceClient/session/auth';
import { askForPasswordReset } from '@ValenceClient/session/askForPasswordReset';
import { useCanResetPassword } from '@ValenceClient/about/useCanResetPassword';
import { theServersOrigin } from '@ValenceTv/platform/theServersOrigin';
import { Face } from '@ValenceTv/components/Face/Face';
import { Rising } from '@ValenceTv/components/Rising/Rising';
import { PhoneSignIn } from '@ValenceTv/components/PhoneSignIn/PhoneSignIn';
import { Button } from '@ValenceTv/components/Button/Button';
import { TextField } from '@ValenceTv/components/TextField/TextField';
import { holdTheSession } from '@ValenceTv/session/holdTheSession';
import { useReportSpot } from '@ValenceTv/layout/useReportSpot';
import { LayersMark } from '@ValenceTv/components/LayersMark/LayersMark';
import { OVER_THE_LIGHTS } from '@ValenceTv/theme/OVER_THE_LIGHTS';
import { lineFor } from '@ValenceTv/theme/lineFor';
import { tokens } from '@ValenceTv/theme/tokens';
import type { EnterPasswordProps } from './EnterPassword.types';
import { useIsDemoServer } from '@ValenceClient/about/useIsDemoServer';
import { say } from '@ValenceI18n/say';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

const RESET_PAGE = '/reset-password';

/**
 * Signs in the face that was picked, two ways side by side: its password on the left — and then the
 * code from its authenticator, or one of its backup codes, where the account asks for one too — or,
 * on the right, a code to scan with a phone that is already signed in. Somebody who has forgotten
 * the password can have a reset link sent to the account's email, where the server sends email.
 * Where they are let in but who is signed in cannot then be read, it says the server could not be
 * reached, to try again.
 *
 * @param profile - Who is signing in.
 * @param onSignedIn - Told once they are in, with where their face and Valence's mark are, for them
 *   to fly on from, and answering whether who is signed in could be read.
 * @param onBack - Told when somebody would rather pick someone else.
 * @param isArriving - Whether their face and the mark are still flying in, and so not yet drawn.
 * @param onFaceAt - Told where their face sits here, for it to fly to.
 * @param onMarkAt - Told where Valence's mark sits here, for it to fly to.
 */
const EnterPassword = ({
  profile,
  onSignedIn,
  onBack,
  isArriving,
  onFaceAt,
  onMarkAt,
}: EnterPasswordProps) => {
  const isDemoServer = useIsDemoServer();
  const canReset = useCanResetPassword();
  const hasWalkedIn = useRef(false);
  const { ref: holdFace, onLayout: faceLaidOut, whereNow: whereFaceIs } = useReportSpot(onFaceAt);
  const { ref: holdMark, onLayout: markLaidOut, whereNow: whereMarkIs } = useReportSpot(onMarkAt);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [isTotp, setIsTotp] = useState(true);
  const [reset, setReset] = useState<'idle' | 'asking' | 'sent' | 'failed'>('idle');
  const [problem, setProblem] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  const settle = async (isIn: boolean, refusal: string) => {
    if (!isIn) {
      setProblem(refusal);
      setIsAsking(false);

      return;
    }

    await holdTheSession();
    const [faceAt, markAt] = await Promise.all([whereFaceIs(), whereMarkIs()]);

    if (!(await onSignedIn({ face: faceAt, mark: markAt }))) {
      setProblem(say('common.couldNotReachTheServerCheck'));
      setIsAsking(false);
    }
  };

  const inByPhone = () => {
    void Promise.all([whereFaceIs(), whereMarkIs()])
      .then(([faceAt, markAt]) => onSignedIn({ face: faceAt, mark: markAt }))
      .then((isRead) => {
        if (!isRead) {
          setProblem(say('common.couldNotReachTheServerCheck'));
        }
      });
  };

  const signIn = async () => {
    if (password === '' || isAsking) {
      return;
    }

    setIsAsking(true);
    setProblem(null);

    const answer = await signInAsProfile(profile.id, password);

    if (answer.kind === 'needsCode') {
      setNeedsCode(true);
      setIsAsking(false);

      return;
    }

    await settle(answer.kind === 'signedIn', answer.kind === 'refused' ? answer.reason : '');
  };

  const latestSettle = useRef(settle);

  useEffect(() => {
    latestSettle.current = settle;
  });

  useEffect(() => {
    if (!isDemoServer || hasWalkedIn.current) {
      return;
    }

    hasWalkedIn.current = true;
    setIsAsking(true);
    void signInAsProfile(profile.id, '').then((answer) =>
      latestSettle.current(
        answer.kind === 'signedIn',
        answer.kind === 'refused' ? answer.reason : '',
      ),
    );
  }, [isDemoServer, profile.id]);

  const confirmCode = async () => {
    const said = code.trim();

    if (said === '' || isAsking) {
      return;
    }

    setIsAsking(true);
    setProblem(null);

    const accepted = await (isTotp ? verifyTotp(said) : verifyBackupCode(said)).catch(() => null);

    if (accepted === null) {
      setProblem(say('common.couldNotReachTheServerCheck'));
      setIsAsking(false);

      return;
    }

    await settle(
      accepted,
      isTotp ? say('common.thatCodeIsNotValidTry') : say('common.thatBackupCodeIsNotValid'),
    );
  };

  const askForAReset = async () => {
    const server = theServersOrigin();

    if (server === null) {
      setReset('failed');

      return;
    }

    setReset('asking');

    const isTaken = await askForPasswordReset(
      { profileId: profile.id },
      new URL(RESET_PAGE, server).toString(),
    );

    setReset(isTaken ? 'sent' : 'failed');
  };

  return (
    <View style={styles.screen}>
      <View
        ref={holdMark}
        collapsable={false}
        style={[styles.mark, isArriving && styles.hidden]}
        onLayout={markLaidOut}
      >
        <LayersMark width={MARK.width} height={MARK.height} />
      </View>

      <View style={styles.choices}>
        <View style={styles.side}>
          <View
            ref={holdFace}
            collapsable={false}
            style={isArriving && styles.hidden}
            onLayout={faceLaidOut}
          >
            <Face profile={profile} size={180} />
          </View>

          <Rising after={ARRIVES_AFTER_MS}>
            <Text style={styles.name}>{profile.name}</Text>
          </Rising>

          <Rising after={ARRIVES_AFTER_MS} turn={1} stretches>
            <View style={styles.form}>
              {needsCode ? (
                <>
                  <Text style={styles.note}>
                    {isTotp
                      ? say('common.enterTheCurrentCodeFromYour')
                      : say('common.enterOneOfTheBackupCodes')}
                  </Text>
                  <TextField
                    key={isTotp ? 'code' : 'backup'}
                    label={isTotp ? say('common.authenticatorCode') : say('common.backupCode')}
                    value={code}
                    onChange={setCode}
                    onSubmit={() => {
                      void confirmCode();
                    }}
                    keyboardType={isTotp ? 'number-pad' : 'default'}
                    hasPreferredFocus
                  />
                </>
              ) : (
                <TextField
                  key="password"
                  label={say('common.password')}
                  value={password}
                  onChange={setPassword}
                  onSubmit={() => {
                    void signIn();
                  }}
                  isSecret
                  hasPreferredFocus
                />
              )}

              {problem === null ? null : <Text style={styles.problem}>{problem}</Text>}

              <Button
                label={
                  isAsking
                    ? say('tv.enterPassword.signingIn')
                    : needsCode
                      ? say('common.continue')
                      : say('screens.profileGate.signIn')
                }
                variant="secondary"
                isWide
                isDisabled={isAsking || (needsCode ? code.trim() === '' : password === '')}
                onPress={() => {
                  void (needsCode ? confirmCode() : signIn());
                }}
              />

              {needsCode ? (
                <Button
                  label={
                    isTotp
                      ? say('common.useABackupCodeInstead')
                      : say('common.useMyAuthenticatorAppInstead')
                  }
                  icon={isTotp ? KeyRound : Smartphone}
                  isIconAfter
                  isPill
                  variant="soft"
                  onPress={() => {
                    setIsTotp((was) => !was);
                    setCode('');
                    setProblem(null);
                  }}
                />
              ) : !canReset ? (
                <Text style={styles.note}>{say('common.askYourServerAdminForANewPassword')}</Text>
              ) : reset === 'sent' ? (
                <Text style={styles.note}>
                  {say('phone.askForThePassword.aLinkIsOnItsWay', { name: profile.name })}
                </Text>
              ) : (
                <Button
                  label={say('common.forgotYourPassword')}
                  isPill
                  variant="soft"
                  isLoading={reset === 'asking'}
                  onPress={() => {
                    void askForAReset();
                  }}
                />
              )}

              {reset === 'failed' && !needsCode ? (
                <Text style={styles.problem}>{say('error.common.thatCouldNotBeDone')}</Text>
              ) : null}
            </View>
          </Rising>
        </View>

        <Rising after={ARRIVES_AFTER_MS} turn={2} stretches>
          <View style={styles.between}>
            <View style={styles.rule} />
            <Text style={styles.or}>{say('tv.enterPassword.or')}</Text>
            <View style={styles.rule} />
          </View>
        </Rising>

        <Rising after={ARRIVES_AFTER_MS} turn={3}>
          <View style={styles.side}>
            <Text style={styles.heading}>{say('common.signInWithYourPhone')}</Text>
            <PhoneSignIn onSignedIn={inByPhone} isStacked />
          </View>
        </Rising>
      </View>

      <Rising after={ARRIVES_AFTER_MS} turn={4}>
        <Button
          label={say('common.somebodyElse')}
          icon={ChevronLeft}
          isIconAfter
          isPill
          variant="soft"
          onPress={onBack}
        />
      </Rising>
    </View>
  );
};

EnterPassword.displayName = 'EnterPassword';

const MARK = { width: 76, height: 56 };

const ARRIVES_AFTER_MS = 100;

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  mark: { position: 'absolute', top: tokens.space.xl, alignSelf: 'center' },
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.space.md,
  },
  choices: { flexDirection: 'row', alignItems: 'center', gap: tokens.space.xl },
  side: { width: 700, alignItems: 'center', gap: tokens.space.md },
  between: { flex: 1, alignItems: 'center', gap: tokens.space.sm },
  rule: { flex: 1, width: 2, backgroundColor: 'rgba(255,255,255,0.15)' },
  or: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
  },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    lineHeight: lineFor(tokens.type.heading),
    fontWeight: '700',
  },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.title,
    lineHeight: lineFor(tokens.type.title),
    fontWeight: '700',
  },
  form: { alignSelf: 'stretch', gap: tokens.space.md, alignItems: 'center' },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    textAlign: 'center',
  },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.danger,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
  },
});

export { EnterPassword };
