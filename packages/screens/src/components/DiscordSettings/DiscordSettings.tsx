import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { useQuery } from '@tanstack/react-query';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Switch } from '@ValenceUI/Switch';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { PanelCard } from '@ValenceUI/PanelCard';
import { ChoiceList } from '@ValenceUI/ChoiceList';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { libraryLookOf } from '@ValenceScreens/components/AdminArea/libraryLookOf';
import { DiscordPreview } from '@ValenceScreens/components/DiscordSettings/components/DiscordPreview/DiscordPreview';
import { DiscordLogoPreview } from '@ValenceUI/DiscordLogoPreview';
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

      <PanelCard title={say('screens.adminArea.webhookFields.discord')} isFlush>
        <SettingList isInset>
          <SettingRow
            title={say('screens.accountArea.profileSettings.showWhatIAmPlayingOn')}
            description={say('screens.accountArea.profileSettings.theTitleAndTheSeriesAnd')}
          >
            <Switch
              label={say('screens.accountArea.profileSettings.showWhatIAmPlayingOn')}
              isLabelHidden
              isOn={isShown}
              disabled={profile === null}
              onToggle={() => {
                keep({ showsWhatIamWatching: !isShown });
              }}
            />
          </SettingRow>

          {!isShown ? null : (
            <>
              <SettingRow
                title={say('common.status')}
                description={say(
                  'screens.discordSettings.showsValenceOrTheTitleOfWhatYoureWatching',
                )}
              >
                <SegmentedRow
                  size="sm"
                  tone="accent"
                  label={say('common.status')}
                  items={STATUS_CHOICES}
                  value={presence.statusShows}
                  onSelect={(chosen) => {
                    change({
                      statusShows: DiscordPresenceSchema.shape.statusShows.parse(chosen),
                    });
                  }}
                />
              </SettingRow>

              <div className="flex flex-col gap-3 py-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[0.9375rem] font-semibold leading-tight text-text">
                    {say('screens.adminArea.artworkPicker.logo')}
                  </span>
                  <span className="font-body text-[0.8125rem] leading-snug text-text-muted">
                    {say('screens.discordSettings.theValenceLogoShownOnYour')}
                  </span>
                </div>

                <ChoiceList
                  look="tiles"
                  label={say('screens.adminArea.artworkPicker.logo')}
                  choices={logosOffered.map((choice) => ({
                    id: choice.id,
                    title: choice.label,
                    picture: <DiscordLogoPreview logo={theDiscordLogo(choice, true)} />,
                  }))}
                  value={
                    logosOffered.find(
                      (choice) =>
                        choice.logo === presence.logo &&
                        choice.showsDevLogo === (isADevBuild && presence.showsDevLogo),
                    )?.id ?? null
                  }
                  onChoose={(chosen) => {
                    const choice = logosOffered.find((one) => one.id === chosen);

                    if (choice !== undefined) {
                      change(
                        isADevBuild
                          ? { logo: choice.logo, showsDevLogo: choice.showsDevLogo }
                          : { logo: choice.logo },
                      );
                    }
                  }}
                />
              </div>

              <SettingRow
                title={say('common.time')}
                description={say('screens.discordSettings.countsDownTheTimeLeftOr')}
              >
                <SegmentedRow
                  size="sm"
                  tone="accent"
                  label={say('common.time')}
                  items={TIME_CHOICES}
                  value={presence.time}
                  onSelect={(chosen) => {
                    change({ time: DiscordPresenceSchema.shape.time.parse(chosen) });
                  }}
                />
              </SettingRow>

              {HOW_IT_LOOKS.map(({ key, title, description }) => (
                <SettingRow key={key} title={title} description={description}>
                  <Switch
                    label={title}
                    isLabelHidden
                    isOn={presence[key]}
                    onToggle={() => {
                      flip(key);
                    }}
                  />
                </SettingRow>
              ))}
            </>
          )}
        </SettingList>
      </PanelCard>

      {!isShown ? null : (
        <PanelCard
          title={say('common.whatToShow')}
          isFlush
          actions={
            <PanelCardInfo
              label={say('common.aboutName', { name: say('common.whatToShow') })}
              detail={say('screens.discordSettings.choosesWhatCanAppearInYour')}
            />
          }
        >
          <SettingList isInset>
            {WHAT_IS_SHOWN.filter(({ kind }) =>
              (libraries.data ?? []).some((library) => library.kind === kind),
            ).map(({ key, title, kind }) => {
              const look = libraryLookOf(kind, null);

              return (
                <SettingRow
                  key={key}
                  title={title}
                  icon={<IconTile of={look.icon} colour={look.colour} />}
                >
                  <Switch
                    label={title}
                    isLabelHidden
                    isOn={key === 'sharesAnime' ? isSharingAnime : presence[key]}
                    onToggle={() => {
                      if (key === 'sharesAnime') {
                        change({ sharesAnime: !isSharingAnime });
                      } else {
                        flip(key);
                      }
                    }}
                  />
                </SettingRow>
              );
            })}

            {(libraries.data ?? [])
              .filter((library) => presence.hiddenLibraryIds.includes(library.id))
              .map((library) => {
                const look = libraryLookOf(library.kind, library.flavour ?? null);

                return (
                  <SettingRow
                    key={library.id}
                    title={library.name}
                    icon={<IconTile of={look.icon} colour={look.colour} />}
                  >
                    <Switch
                      label={library.name}
                      isLabelHidden
                      isOn={false}
                      onToggle={() => {
                        change({
                          hiddenLibraryIds: presence.hiddenLibraryIds.filter(
                            (id) => id !== library.id,
                          ),
                        });
                      }}
                    />
                  </SettingRow>
                );
              })}
          </SettingList>
        </PanelCard>
      )}
    </>
  );
};

DiscordSettings.displayName = 'DiscordSettings';

export { DiscordSettings };
