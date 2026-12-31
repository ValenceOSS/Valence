import { useQuery } from "@tanstack/react-query";
import { CouldNotRead } from "@ValenceUI/CouldNotRead";
import { Spinner } from "@ValenceUI/Spinner";
import { PanelCard } from "@ValenceUI/PanelCard";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { ActivityList } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/components/LinkedServerDetail/components/LinkActivityCard/components/ActivityList/ActivityList";
import type { LinkActivityCardProps } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/components/LinkedServerDetail/components/LinkActivityCard/LinkActivityCard.types";
import { t } from "@ValenceI18n/t";

/**
 * Both sides of the record between this server and one linked server, a card each: what that
 * server and its people asked this one for, and — where its admin shows it — that server's record
 * of what this server's people asked it for, so both admins can answer why somebody was refused.
 *
 * @param server - The linked server.
 * @param thisServer - What this server is called, as the other one shows it.
 */
const LinkActivityCard = ({ server, thisServer }: LinkActivityCardProps) => {
  const ours = useQuery(adminQueries.linkActivity(server.id));
  const theirs = useQuery(adminQueries.theirActivity(server.id));

  return (
    <>
      <PanelCard
        title={t("screens.adminArea.linkedServersPanel.whatNameAskedFor", { name: server.name })}
        isFlush
      >
        {ours.isError ? (
          <CouldNotRead
            said={t("common.thatCouldNotBeRead")}
            isTryingAgain={ours.isFetching}
            onTryAgain={() => {
              void ours.refetch();
            }}
          />
        ) : ours.isPending ? (
          <Spinner isCentered size="sm" label={t("common.reading")} />
        ) : (
          <ActivityList
            entries={ours.data}
            itself={t("screens.adminArea.linkedServersPanel.nameItself", { name: server.name })}
            someone={t("common.someoneFromName", {
              name: server.name,
            })}
          />
        )}
      </PanelCard>

      <PanelCard title={t("screens.adminArea.linkedServersPanel.theirRecordOfYourPeople")} isFlush>
        {theirs.isError ? (
          <CouldNotRead
            said={t("common.thatCouldNotBeRead")}
            isTryingAgain={theirs.isFetching}
            onTryAgain={() => {
              void theirs.refetch();
            }}
          />
        ) : theirs.isPending ? (
          <Spinner isCentered size="sm" label={t("common.reading")} />
        ) : theirs.data.standing === "shown" ? (
          <ActivityList
            entries={theirs.data.entries}
            itself={t("screens.adminArea.linkedServersPanel.nameItself", { name: thisServer })}
            someone={t("common.someoneFromName", {
              name: thisServer,
            })}
          />
        ) : (
          <p className="px-4 py-4 text-sm text-text-muted">
            {theirs.data.standing === "notShown"
              ? t("screens.adminArea.linkedServersPanel.nameDoesNotShowThisServerIts", {
                  name: server.name,
                })
              : t("screens.adminArea.linkedServersPanel.nameCouldNotBeReached", {
                  name: server.name,
                })}
          </p>
        )}
      </PanelCard>
    </>
  );
};

LinkActivityCard.displayName = "LinkActivityCard";

export { LinkActivityCard };
