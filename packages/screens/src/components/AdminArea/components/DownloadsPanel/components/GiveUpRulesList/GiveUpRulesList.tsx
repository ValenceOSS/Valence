import { useQuery } from '@tanstack/react-query';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { changeGiveUpRules } from '@ValenceClient/requests/fetchGiveUpRules';
import { useSavesInTurn } from '@ValenceScreens/admin/useSavesInTurn';
import { metadataWaitChoices } from './metadataWaitChoices';
import { slowWaitChoices } from './slowWaitChoices';
import { stalledWaitChoices } from './stalledWaitChoices';
import { WaitRow } from './components/WaitRow/WaitRow';
import { GIVE_UP_MOST } from '@ValenceContracts/schemas/GiveUpRules';
import type { GiveUpRules } from '@ValenceContracts/schemas/GiveUpRules';
import { say } from '@ValenceI18n/say';

/**
 * When Valence gives up on a download: how long each kind of trouble is waited out before the
 * download is removed, its release blocklisted and the next best looked for, from the waits on
 * offer or one of somebody's own, or never. These are
 * the defaults: a download client can change any of them in its own settings. A change shows at
 * once and is saved as it is made, one after another.
 */
const GiveUpRulesList = () => {
  const rules = useQuery(requestsQueries.giveUpRules());
  const save = useSavesInTurn(requestsQueries.giveUpRules().queryKey, changeGiveUpRules);

  if (rules.isError) {
    return (
      <CouldNotRead
        said={say('screens.downloadsPanel.giveUpRulesList.whenDownloadsAreGivenUpOnCouldNotBeRead')}
        isTryingAgain={rules.isFetching}
        onTryAgain={() => {
          void rules.refetch();
        }}
      />
    );
  }

  if (rules.isPending) {
    return (
      <Spinner
        isCentered
        label={say('screens.downloadsPanel.giveUpRulesList.readingWhenDownloadsAreGivenUp')}
        size="sm"
      />
    );
  }

  const kept = rules.data;

  const change = (next: Partial<GiveUpRules>, what: string) => {
    save({ ...kept, ...next }, what);
  };

  return (
    <div className="flex flex-col gap-2 px-5 pb-2 pt-4">
      <p className="text-sm text-text-muted">
        {say('screens.downloadsPanel.giveUpRulesList.everyClientFollowsTheseRules')}
      </p>

      <SettingList>
        <WaitRow
          title={say('screens.downloadsPanel.giveUpRulesList.missingMetadata')}
          description={say('screens.downloadsPanel.giveUpRulesList.aMagnetThatNeverLearnsWhat')}
          choices={metadataWaitChoices}
          value={kept.metadataMinutes}
          most={GIVE_UP_MOST.metadataMinutes}
          onChange={(metadataMinutes) => {
            change(
              { metadataMinutes },
              say('screens.downloadsPanel.giveUpRulesList.missingMetadata'),
            );
          }}
        />

        <WaitRow
          title={say('common.stalled')}
          description={say('screens.downloadsPanel.giveUpRulesList.itStartedButNobodyIsSending')}
          choices={stalledWaitChoices}
          value={kept.stalledMinutes}
          most={GIVE_UP_MOST.stalledMinutes}
          onChange={(stalledMinutes) => {
            change({ stalledMinutes }, say('common.stalled'));
          }}
        />

        <WaitRow
          title={say('screens.downloadsPanel.giveUpRulesList.tooSlow')}
          description={say('screens.downloadsPanel.giveUpRulesList.atTheRateItHasAveraged')}
          choices={slowWaitChoices}
          value={kept.slowMinutes}
          most={GIVE_UP_MOST.slowMinutes}
          onChange={(slowMinutes) => {
            change({ slowMinutes }, say('screens.downloadsPanel.giveUpRulesList.tooSlow'));
          }}
        />

        <SettingRow
          title={say('screens.downloadsPanel.giveUpRulesList.nothingToImport')}
          description={say(
            'screens.downloadsPanel.giveUpRulesList.aTorrentWithNothingALibraryTakes',
          )}
        >
          <Switch
            label={say('screens.downloadsPanel.giveUpRulesList.removeTorrentsWithNothingToImport')}
            isLabelHidden
            isOn={kept.refusesUnknownFiles}
            onToggle={() => {
              change(
                { refusesUnknownFiles: !kept.refusesUnknownFiles },
                say('screens.downloadsPanel.giveUpRulesList.nothingToImport'),
              );
            }}
          />
        </SettingRow>
      </SettingList>
    </div>
  );
};

GiveUpRulesList.displayName = 'GiveUpRulesList';

export { GiveUpRulesList };
