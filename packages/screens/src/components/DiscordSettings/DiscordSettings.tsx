import { ListGroup } from '@ValenceLabs/core/components/ListGroup/ListGroup';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { useQuery } from '@tanstack/react-query';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { libraryLookOf } from '@ValenceScreens/components/AdminArea/libraryLookOf';
import { DiscordPreview } from '@ValenceScreens/components/DiscordSettings/components/DiscordPreview/DiscordPreview';
import { DiscordLogoPreview } from '@ValenceScreens/components/DiscordSettings/components/DiscordLogoPreview/DiscordLogoPreview';
import { theBuildInfo } from '@ValenceClient/about/theBuildInfo';
import { theDiscordLogo } from '@ValenceClient/discord/theDiscordLogo';
import {
  DEFAULT_DISCORD_PRESENCE,
  DiscordPresenceSchema,
} from '@ValenceContracts/schemas/DiscordPresence';
import type { DiscordPresence } from '@ValenceContracts/schemas/DiscordPresence';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useProfileSetting } from '@ValenceScreens/profiles/useProfileSetting';
import { say } from '@ValenceI18n/say';

const STATUS_CHOICES = [
  { id: 'valence', label: say('common.valence') },
  { id: 'title', label: say('common.title') },
] as const;

const LOGO_CHOICES = [
  { id: 'light', label: say('common.light'), logo: 'light', showsDevLogo: false },
  { id: 'dark', label: say('common.dark'), logo: 'dark', showsDevLogo: false },
  {
    id: 'devLight',
    label: say('screens.discordSettings.devLight'),
    logo: 'light',
    showsDevLogo: true,
  },
  {
    id: 'devDark',
    label: say('screens.discordSettings.devDark'),
    logo: 'dark',
    showsDevLogo: true,
  },
] as const;

const TIME_CHOICES = [
  { id: 'remaining', label: say('common.timeLeft') },
  { id: 'elapsed', label: say('screens.discordSettings.timeElapsed') },
] as const;

const HOW_IT_LOOKS = [
  {
    key: 'showsArtwork',
    title: say('common.artwork'),
    description: say('screens.discordSettings.showsThePosterOrAlbumCover'),
  },
  {
    key: 'showsWhilePaused',
    title: say('screens.discordSettings.whilePaused'),
    description: say('screens.discordSettings.keepsShowingWhatYouRePlaying'),
  },
  {
    key: 'showsBrowsing',
    title: say('screens.discordSettings.whileBrowsing'),
    description: say('screens.discordSettings.showsThatValenceIsOpenWhile'),
  },
  {
    key: 'showsTmdbLink',
    title: say('screens.discordSettings.tmdbButton'),
    description: say('screens.discordSettings.addsAButtonThatOpensThe'),
  },
  {
    key: 'showsPartySize',
    title: say('screens.discordSettings.watchPartySize'),
    description: say('screens.discordSettings.showsHowManyPeopleAreWatching'),
  },
] as const;

const WHAT_IS_SHOWN = [
  { key: 'sharesFilms', title: say('common.films'), kind: 'movies' },
  { key: 'sharesShows', title: say('common.shows'), kind: 'shows' },
  { key: 'sharesAnime', title: say('common.anime'), kind: 'anime' },
  { key: 'sharesMusic', title: say('common.music'), kind: 'music' },
] as const satisfies readonly { key: string; title: string; kind: LibraryKind }[];

/**
 * How somebody's status looks on Discord, and what may appear there at all, for the desktop app.
 *
 * The first switch is the one that was always there. Everything else waits behind it, because none
 * of it means anything while nothing is shown. Like the profile's other settings, every control
 * is kept the moment it is changed.
 *
 * Each kind of library there is one of has its switch, as libraries are added: films, shows, anime
 * and music. Anime follows shows until it is set, since it was once counted among them. A library
 * kept private before there were only kinds is still listed, so it can be let back on.
 *
 * A preview above them shows the profile card the settings make.
 */
