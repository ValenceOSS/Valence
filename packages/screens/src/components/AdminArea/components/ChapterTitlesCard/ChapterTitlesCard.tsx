import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { playbackQueries } from '@ValenceClient/query/playbackQueries';
import { saveChapterSetup } from '@ValenceClient/admin/saveChapterSetup';
import { useSavedSetting } from '@ValenceScreens/admin/useSavedSetting';
import { CHAPTER_SETTINGS_DEFAULTS } from '@ValenceContracts/schemas/ChapterSettings';
import type { ChapterSettings } from '@ValenceContracts/schemas/ChapterSettings';
import { say } from '@ValenceI18n/say';

/**
 * Where chapter titles come from: whether found ones are used over the files' own, and which ways of
 * finding them are on. Each setting saves as it is changed.
 */
const ChapterTitlesCard = () => {
  const isThere = useServerHas('chapters.titles') === true;
  const cache = useQueryClient();
  const asked = useQuery({ ...adminQueries.chapterSetup(), enabled: isThere });
  const title = say('screens.adminArea.chapterTitles.chapterTitles');
  const setup = asked.data;
  const [shown, change] = useSavedSetting<ChapterSettings>(
    {
      prefersFound: setup?.prefersFound ?? CHAPTER_SETTINGS_DEFAULTS.prefersFound,
      looksOnline: setup?.looksOnline ?? CHAPTER_SETTINGS_DEFAULTS.looksOnline,
      listens: setup?.listens ?? CHAPTER_SETTINGS_DEFAULTS.listens,
      splitsAtScenes: setup?.splitsAtScenes ?? CHAPTER_SETTINGS_DEFAULTS.splitsAtScenes,
    },
    (next) =>
      saveChapterSetup(next).then((answer) => {
        if (answer !== null) {
          cache.setQueryData(adminQueries.chapterSetup().queryKey, answer);
          void cache.invalidateQueries({ queryKey: [...adminQueries.key, 'chapterTitles'] });
          void cache.invalidateQueries({ queryKey: [...playbackQueries.key, 'chapters'] });
          void cache.invalidateQueries({ queryKey: bookQueries.key });
        }

        return answer !== null;
      }),
    {
      done: say('screens.adminArea.chapterTitles.savedTheChapterSettings'),
      failed: say('screens.adminArea.chapterTitles.theChapterSettingsCouldNotBeSaved'),
    },
  );

  if (!isThere) {
    return null;
  }

  if (asked.isError) {
    return (
      <PanelCard title={title}>
        <CouldNotRead
          said={say('screens.adminArea.chapterTitles.theChapterSettingsCouldNotBeRead')}
          isTryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </PanelCard>
    );
  }

  if (setup === undefined) {
    return (
      <PanelCard title={title}>
        <Spinner
          isCentered
          size="sm"
          label={say('screens.adminArea.chapterTitles.readingTheChapterSettings')}
        />
      </PanelCard>
    );
  }

  const rows = [
    {
      id: 'prefersFound' as const,
      title: say('screens.adminArea.chapterTitles.preferFoundTitles'),
      detail: say('screens.adminArea.chapterTitles.preferFoundTitlesDetail'),
      isOff: false,
    },
    {
      id: 'looksOnline' as const,
      title: say('screens.adminArea.chapterTitles.lookOnAudible'),
      detail: say('screens.adminArea.chapterTitles.lookOnAudibleDetail'),
      isOff: false,
    },
    {
      id: 'listens' as const,
      title: say('screens.adminArea.chapterTitles.listenWithWhisper'),
      detail: setup.canListen
        ? say('screens.adminArea.chapterTitles.listenWithWhisperDetail')
        : say('screens.adminArea.subtitlesCard.whisperNotInstalled'),
      isOff: !setup.canListen && !shown.listens,
    },
    {
      id: 'splitsAtScenes' as const,
      title: say('screens.adminArea.chapterTitles.splitAtScenes'),
      detail: say('screens.adminArea.chapterTitles.splitAtScenesDetail'),
      isOff: false,
    },
  ];

  return (
    <PanelCard title={title} isFlush>
      <SettingList isInset>
        {rows.map((row) => (
          <SettingRow key={row.id} title={row.title} description={row.detail}>
            <Switch
              label={row.title}
              isLabelHidden
              isOn={shown[row.id]}
              disabled={row.isOff}
              onToggle={() => {
                change({ ...shown, [row.id]: !shown[row.id] });
              }}
            />
          </SettingRow>
        ))}
      </SettingList>
    </PanelCard>
  );
};

ChapterTitlesCard.displayName = 'ChapterTitlesCard';

export { ChapterTitlesCard };
