import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { changeGiveUpRules } from "@ValenceClient/requests/fetchGiveUpRules";
import { useSavesInTurn } from "@ValenceScreens/admin/useSavesInTurn";
import { metadataWaitChoices } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/metadataWaitChoices";
import { slowWaitChoices } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/slowWaitChoices";
import { stalledWaitChoices } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/stalledWaitChoices";
import { WaitRow } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/components/WaitRow/WaitRow";
import { GIVE_UP_MOST } from "@ValenceContracts/schemas/GiveUpRules";
import type { GiveUpRules } from "@ValenceContracts/schemas/GiveUpRules";
import { t } from "@ValenceI18n/t";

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
      <ErrorState
        tryAgainLabel={t("common.tryAgain")}
        size="compact"
        title={t("screens.downloadsPanel.giveUpRulesList.whenDownloadsAreGivenUpOnCouldNotBeRead")}
        tryingAgain={rules.isFetching}
        onTryAgain={() => {
          void rules.refetch();
        }}
      />
    );
  }

  if (rules.isPending) {
    return (
      <Spinner
        center="area"
        label={t("screens.downloadsPanel.giveUpRulesList.readingWhenDownloadsAreGivenUp")}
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
      <p className="text-sm text-muted">
        {t("screens.downloadsPanel.giveUpRulesList.everyClientFollowsTheseRules")}
      </p>

      <List>
        <WaitRow
          title={t("screens.downloadsPanel.giveUpRulesList.missingMetadata")}
          description={t("screens.downloadsPanel.giveUpRulesList.aMagnetThatNeverLearnsWhat")}
          choices={metadataWaitChoices}
          value={kept.metadataMinutes}
          most={GIVE_UP_MOST.metadataMinutes}
          onChange={(metadataMinutes) => {
            change(
              { metadataMinutes },
              t("screens.downloadsPanel.giveUpRulesList.missingMetadata"),
            );
          }}
        />

        <WaitRow
          title={t("common.stalled")}
          description={t("screens.downloadsPanel.giveUpRulesList.itStartedButNobodyIsSending")}
          choices={stalledWaitChoices}
          value={kept.stalledMinutes}
          most={GIVE_UP_MOST.stalledMinutes}
          onChange={(stalledMinutes) => {
            change({ stalledMinutes }, t("common.stalled"));
          }}
        />

        <WaitRow
          title={t("screens.downloadsPanel.giveUpRulesList.tooSlow")}
          description={t("screens.downloadsPanel.giveUpRulesList.atTheRateItHasAveraged")}
          choices={slowWaitChoices}
          value={kept.slowMinutes}
          most={GIVE_UP_MOST.slowMinutes}
          onChange={(slowMinutes) => {
            change({ slowMinutes }, t("screens.downloadsPanel.giveUpRulesList.tooSlow"));
          }}
        />

        <ListRow
          title={t("screens.downloadsPanel.giveUpRulesList.nothingToImport")}
          description={t("screens.downloadsPanel.giveUpRulesList.aTorrentWithNothingALibraryTakes")}
        >
          <Switch
            label={t("screens.downloadsPanel.giveUpRulesList.removeTorrentsWithNothingToImport")}
            hideLabel
            checked={kept.refusesUnknownFiles}
            onCheckedChange={() => {
              change(
                { refusesUnknownFiles: !kept.refusesUnknownFiles },
                t("screens.downloadsPanel.giveUpRulesList.nothingToImport"),
              );
            }}
          />
        </ListRow>
      </List>
    </div>
  );
};

GiveUpRulesList.displayName = "GiveUpRulesList";

export { GiveUpRulesList };
