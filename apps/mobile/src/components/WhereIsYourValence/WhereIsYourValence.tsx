import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Reanimated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { describeTheBuild } from '@ValenceClient/about/describeTheBuild';
import { theBuildInfo } from '@ValenceClient/about/theBuildInfo';
import { ALoginMark } from '@ValenceMobile/components/ALoginMark/ALoginMark';
import { useIsTheFirstMark } from '@ValenceMobile/components/ACarriedMark/useIsTheFirstMark';
import { AMoodBackground } from '@ValenceMobile/components/AMoodBackground/AMoodBackground';
import { ARising } from '@ValenceMobile/components/ARising/ARising';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { TextField } from '@ValenceMobile/components/TextField/TextField';
import { AServerChoice } from '@ValenceMobile/components/WhereIsYourValence/components/AServerChoice/AServerChoice';
import { recentServerAddresses } from '@ValenceClient/session/serverAddress';
import { useServerBrands } from '@ValenceClient/session/useServerBrands';
import { useServerBackdrops } from '@ValenceClient/session/useServerBackdrops';
import { nameWithoutItsPort } from '@ValenceClient/session/nameWithoutItsPort';
import { nameTheChosenServer } from '@ValenceClient/session/nameTheChosenServer';
import { useNearbyValences } from '@ValenceMobile/hooks/useNearbyValences';
import { Words } from '@ValenceMobile/components/Words/Words';
import { theAddressesToTry } from '@ValenceMobile/platform/theAddressesToTry';
import { whicheverAnswers } from '@ValenceMobile/platform/whicheverAnswers';
import type { WhereIsYourValenceProps } from './WhereIsYourValence.types';
import { say } from '@ValenceI18n/say';

const SETTLES = LinearTransition.springify();

const NOT_THERE = say('phone.whereIsYourValence.nothingAnsweredAtThatAddress');

const MARK_HIGH = 40;

const INTRODUCED_AFTER = 1100;

const styles = StyleSheet.create({
  asking: { alignSelf: 'stretch', gap: 14 },
  said: { alignItems: 'center', gap: 8 },
  whole: { alignItems: 'center', gap: 28 },
});

/**
 * Asks where this household's Valence is, which a phone cannot work out for itself.
 *
 * What they type is tried before it is kept. Nobody writes a scheme, and an address saved without
 * one fails every request afterwards with nothing to say about why — so both are tried here, where
 * there is somebody to tell, rather than accepted and discovered later.
 *
 * Drawn as the way in is, and as the desktop asks the same question: the house lights behind, the
 * mark, the question and the field rising in, and what this phone's copy of Valence is at the foot.
 * Any Valence announcing itself on the network is offered above the field, as the desktop offers
 * them, so nobody on the same network as their server has to type anything, and so is every server
 * this phone has used before — each tried before it is kept, since it may have moved or gone — by
 * the name it was heard by on the network, or the brand it shows where it was typed in, with its
 * address beneath.
 *
 * Where there are servers to choose from, the field waits behind Another address, since most people
 * pick one; where there are none, or an address is already in the field or did not answer, it is
 * shown as it is.
 *
 * @param onChosen - Told the address that answered.
 * @param refusal - Why the last address did not answer, where one did not.
 */
