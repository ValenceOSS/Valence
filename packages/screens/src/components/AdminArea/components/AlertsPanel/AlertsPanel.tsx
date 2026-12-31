import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { saveHiddenAlerts } from "@ValenceClient/admin/fetchAdmin";
import { ADMIN_ALERTS } from "@ValenceContracts/schemas/AdminAlert";
import type { AdminAlert } from "@ValenceContracts/schemas/AdminAlert";
import { failureOfAnswer } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { ALERT_TONES } from "@ValenceScreens/components/AdminArea/ALERT_TONES";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { ConcernMark } from "@ValenceScreens/components/AdminArea/components/ConcernMark/ConcernMark";
import { t } from "@ValenceI18n/t";
import { ALERT_GROUPS } from "@ValenceScreens/components/AdminArea/components/AlertsPanel/ALERT_GROUPS";
import type { AlertChoice } from "@ValenceScreens/components/AdminArea/components/AlertsPanel/ALERT_GROUPS";

const REQUESTS_ALERTS: readonly AdminAlert[] = [
  "requests",
  "requests-vpn",
  "requests-solver",
  "requests-indexers",
];

/**
 * A switch for each alert the admin overview can show, saved for every administrator as it is
 * flipped, asking first before one about something broken is turned off.
 */
const AlertsPanel = () => {
  const cache = useQueryClient();
  const asked = useQuery(adminQueries.overview());
  const requesting = useQuery(requestsQueries.availability());
  const [confirming, setConfirming] = useState<AlertChoice | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const title = t("screens.adminArea.adminSections.alerts");
  const saved = asked.data?.settings.hiddenAlerts;
  const hasRequests = requesting.data?.isEnabled ?? false;
  const overviewKey = adminQueries.overview().queryKey;

  if (saved === undefined) {
    return (
      <Card title={title}>
        {asked.isError ? (
          <ErrorState
            title={t("screens.adminArea.alertsPanel.theAlertsCouldNotBeRead")}
            tryingAgain={asked.isFetching}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : (
          <Spinner center="area" size="sm" label={t("common.loading")} />
        )}
      </Card>
    );
  }

  const hiddenNow = ADMIN_ALERTS.filter((alert) => saved.includes(alert));
  const groups = ALERT_GROUPS.map((group) => ({
    ...group,
    alerts: group.alerts.filter((alert) => hasRequests || !REQUESTS_ALERTS.includes(alert.id)),
  })).filter((group) => group.alerts.length > 0);

  const save = (next: readonly AdminAlert[]) => {
    void cache.cancelQueries({ queryKey: overviewKey });
    cache.setQueryData(overviewKey, (was) =>
      was === undefined ? was : { ...was, settings: { ...was.settings, hiddenAlerts: [...next] } },
    );

    pending.current += 1;
    queue.current = queue.current
      .then(() => saveHiddenAlerts(next))
      .then((isSaved) => {
        tellOutcome(
          t("screens.adminArea.alertsPanel.alertsSaved"),
          failureOfAnswer(isSaved, t("screens.adminArea.alertsPanel.theAlertsCouldNotBeSaved")),
        );
      })
      .finally(() => {
        pending.current -= 1;

        if (pending.current === 0) {
          void cache.invalidateQueries({ queryKey: overviewKey });
        }
      });
  };

  const turn = (alert: AdminAlert, isOn: boolean) => {
    save(isOn ? hiddenNow.filter((one) => one !== alert) : [...hiddenNow, alert]);
  };

  return (
    <Card
      title={title}
      padding="none"
      actions={
        <>
          <PanelCardInfo
            label={t("screens.adminArea.alertsPanel.aboutAlerts")}
            detail={t("screens.adminArea.alertsPanel.turningAnAlertOff")}
          />
          {hiddenNow.length === 0 ? null : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                save([]);
              }}
            >
              {t("screens.adminArea.alertsPanel.turnAllOn")}
            </Button>
          )}
        </>
      }
    >
      <p className="px-5 pb-1 pt-3 text-sm text-muted">
        {t("screens.adminArea.alertsPanel.choosesWhichAlertsShowOnTheOverview")}
      </p>

      {groups.map((group) => (
        <section key={group.title} className="flex flex-col gap-1 pt-3">
          <h3 className="px-5 text-xs font-medium text-muted">{group.title}</h3>

          <List inset>
            {group.alerts.map((alert) => {
              const isOn = !hiddenNow.includes(alert.id);

              return (
                <ListRow
                  key={alert.id}
                  title={alert.title}
                  description={alert.description}
                  media={<ConcernMark tone={ALERT_TONES[alert.id]} />}
                >
                  <Switch
                    label={alert.title}
                    hideLabel
                    checked={isOn}
                    onCheckedChange={() => {
                      if (isOn && ALERT_TONES[alert.id] === "broken") {
                        setConfirming(alert);

                        return;
                      }

                      turn(alert.id, !isOn);
                    }}
                  />
                </ListRow>
              );
            })}
          </List>
        </section>
      ))}

      <AlertDialog
        title={t("screens.adminArea.alertsPanel.turnOffThisAlert")}
        detail={
          confirming === null
            ? ""
            : t("screens.adminArea.alertsPanel.titleShowsWhenSomethingIsBroken", {
                title: confirming.title,
              })
        }
        confirmLabel={t("common.turnOff")}
        destructive
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirming(null);
          }
        }}
        onConfirm={() => {
          if (confirming !== null) {
            turn(confirming.id, false);
          }

          setConfirming(null);
        }}
      />
    </Card>
  );
};

AlertsPanel.displayName = "AlertsPanel";

export { AlertsPanel };
