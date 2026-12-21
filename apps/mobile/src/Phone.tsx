import { TheAskingSheet } from '@ValenceMobile/components/TheAskingSheet/TheAskingSheet';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { buildQueryClient } from '@ValenceClient/query/queryClient';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { rememberServerAddress } from '@ValenceClient/session/serverAddress';
import { chosenTheme } from '@ValenceClient/shell/theme';
import { theThemeToDrawIn } from '@ValenceMobile/theme/theThemeToDrawIn';
import { installPhonePlatform } from '@ValenceMobile/platform/installPhonePlatform';
import { whatThePhoneRemembers } from '@ValenceMobile/platform/whatThePhoneRemembers';
import { holdThisPhoneUpright } from '@ValenceMobile/platform/holdThisPhoneUpright';
import { refetchWhenThePhoneWakes } from '@ValenceMobile/platform/refetchWhenThePhoneWakes';
import { ASplash } from '@ValenceMobile/components/ASplash/ASplash';
import { THE_FIRST_SCREEN_IS_READY } from '@ValenceMobile/components/ASplash/THE_FIRST_SCREEN_IS_READY';
import { TheFirstScreenWatch } from '@ValenceMobile/components/ASplash/components/TheFirstScreenWatch/TheFirstScreenWatch';
import { TheCarrying } from '@ValenceMobile/components/TheCarrying/TheCarrying';
import { THE_CARRIED } from '@ValenceMobile/carrying/THE_CARRIED';
import { MARK_TAG } from '@ValenceMobile/carrying/MARK_TAG';
import { TheStatusBar } from '@ValenceMobile/components/TheStatusBar/TheStatusBar';
import { TheChosenAppearance } from '@ValenceMobile/components/TheChosenAppearance/TheChosenAppearance';
import { TheHousehold } from '@ValenceMobile/components/TheHousehold/TheHousehold';
import { IfThisAppIsOn } from '@ValenceMobile/components/IfThisAppIsOn/IfThisAppIsOn';
import { speakTheKeptWords } from '@ValenceClient/language/speakTheKeptWords';
import { catchUpOnLanguage } from '@ValenceClient/language/catchUpOnLanguage';
import { useNewWords } from '@ValenceClient/language/useNewWords';
import { thisDevicesLanguages } from '@ValenceClient/language/thisDevicesLanguages';
import { layOutFor } from '@ValenceNative/language/layOutFor';

const styles = StyleSheet.create({ whole: { flex: 1 } });
import { WhereIsYourValence } from '@ValenceMobile/components/WhereIsYourValence/WhereIsYourValence';

const answers = buildQueryClient();

/**
 * Valence on a phone.
 *
 * Waits for the platform before drawing anything. Everything below reads preferences as though the
 * answer were already there, and on a phone it is not until storage has been read once — so this
 * holds the screen for that one read rather than letting half the application ask questions
 * nothing can answer yet.
 *
 * Which screen follows is a question of whether this phone knows where its Valence is, not of
 * whether anybody is signed in. A phone with no server has nothing to sign in to.
 * The server it knows is counted as one it has used, as the desktop counts it, so it is offered
 * again when somebody goes looking for a different one.
 *
 * What it holds the screen with follows the phone's own light or dark until the storage has been
 * read, and the theme chosen in it from then on. The mark flying between screens is drawn above
 * it, so the splash's mark is never covered by the card it leaves.
 *
 * It speaks the phone's language from the first frame, in the words it kept from its server last
 * time, and asks the server for them again once it knows where the server is; where they changed,
 * everything is drawn again in them. Arabic and Hebrew lay it out right to left from the next
 * launch, which is when React Native settles which way an app runs.
 *
 * The phone is held upright from here on. Only a film is worth turning it for, and the screen
 * showing one asks for that itself.
 *
 * Asking for a different server forgets the one this phone was on, so it is asked where its Valence
 * is again from then on, even after it is closed, rather than going back to the server it left.
 */
const Phone = () => {
  const [isReady, setIsReady] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isHomeReady, setIsHomeReady] = useState(false);
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [isSplashGone, setIsSplashGone] = useState(false);
  const wordsDrawn = useNewWords();
  const scheme = useColorScheme();

  const homeIsReady = useCallback(() => {
    setIsHomeReady(true);
  }, []);

  const splashDone = useCallback(() => {
    setIsSplashDone(true);
  }, []);

  const splashGone = useCallback(() => {
    setIsSplashGone(true);
  }, []);

  const lookElsewhere = useCallback(() => {
    THE_CARRIED.carry([MARK_TAG]);
    rememberServerAddress(null);
    setIsAsking(true);
  }, []);

  useEffect(() => {
    void holdThisPhoneUpright();
    refetchWhenThePhoneWakes();
    void whatThePhoneRemembers().then((held) => {
      installPhonePlatform(held);

      const language = speakTheKeptWords(thisDevicesLanguages());

      layOutFor(language);

      const known = platformInUse().serverAddress();

      if (known !== null) {
        rememberServerAddress(known);
      }

      setAddress(known);
      setIsReady(true);
    });
  }, []);

  useEffect(() => {
    if (!isReady || address === null) {
      return;
    }

    void catchUpOnLanguage();
  }, [isReady, address]);

  return (
    <GestureHandlerRootView style={styles.whole}>
      <SafeAreaProvider>
        {isReady ? (
          <QueryClientProvider key={wordsDrawn} client={answers}>
            <THE_FIRST_SCREEN_IS_READY.Provider value={homeIsReady}>
              {address === null || isAsking ? (
                <WhereIsYourValence
                  onChosen={(chosen) => {
                    THE_CARRIED.carry([MARK_TAG]);
                    rememberServerAddress(chosen);
                    setAddress(chosen);
                    setIsAsking(false);
                    void answers.invalidateQueries();
                  }}
                />
              ) : (
                <IfThisAppIsOn onElsewhere={lookElsewhere}>
                  <TheHousehold onElsewhere={lookElsewhere} />
                </IfThisAppIsOn>
              )}
              <TheChosenAppearance />
              <TheAskingSheet />
              <TheStatusBar />
              <TheFirstScreenWatch
                hasServer={address !== null && !isAsking}
                isHomeReady={isHomeReady}
                onReady={splashDone}
              />
              <TheCarrying />
            </THE_FIRST_SCREEN_IS_READY.Provider>
          </QueryClientProvider>
        ) : null}

        {isSplashGone ? null : (
          <ASplash
            isReady={isSplashDone}
            isDark={
              (isReady
                ? theThemeToDrawIn(chosenTheme(), scheme)
                : scheme === 'light'
                  ? 'light'
                  : 'dark') === 'dark'
            }
            onGone={splashGone}
          />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

Phone.displayName = 'Phone';

export { Phone };