const DiscordSettings = () => {
  const libraries = useQuery(libraryQueries.all());
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const keep = useProfileSetting();
  const presence = profile?.discordPresence ?? DEFAULT_DISCORD_PRESENCE;
  const isShown = profile?.showsWhatIamWatching ?? false;
  const isSharingAnime = presence.sharesAnime ?? presence.sharesShows;
  const isADevBuild = theBuildInfo()?.isADevBuild === true;
  const logosOffered = LOGO_CHOICES.filter((choice) => isADevBuild || !choice.showsDevLogo);

  const change = (part: Partial<DiscordPresence>) => {
    keep({ discordPresence: { ...presence, ...part } });
  };

  const flip = (
    key: Exclude<(typeof HOW_IT_LOOKS | typeof WHAT_IS_SHOWN)[number]['key'], 'sharesAnime'>,
  ) => {
    keep({
      discordPresence: DiscordPresenceSchema.parse({ ...presence, [key]: !presence[key] }),
    });
  };

  return (
    <>
      {!isShown ? null : <DiscordPreview settings={presence} />}

      <Card title={say('screens.adminArea.webhookFields.discord')} padding="none">
        <List inset>
          <ListRow
            title={say('screens.accountArea.profileSettings.showWhatIAmPlayingOn')}
            description={say('screens.accountArea.profileSettings.theTitleAndTheSeriesAnd')}
          >
            <Switch
              label={say('screens.accountArea.profileSettings.showWhatIAmPlayingOn')}
              hideLabel
              checked={isShown}
              disabled={profile === null}
              onCheckedChange={() => {
                keep({ showsWhatIamWatching: !isShown });
              }}
            />
          </ListRow>

          {!isShown ? null : (
            <>
              <ListRow
                title={say('common.status')}
                description={say(
                  'screens.discordSettings.showsValenceOrTheTitleOfWhatYoureWatching',
                )}
              >
                <ToggleGroup
                  size="sm"
                  label={say('common.status')}
                  value={presence.statusShows}
                  onValueChange={(chosen) => {
                    change({
                      statusShows: DiscordPresenceSchema.shape.statusShows.parse(chosen),
                    });
                  }}
                >
                  {STATUS_CHOICES.map((one) => (
                    <Toggle key={one.id} value={one.id}>
                      {one.label}
                    </Toggle>
                  ))}
                </ToggleGroup>
              </ListRow>

              <ListGroup
                title={say('screens.adminArea.artworkPicker.logo')}
                description={say('screens.discordSettings.theValenceLogoShownOnYour')}
              >
                <RadioGroup
                  look="tiles"
                  label={say('screens.adminArea.artworkPicker.logo')}
                  hideLabel
                  value={
                    logosOffered.find(
                      (choice) =>
                        choice.logo === presence.logo &&
                        choice.showsDevLogo === (isADevBuild && presence.showsDevLogo),
                    )?.id ?? null
                  }
                  onValueChange={(chosen) => {
                    const choice = logosOffered.find((one) => one.id === chosen);

                    if (choice !== undefined) {
                      change(
                        isADevBuild
                          ? { logo: choice.logo, showsDevLogo: choice.showsDevLogo }
                          : { logo: choice.logo },
                      );
                    }
                  }}
                >
                  {logosOffered.map((choice) => (
                    <Radio
                      key={choice.id}
                      value={choice.id}
                      label={choice.label}
                      picture={<DiscordLogoPreview logo={theDiscordLogo(choice, true)} />}
                    />
                  ))}
                </RadioGroup>
              </ListGroup>

              <ListRow
                title={say('common.time')}
                description={say('screens.discordSettings.countsDownTheTimeLeftOr')}
              >
                <ToggleGroup
                  size="sm"
                  label={say('common.time')}
                  value={presence.time}
                  onValueChange={(chosen) => {
                    change({ time: DiscordPresenceSchema.shape.time.parse(chosen) });
                  }}
                >
                  {TIME_CHOICES.map((one) => (
                    <Toggle key={one.id} value={one.id}>
                      {one.label}
                    </Toggle>
                  ))}
                </ToggleGroup>
              </ListRow>

              {HOW_IT_LOOKS.map(({ key, title, description }) => (
                <ListRow key={key} title={title} description={description}>
                  <Switch
                    label={title}
                    hideLabel
                    checked={presence[key]}
                    onCheckedChange={() => {
                      flip(key);
                    }}
                  />
                </ListRow>
              ))}
            </>
          )}
        </List>
      </Card>

      {!isShown ? null : (
        <Card
          title={say('common.whatToShow')}
          actions={
            <PanelCardInfo
              label={say('common.aboutName', { name: say('common.whatToShow') })}
              detail={say('screens.discordSettings.choosesWhatCanAppearInYour')}
            />
          }
          padding="none"
        >
          <List inset>
            {WHAT_IS_SHOWN.filter(({ kind }) =>
              (libraries.data ?? []).some((library) => library.kind === kind),
            ).map(({ key, title, kind }) => {
              const look = libraryLookOf(kind, null);

              return (
                <ListRow
                  key={key}
                  title={title}
                  media={<IconTile of={look.icon} colour={look.colour} />}
                >
                  <Switch
                    label={title}
                    hideLabel
                    checked={key === 'sharesAnime' ? isSharingAnime : presence[key]}
                    onCheckedChange={() => {
                      if (key === 'sharesAnime') {
                        change({ sharesAnime: !isSharingAnime });
                      } else {
                        flip(key);
                      }
                    }}
                  />
                </ListRow>
              );
            })}

            {(libraries.data ?? [])
              .filter((library) => presence.hiddenLibraryIds.includes(library.id))
              .map((library) => {
                const look = libraryLookOf(library.kind, library.flavour ?? null);

                return (
                  <ListRow
                    key={library.id}
                    title={library.name}
                    media={<IconTile of={look.icon} colour={look.colour} />}
                  >
                    <Switch
                      label={library.name}
                      hideLabel
                      checked={false}
                      onCheckedChange={() => {
                        change({
                          hiddenLibraryIds: presence.hiddenLibraryIds.filter(
                            (id) => id !== library.id,
                          ),
                        });
                      }}
                    />
                  </ListRow>
                );
              })}
          </List>
        </Card>
      )}
    </>
  );
};

DiscordSettings.displayName = 'DiscordSettings';

export { DiscordSettings };
