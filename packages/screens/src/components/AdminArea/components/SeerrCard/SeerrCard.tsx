import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Key as KeyFilledIcon } from "@keyline-icons/react/fill";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { changeSeerrLink } from "@ValenceClient/requests/changeSeerrLink";
import { rotateSeerrKey } from "@ValenceClient/requests/rotateSeerrKey";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { Choice } from "@ValenceScreens/components/Choice/Choice";
import { CopyableAddress } from "@ValenceScreens/components/CopyableAddress/CopyableAddress";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { seerrServerOf } from "@ValenceScreens/components/AdminArea/components/SeerrCard/seerrServerOf";
import type { Sent } from "@ValenceClient/requests/sendToRequests";
import type { SeerrLink, SeerrLinkChange } from "@ValenceContracts/schemas/SeerrLink";
import type { SeerrCardProps } from "@ValenceScreens/components/AdminArea/components/SeerrCard/SeerrCard.types";
import { t } from "@ValenceI18n/t";

/**
 * Overseerr and Jellyseerr, where they are pointed at Valence: Valence answers them as if it were
 * Radarr for films and Sonarr for series, so whoever already asks there can go on doing so and have
 * what they ask for fetched by Valence. Turns that on, makes and remakes the key they send, chooses
 * the account their requests are made as, and says exactly what to type into their dialogs.
 *
 * @param origin - Where Valence is reached from, which the addresses to give them are built on.
 */
const SeerrCard = ({ origin }: SeerrCardProps) => {
  const cache = useQueryClient();
  const asked = useQuery(requestsQueries.seerrLink());
  const accounts = useQuery(adminQueries.accounts());
  const [isSaving, setIsSaving] = useState(false);

  const keep = async (sending: Promise<Sent<SeerrLink>>, done: string) => {
    setIsSaving(true);

    const { value, refusal } = await sending;

    setIsSaving(false);

    if (tellOutcome(done, failureOfRefusal(refusal)) && value !== null) {
      cache.setQueryData(requestsQueries.seerrLink().queryKey, value);
    }
  };

  const change = (link: SeerrLink, patch: Partial<SeerrLinkChange>, done: string) => {
    void keep(
      changeSeerrLink({ isEnabled: link.isEnabled, accountId: link.accountId, ...patch }),
      done,
    );
  };

  const link = asked.data;
  const title = t("screens.adminArea.seerrCard.overseerrAndJellyseerr");

  if (asked.isError) {
    return (
      <Card title={title}>
        <ErrorState
          tryAgainLabel={t("common.tryAgain")}
          size="compact"
          title={t("screens.adminArea.seerrCard.theLinkCouldNotBeRead")}
          tryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </Card>
    );
  }

  if (link === undefined) {
    return (
      <Card title={title}>
        <Spinner center="area" label={t("screens.adminArea.seerrCard.readingTheLink")} size="sm" />
      </Card>
    );
  }

  const choices = [
    { id: "", label: t("screens.adminArea.seerrCard.chooseAnAccount") },
    ...(accounts.data ?? []).map((account) => ({ id: account.id, label: account.name })),
  ];
  const servers = [
    {
      kind: "radarr",
      title: t("screens.adminArea.seerrCard.asRadarrForFilms"),
      server: seerrServerOf(origin, link.radarrPath),
    },
    {
      kind: "sonarr",
      title: t("screens.adminArea.seerrCard.asSonarrForSeries"),
      server: seerrServerOf(origin, link.sonarrPath),
    },
  ] as const;

  return (
    <Card
      title={title}
      actions={
        <>
          {link.isEnabled ? (
            <PanelCardAction
              icon={KeyFilledIcon}
              isLoading={isSaving}
              onClick={() => {
                void keep(rotateSeerrKey(), t("screens.adminArea.seerrCard.madeANewKey"));
              }}
            >
              {t("screens.adminArea.seerrCard.makeANewKey")}
            </PanelCardAction>
          ) : null}
          {link.isRequestingOn ? (
            <Switch
              label={t("screens.adminArea.seerrCard.answerOverseerrAndJellyseerr")}
              hideLabel
              checked={link.isEnabled}
              disabled={isSaving}
              onCheckedChange={() => {
                change(
                  link,
                  { isEnabled: !link.isEnabled },
                  link.isEnabled
                    ? t("screens.adminArea.seerrCard.valenceNoLongerAnswersThem")
                    : t("screens.adminArea.seerrCard.valenceNowAnswersThem"),
                );
              }}
            />
          ) : null}
          <PanelCardInfo
            label={t("screens.adminArea.statStrip.aboutLabel", { label: title })}
            detail={t("screens.adminArea.seerrCard.keepAskingInOverseerrOr")}
          />
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {link.isRequestingOn ? (
          <>
            {link.isEnabled ? null : (
              <p className="font-body text-sm text-muted">
                {t("screens.adminArea.seerrCard.letsOverseerrSendRequests")}
              </p>
            )}

            {!link.isEnabled ? null : (
              <List>
                <ListRow
                  title={t("screens.adminArea.seerrCard.askAs")}
                  description={t("screens.adminArea.seerrCard.everythingTheySendIsAsked")}
                >
                  <Choice
                    label={t("screens.adminArea.seerrCard.askAs")}
                    isLabelHidden
                    options={choices}
                    value={link.accountId}
                    onSelect={(accountId) => {
                      change(
                        link,
                        { accountId },
                        t("screens.adminArea.seerrCard.savedWhoTheyAskAs"),
                      );
                    }}
                  />
                </ListRow>
              </List>
            )}

            {link.isEnabled && link.accountId === "" ? (
              <p className="text-sm text-muted">
                {t("screens.adminArea.seerrCard.chooseAnAccountBeforeTheySend")}
              </p>
            ) : null}

            {link.isEnabled ? (
              <div className="flex flex-col gap-3">
                <CopyableAddress
                  title={t("common.aPIKey")}
                  detail={t("screens.adminArea.seerrCard.pasteItIntoBothDialogs")}
                  address={link.apiKey}
                />

                {servers.map(({ kind, title: serverTitle, server }) => (
                  <CopyableAddress
                    key={kind}
                    title={serverTitle}
                    detail={t("screens.adminArea.seerrCard.hostnamePortSslUrlBase", {
                      hostname: server.hostname,
                      port: server.port,
                      ssl: server.isSsl ? t("common.on") : t("common.off"),
                      urlBase: server.urlBase,
                    })}
                    address={server.address}
                  />
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted">
            {t("screens.adminArea.seerrCard.requestingIsOffSoThere")}
          </p>
        )}
      </div>
    </Card>
  );
};

SeerrCard.displayName = "SeerrCard";

export { SeerrCard };
