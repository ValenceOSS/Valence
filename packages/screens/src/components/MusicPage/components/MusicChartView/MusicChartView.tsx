import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Earth as CountryIcon, Tag as GenreIcon } from '@keyline-icons/react';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { Spinner } from '@ValenceUI/Spinner';
import { cn } from '@ValenceUI/cn';
import { JOINED_LOOKS } from '@ValenceUI/tokens/joinedLooks';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { useMusicPreferences } from '@ValenceClient/music/useMusicPreferences';
import { AskableMusicTile } from '@ValenceScreens/components/RequestsPage/components/AskableMusicTile/AskableMusicTile';
import { GridSizeChooser } from '@ValenceScreens/components/GridSizeChooser/GridSizeChooser';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { readGridSize, saveGridSize } from '@ValenceScreens/library/gridSizePreference';
import { MUSIC_CHART_GENRES } from '@ValenceScreens/music/MUSIC_CHART_GENRES';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { MusicChartViewProps } from './MusicChartView.types';
import { say } from '@ValenceI18n/say';

/**
 * The whole of one chart of what people are listening to, albums or artists, as a grid to scroll
 * down: up to the hundred the chart holds, narrowed to one genre and drawn at the size chosen, each
 * saying where it stands with this server and opening the page for asking for it. It is the chart of
 * the profile's own country, or else the server's, and of any other country chosen.
 *
 * @param chart - Whether the albums or the artists.
 */
const MusicChartView = ({ chart }: MusicChartViewProps) => {
  const { go } = usePlace();
  const [genre, setGenre] = useState(0);
  const [size, setSize] = useState(readGridSize);
  const [picked, setPicked] = useState<string | null>(null);
  const { preferences } = useMusicPreferences();
  const browse = useQuery(radioQueries.browse());
  const country = picked ?? preferences?.homeCountry ?? null;
  const countries = browse.data?.countries ?? [];
  const asked = useQuery(requestsQueries.musicChart(chart, genre, country));
  const heading =
    chart === 'album'
      ? say('server.catalogue.discoverShelves.popularAlbums')
      : say('screens.musicPage.musicChartView.trendingArtists');
  const genreName = MUSIC_CHART_GENRES.find((one) => one.id === genre)?.label ?? '';
  const countryName =
    countries.find((one) => one.code.toUpperCase() === country)?.name ?? country ?? '';

  const tools = (
    <div className="flex items-center gap-3">
      <div className={cn(JOINED_LOOKS.track, 'shrink-0')}>
        <OptionMenu
          label={say('common.chooseAGenre')}
          align="end"
          triggerShape="segment"
          trigger={
            <>
              <Icon of={GenreIcon} size={16} />
              {genreName}
            </>
          }
          groups={[
            {
              name: say('common.genre'),
              options: MUSIC_CHART_GENRES.map((one) => ({
                id: one.id.toString(),
                label: one.label,
              })),
              selectedId: genre.toString(),
              onSelect: (id) => {
                setGenre(Number(id));
              },
            },
          ]}
        />
      </div>

      {countries.length === 0 ? null : (
        <div className={cn(JOINED_LOOKS.track, 'shrink-0')}>
          <OptionMenu
            label={say('screens.radio.chooseACountry')}
            align="end"
            triggerShape="segment"
            trigger={
              <>
                <Icon of={CountryIcon} size={16} />
                {countryName}
              </>
            }
            groups={[
              {
                name: say('screens.adminArea.settingsPanel.country'),
                options: countries.map((one) => ({
                  id: one.code.toUpperCase(),
                  label: one.name,
                })),
                selectedId: country ?? '',
                onSelect: setPicked,
              },
            ]}
          />
        </div>
      )}

      <GridSizeChooser
        look="joined"
        className="shrink-0"
        value={size}
        onValueChange={(next) => {
          setSize(next);
          saveGridSize(next);
        }}
      />
    </div>
  );

  if (asked.isError) {
    return (
      <div className="pt-6 pb-12">
        <CouldNotRead
          said={say('screens.musicPage.musicChartView.thatChartCouldNotBeRead')}
          isTryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </div>
    );
  }

  if (asked.data === undefined) {
    return (
      <Spinner isPageCentered label={say('screens.musicPage.musicChartView.readingTheChart')} />
    );
  }

  return (
    <div className="pt-6 pb-12">
      <MusicShelf
        heading={heading}
        layout="grid"
        gridSize={size}
        count={asked.data.titles.length}
        action={tools}
        tiles={asked.data.titles.map((title) => ({
          key: title.id,
          tile: (
            <AskableMusicTile
              title={title}
              onAsk={(asking) => {
                go({ asking });
              }}
            />
          ),
        }))}
      />
    </div>
  );
};

MusicChartView.displayName = 'MusicChartView';

export { MusicChartView };
