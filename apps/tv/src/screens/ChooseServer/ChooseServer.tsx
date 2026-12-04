import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus } from '@keyline-icons/react-native';
import { readServerAddress } from '@ValenceClient/session/readServerAddress';
import { recentServerAddresses } from '@ValenceClient/session/serverAddress';
import { useServerBrands } from '@ValenceClient/session/useServerBrands';
import { useServerBackdrops } from '@ValenceClient/session/useServerBackdrops';
import { nameWithoutItsPort } from '@ValenceClient/session/nameWithoutItsPort';
import { nameTheChosenServer } from '@ValenceClient/session/nameTheChosenServer';
import { Button } from '@ValenceTv/components/Button/Button';
import { TextField } from '@ValenceTv/components/TextField/TextField';
import { isAValence } from '@ValenceTv/native/isAValence';
import { recogniseJellyfinAt } from '@ValenceClient/jellyfin/recogniseJellyfinAt';
import { whichTv } from '@ValenceTv/native/whichTv';
import type { TvKind } from '@ValenceTv/platform/TvKind';
import { useMenuButton } from '@ValenceTv/navigation/useMenuButton';
import { listenForValences } from '@ValenceTv/native/listenForValences';
import { FadeIn } from '@ValenceTv/components/FadeIn/FadeIn';
import { WayInBackdrop } from '@ValenceTv/components/WayInBackdrop/WayInBackdrop';
import { tokens } from '@ValenceTv/theme/tokens';
import { ServerCard } from '@ValenceTv/screens/ChooseServer/components/ServerCard/ServerCard';
import { LayersMark } from '@ValenceTv/components/LayersMark/LayersMark';
import type { NearbyValence } from '@ValenceContracts/schemas/NearbyValence';
import type { ChooseServerProps } from './ChooseServer.types';
import { say } from '@ValenceI18n/say';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

const MARK = { width: 110, height: 80 };

const STAGGER_MS = 70;

const WHICH_SERVER: Record<TvKind, () => string> = {
  appleTv: () => say('tv.chooseServer.chooseTheServerThisAppleTV'),
  androidTv: () => say('tv.chooseServer.chooseTheServerThisAndroidTV'),
  fireTv: () => say('tv.chooseServer.chooseTheServerThisFireTV'),
  lgTv: () => say('tv.chooseServer.chooseTheServerThisTV'),
  samsungTv: () => say('tv.chooseServer.chooseTheServerThisTV'),
  xbox: () => say('tv.chooseServer.chooseTheServerThisXbox'),
  smartTv: () => say('tv.chooseServer.chooseTheServerThisTV'),
};

const WITH_A_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//iu;

/**
 * What the screen asks, naming the kind of television it asks on.
 *
 * @param kind - Which kind of television this is.
 * @returns The question.
 */
const whichServerFor = (kind: TvKind): string => WHICH_SERVER[kind]();

/**
 * An address as somebody would say it, without the part a browser adds for them.
 *
 * @param address - The address.
 * @returns It, less its scheme.
 */
