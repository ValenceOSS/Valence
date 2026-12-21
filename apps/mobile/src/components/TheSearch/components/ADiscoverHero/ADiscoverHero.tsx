import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ARemotePicture } from '@ValenceMobile/components/ARemotePicture/ARemotePicture';
import { AScrim } from '@ValenceMobile/components/AScrim/AScrim';
import { Button } from '@ValenceMobile/components/Button/Button';
import { FONTS } from '@ValenceNative/theme/FONTS';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { useHeroShape } from '@ValenceMobile/hooks/useHeroShape';
import { useLogoGrows } from '@ValenceMobile/components/ATitleLogo/useLogoGrows';
import { SCREEN_EDGE } from '@ValenceMobile/components/Screen/SCREEN_EDGE';
import { SCREEN_EDGE_DRAWN } from '@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN';
import { ATitleLogo } from '@ValenceMobile/components/ATitleLogo/ATitleLogo';
import { DRAWN_LARGER } from '@ValenceMobile/platform/DRAWN_LARGER';
import { WIDEST_BUTTON } from '@ValenceMobile/theme/WIDEST_BUTTON';
import type { CatalogueBrowseKind } from '@ValenceContracts/schemas/CatalogueTitle';
import type { ADiscoverHeroProps } from './ADiscoverHero.types';
import { say } from '@ValenceI18n/say';

const GAP = 12;

const LOGO_HIGH = 70;

const TALL_ON_A_PHONE = 1.25;

const LOGO_AT_MOST = 0.72;

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 10,
    color: '#ffffff',
    fontFamily: FONTS.sans.semibold,
    fontSize: 12,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  button: { maxWidth: DRAWN_LARGER === 1 ? undefined : WIDEST_BUTTON / DRAWN_LARGER },
  card: { borderRadius: 22, overflow: 'hidden' },
  dot: { borderRadius: 3, height: 6, width: 6 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', paddingTop: 12 },
  facts: { color: 'rgba(255, 255, 255, 0.82)', fontFamily: FONTS.sans.semibold, fontSize: 13 },
  overview: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontFamily: FONTS.sans.regular,
    fontSize: 14,
    lineHeight: 19,
  },
  picture: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  said: { bottom: 0, gap: 10, left: 0, padding: 20, position: 'absolute', right: 0 },
  whole: { marginHorizontal: -SCREEN_EDGE, paddingBottom: 18 },
});

/**
 * Whether a catalogue kind is one the hero leads with, which is a film or a programme.
 *
 * @param kind - The kind.
 * @returns Whether it is a film or a programme.
 */
const isBrowsed = (kind: string): kind is CatalogueBrowseKind =>
  kind === 'film' || kind === 'series';

/**
 * The top of Discover, as the home page's hero is the top of the library: the films and programmes
 * trending this week, each over its backdrop with its title logo, what it is and whether it is here
 * or asked for, swiped through a card at a time, with a way to read more and ask for it. Each card
 * is taller than it is wide on a phone held upright, and elsewhere shaped as the home page's are;
 * its logo is as large as theirs and set from the left with the words beneath it, and on a tablet
 * its button stops short of the card's width.
 *
 * @param titles - The titles to lead with.
 * @param onAsk - Told which title to open.
 */
const ADiscoverHero = ({ titles, onAsk }: ADiscoverHeroProps) => {
  const colours = useTheColours();
  const { width } = useWindowDimensions();
  const { tallness, highest, isAPhoneUpright } = useHeroShape();
  const logoHigh = LOGO_HIGH * useLogoGrows();
  const [at, setAt] = useState(0);
  const described = useQueries({
    queries: titles.map((title) => requestsQueries.askable(title.kind, title.id)),
  });
  const shown = described.flatMap((one) =>
    one.data === undefined || one.data.backdropUrl === null || !isBrowsed(one.data.kind)
      ? []
      : [one.data],
  );
  const wide = width - SCREEN_EDGE_DRAWN * 2;
  const high = isAPhoneUpright
    ? Math.round(wide * TALL_ON_A_PHONE)
    : Math.min(Math.round(wide * tallness), Math.round(highest));

  if (shown.length === 0) {
    return null;
  }

  return (
    <View style={styles.whole}>
      <ScrollView
        horizontal
        decelerationRate="fast"
        snapToInterval={wide + GAP}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: GAP, paddingHorizontal: SCREEN_EDGE_DRAWN }}
        onMomentumScrollEnd={(event) => {
          setAt(Math.round(event.nativeEvent.contentOffset.x / (wide + GAP)));
        }}
      >
        {shown.map((featured) => {
          const key = `${featured.kind}:${featured.id}`;
          const status = featured.standing.status;
          const kind = isBrowsed(featured.kind) ? featured.kind : 'film';

          return (
            <Button
              key={key}
              tone="bare"
              label={featured.title}
              onPress={() => {
                onAsk(kind, featured.id);
              }}
            >
              <View
                style={[
                  styles.card,
                  { height: high, width: wide, backgroundColor: colours.surfaceRaised },
                ]}
              >
                <ARemotePicture
                  style={styles.picture}
                  uri={onThisServer(featured.backdropUrl ?? '')}
                />
                <AScrim blurReach={0.55} />

                <View style={styles.said}>
                  <ATitleLogo
                    mediaId={null}
                    uri={featured.logoUrl === null ? null : onThisServer(featured.logoUrl)}
                    title={featured.title}
                    high={logoHigh}
                    widest={wide * LOGO_AT_MOST}
                    isOnArtwork
                    isCentred={false}
                  />

                  <Text style={styles.facts}>
                    {[
                      featured.year?.toString() ?? null,
                      kind === 'film' ? say('common.film') : say('common.series'),
                    ]
                      .filter((part) => part !== null)
                      .join(' · ')}
                  </Text>

                  {featured.overview === null ? null : (
                    <Text style={styles.overview} numberOfLines={3}>
                      {featured.overview}
                    </Text>
                  )}

                  {status === 'askable' ? null : (
                    <Text style={styles.badge}>
                      {status === 'requested'
                        ? say('common.requested')
                        : say('common.inTheLibrary')}
                    </Text>
                  )}

                  <View style={styles.button}>
                    <Button
                      tone="bright"
                      label={status === 'askable' ? say('common.request') : say('common.moreInfo')}
                      onPress={() => {
                        onAsk(kind, featured.id);
                      }}
                    >
                      {status === 'askable' ? say('common.request') : say('common.moreInfo')}
                    </Button>
                  </View>
                </View>
              </View>
            </Button>
          );
        })}
      </ScrollView>

      {shown.length < 2 ? null : (
        <View style={styles.dots}>
          {shown.map((featured, place) => (
            <View
              key={`${featured.kind}:${featured.id}`}
              style={[
                styles.dot,
                { backgroundColor: place === at ? colours.text : colours.border },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
};

ADiscoverHero.displayName = 'ADiscoverHero';

export { ADiscoverHero };