const WhereIsYourValence = ({ onChosen, refusal = null }: WhereIsYourValenceProps) => {
  const [typed, setTyped] = useState('');
  const [isTrying, setIsTrying] = useState(false);
  const [nothingThere, setNothingThere] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const build = describeTheBuild(theBuildInfo(), null);
  const nearby = useNearbyValences();
  const isFirst = useIsTheFirstMark();
  const after = isFirst ? INTRODUCED_AFTER : 0;
  const [recent] = useState(recentServerAddresses);
  const offered = new Set(nearby.map((one) => one.address));
  const usedBefore = recent.filter((address) => !offered.has(address));
  const hasChoices = offered.size > 0 || usedBefore.length > 0;
  const { names, brands } = useServerBrands([...offered, ...usedBefore]);
  const backdrops = useServerBackdrops([...offered, ...usedBefore]);

  const choose = (address: string) => {
    nameTheChosenServer(address, nearby);
    onChosen(address);
  };

  const tryIt = (address: string = typed) => {
    const candidates = theAddressesToTry(address);

    if (candidates.length === 0) {
      return;
    }

    setIsTrying(true);
    setNothingThere(null);

    void whicheverAnswers(candidates).then((answered) => {
      setIsTrying(false);

      if (answered === null) {
        setNothingThere(NOT_THERE);

        return;
      }

      choose(answered);
    });
  };

  return (
    <Screen
      scrolls
      centres
      behind={<AMoodBackground />}
      {...(build === null
        ? {}
        : {
            foot: (
              <Words size="small" tone="muted">
                {build}
              </Words>
            ),
          })}
    >
      <Reanimated.View style={styles.whole} layout={SETTLES}>
        <ALoginMark high={MARK_HIGH} isIntroducing={isFirst} settlesAfter={INTRODUCED_AFTER} />

        <ARising after={after} turn={1}>
          <View style={styles.said}>
            <Words size="title" isCentred>
              {say('phone.whereIsYourValence.whereIsYourValence')}
            </Words>
          </View>
        </ARising>

        {nearby.length === 0 ? null : (
          <ARising after={after} turn={2} stretches>
            <View style={styles.asking}>
              <Words size="small" tone="muted">
                {say('common.foundOnYourNetwork')}
              </Words>

              {nearby.map((found) => (
                <AServerChoice
                  key={found.address}
                  name={nameWithoutItsPort(found.name, found.address)}
                  address={found.address}
                  logo={brands.get(found.address)?.logo ?? null}
                  backdrop={backdrops.get(found.address) ?? null}
                  onChoose={choose}
                />
              ))}
            </View>
          </ARising>
        )}

        {usedBefore.length === 0 ? null : (
          <ARising after={after} turn={3} stretches>
            <View style={styles.asking}>
              <Words size="small" tone="muted">
                {say('common.recentlyUsed')}
              </Words>

              {usedBefore.map((address) => (
                <AServerChoice
                  key={address}
                  name={
                    names.has(address)
                      ? (names.get(address) ?? say('common.valence'))
                      : address.replace(/^https?:\/\//u, '')
                  }
                  address={address}
                  logo={brands.get(address)?.logo ?? null}
                  backdrop={backdrops.get(address) ?? null}
                  onChoose={(chosen) => {
                    setTyped(chosen);
                    tryIt(chosen);
                  }}
                />
              ))}
            </View>
          </ARising>
        )}

        <ARising after={after} turn={4} stretches>
          {isTyping || !hasChoices || typed !== '' || nothingThere !== null || refusal !== null ? (
            <Reanimated.View
              key="box"
              style={styles.asking}
              entering={FadeInDown.springify()}
              exiting={FadeOut}
            >
              <TextField
                label={say('common.serverAddress')}
                value={typed}
                onValueChange={(value) => {
                  setTyped(value);
                  setIsTyping(true);
                }}
                placeholder="valence.example.com"
                keyboard="url"
                hasFocusOnMount={isTyping}
                hint={say('common.theAddressYouWouldOpenIn')}
                onSubmit={() => {
                  tryIt();
                }}
              />

              {nothingThere === null && refusal === null ? null : (
                <Words tone="danger">{nothingThere ?? refusal}</Words>
              )}

              <Button
                tone="bold"
                isBusy={isTrying}
                isDisabled={typed.trim() === ''}
                onPress={() => {
                  tryIt();
                }}
              >
                {say('common.connect')}
              </Button>
            </Reanimated.View>
          ) : (
            <Reanimated.View key="another" exiting={FadeOut}>
              <Button
                tone="quiet"
                onPress={() => {
                  setIsTyping(true);
                }}
              >
                {say('common.anotherAddress')}
              </Button>
            </Reanimated.View>
          )}
        </ARising>
      </Reanimated.View>
    </Screen>
  );
};

WhereIsYourValence.displayName = 'WhereIsYourValence';

export { WhereIsYourValence };