const withoutScheme = (address: string): string => address.replace(/^https?:\/\//u, '');

/**
 * Asks which Valence this television is for, the first question a television can be asked, laid
 * out as the faces are after it: Valence's mark and the question under a glow of its blue, and the
 * servers to choose from as tiles in a row, rising into place one after another.
 *
 * What is heard on the network comes first, by the name each server announced, since pressing one
 * is all anybody wants to do with a remote. What this television used before comes next, and the
 * box last, for a server that is on another network or does not announce itself. A server typed or
 * remembered is asked before it is kept; one heard on the network answered before it was offered.
 * One used before is offered by the name it was heard by, or the brand it shows where it was typed
 * in, with its address beneath.
 * Typing an address is a tile of its own, which swaps the row for the box to type it in.
 *
 * @param onChosen - Told the address, once something answered at it.
 * @param couldNotReach - The address that stopped answering, where that is why somebody is here.
 */
const ChooseServer = ({ onChosen, couldNotReach }: ChooseServerProps) => {
  const [nearby, setNearby] = useState<NearbyValence[]>([]);
  const [recent] = useState(recentServerAddresses);

  const [typed, setTyped] = useState(couldNotReach ?? '');
  const [problem, setProblem] = useState<string | null>(
    couldNotReach === undefined
      ? null
      : say('tv.chooseServer.valenceAtCouldNotReachCouldNotBe', { couldNotReach }),
  );
  const [isAsking, setIsAsking] = useState(false);
  const [isTyping, setIsTyping] = useState(couldNotReach !== undefined && recent.length === 0);

  useEffect(() => listenForValences(setNearby), []);

  const backToTheServers = useCallback(() => {
    setIsTyping(false);
    setProblem(null);
  }, []);

  useMenuButton(isTyping ? backToTheServers : null);

  const tryAddress = async (addresses: readonly string[]) => {
    setIsAsking(true);
    setProblem(null);

    for (const address of addresses) {
      const isJellyfin = await recogniseJellyfinAt(address).catch(() => false);

      if (isJellyfin || (await isAValence(address))) {
        setIsAsking(false);

        if (!isJellyfin) {
          nameTheChosenServer(address, nearby);
        }

        onChosen(address);

        return;
      }
    }

    setIsAsking(false);
    setProblem(say('common.nothingAnsweredAtAddressCheckThe', { address: addresses[0] ?? '' }));
  };

  const connect = () => {
    const read = readServerAddress(typed);

    if ('problem' in read) {
      setProblem(read.problem);

      return;
    }

    void tryAddress(
      WITH_A_SCHEME.test(typed.trim())
        ? [read.address]
        : [read.address, read.address.replace(/^https:/, 'http:')],
    );
  };

  const heard = new Set(nearby.map((one) => one.address));
  const used = recent.filter((address) => !heard.has(address));
  const { names, brands } = useServerBrands([...heard, ...used]);
  const backdrops = useServerBackdrops([...heard, ...used]);

  return (
    <View style={styles.screen}>
      <WayInBackdrop />

      <FadeIn isFilling={false}>
        <View style={styles.top}>
          <LayersMark width={MARK.width} height={MARK.height} />
          <Text style={styles.title}>{say('common.whichValenceIsYours')}</Text>
          <Text style={styles.lead}>{whichServerFor(whichTv())}</Text>
        </View>
      </FadeIn>

      {isTyping ? (
        <FadeIn isFilling={false}>
          <View style={styles.typing}>
            <TextField
              label={say('common.serverAddress')}
              value={typed}
              onChange={setTyped}
              onSubmit={connect}
              placeholder="192.168.1.10:8420"
              keyboardType="url"
              hasPreferredFocus
            />

            <Text style={styles.hint}>{say('common.theAddressYouWouldOpenIn')}</Text>

            {problem === null ? null : <Text style={styles.problem}>{problem}</Text>}

            <View style={styles.typingActions}>
              <View style={styles.half}>
                <Button
                  label={isAsking ? say('tv.chooseServer.lookingForIt') : say('common.connect')}
                  variant="primary"
                  isWide
                  isDisabled={isAsking}
                  onPress={connect}
                />
              </View>
              <View style={styles.half}>
                <Button
                  label={say('common.back')}
                  variant="secondary"
                  isWide
                  onPress={backToTheServers}
                />
              </View>
            </View>
          </View>
        </FadeIn>
      ) : (
        <>
          <ScrollView
            horizontal
            style={styles.row}
            contentContainerStyle={styles.rowInside}
            showsHorizontalScrollIndicator={false}
          >
            {nearby.map((one, index) => (
              <FadeIn key={one.address} isFilling={false} delayMs={STAGGER_MS * index}>
                <ServerCard
                  name={nameWithoutItsPort(one.name, one.address)}
                  address={withoutScheme(one.address)}
                  logo={brands.get(one.address)?.logo ?? null}
                  backdrop={backdrops.get(one.address) ?? null}
                  isAvailable
                  hasPreferredFocus={index === 0}
                  onPress={() => {
                    nameTheChosenServer(one.address, nearby);
                    onChosen(one.address);
                  }}
                />
              </FadeIn>
            ))}

            {used.map((address, index) => (
              <FadeIn
                key={address}
                isFilling={false}
                delayMs={STAGGER_MS * (nearby.length + index)}
              >
                <ServerCard
                  name={
                    names.has(address)
                      ? (names.get(address) ?? say('common.valence'))
                      : withoutScheme(address)
                  }
                  address={
                    names.has(address) ? withoutScheme(address) : say('tv.chooseServer.usedBefore')
                  }
                  logo={brands.get(address)?.logo ?? null}
                  backdrop={backdrops.get(address) ?? null}
                  isDisabled={isAsking}
                  hasPreferredFocus={nearby.length === 0 && index === 0}
                  onPress={() => {
                    void tryAddress([address]);
                  }}
                />
              </FadeIn>
            ))}

            <FadeIn isFilling={false} delayMs={STAGGER_MS * (nearby.length + used.length)}>
              <ServerCard
                name={say('common.anotherAddress')}
                address={say('tv.chooseServer.typeItIn')}
                icon={Plus}
                hasPreferredFocus={nearby.length === 0 && used.length === 0}
                onPress={() => {
                  setIsTyping(true);
                }}
              />
            </FadeIn>
          </ScrollView>

          {problem === null ? null : (
            <Text style={[styles.problem, styles.centred]}>{problem}</Text>
          )}

          <View style={styles.looking}>
            {nearby.length === 0 ? (
              <ActivityIndicator size="small" color={tokens.colours.muted} />
            ) : (
              <View style={styles.found} />
            )}
            <Text style={styles.lookingWords}>
              {nearby.length === 0
                ? say('tv.chooseServer.lookingOnYourNetwork')
                : nearby.length === 1
                  ? say('tv.chooseServer.found1ValenceOnYourNetwork')
                  : say('tv.chooseServer.foundLengthOnYourNetwork', {
                      length: nearby.length.toString(),
                    })}
            </Text>
          </View>
        </>
      )}
    </View>
  );
};

ChooseServer.displayName = 'ChooseServer';

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', gap: tokens.space.xl },
  top: { alignItems: 'center', gap: tokens.space.md },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    fontWeight: '700',
  },
  lead: { fontFamily: FONT_FAMILIES.sans, color: tokens.colours.muted, fontSize: tokens.type.body },
  row: { flexGrow: 0 },
  rowInside: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: tokens.space.edge,
    paddingVertical: tokens.space.lg,
    gap: tokens.space.lg,
  },
  looking: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.space.sm,
  },
  found: { width: 12, height: 12, borderRadius: 6, backgroundColor: tokens.colours.success },
  lookingWords: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
  },
  typing: { width: 820, alignSelf: 'center', gap: tokens.space.md },
  typingActions: { flexDirection: 'row', gap: tokens.space.md },
  half: { flex: 1 },
  hint: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
  },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.danger,
    fontSize: tokens.type.small,
  },
  centred: { textAlign: 'center' },
});

export { ChooseServer };
