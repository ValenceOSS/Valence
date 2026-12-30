import { translateMessage } from '@ValenceI18n/translateMessage';
import { t } from '@ValenceI18n/t';
import { docsFor } from '@ValenceCore/functions/docsFor';
import { HowToFix } from '@ValenceScreens/components/HowToFix/HowToFix';
import { notify } from '@ValenceUI/notify';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { RefreshCw as RefreshCwFilledIcon } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@ValenceUI/Badge';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Spinner } from '@ValenceUI/Spinner';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { checkRequestsNow } from '@ValenceClient/requests/fetchRequests';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { PanelCard } from '@ValenceUI/PanelCard';
import { describeRequestsSolver } from './describeRequestsSolver';
import { describeRequestsVpn } from './describeRequestsVpn';
import { useAdminCommand } from '@ValenceScreens/admin/useAdminCommand';

const SOLVER_DOES = t('screens.adminArea.requestsPanel.opensSitesProtectedByCloudflareIn');

/**
 * The requests service as whoever set it up sees it: whether the server can reach it, which release
 * it is, whether the VPN it downloads through is up, whether the browser that gets past Cloudflare's
 * check is healthy, and how the indexers are, with a way to ask again now rather than waiting for
 * the next check.
 */
const RequestsPanel = () => {
  const cache = useQueryClient();
  const asked = useQuery(requestsQueries.overview());
  const [isChecking, setIsChecking] = useState(false);

  const checkNow = () => {
    setIsChecking(true);

    void notify
      .during(
        t('screens.adminArea.requestsPanel.checkingTheRequests'),
        checkRequestsNow()
          .then((fresh) => {
            cache.setQueryData(requestsQueries.overview().queryKey, fresh);

            return true;
          })
          .catch(async () => {
            await asked.refetch();

            return false;
          }),
        (isChecked) =>
          isChecked
            ? { worked: t('screens.adminArea.requestsPanel.checkedTheRequests') }
            : { failed: t('screens.adminArea.requestsPanel.theRequestsCouldNotBeChecked') },
      )
      .finally(() => {
        setIsChecking(false);
      });
  };

  useAdminCommand('checkRequests', () => {
    void checkNow();
  });

  const overview = asked.data ?? null;
  const vpn = overview === null ? null : describeRequestsVpn(overview);
  const solver = overview === null ? null : describeRequestsSolver(overview);
  const checkedWhen = overview === null ? null : saidWhen(overview.checkedAt ?? '');

  return (
    <PanelCard
      title={t('common.requests')}
      isFlush
      actions={
        <PanelCardAction icon={RefreshCwFilledIcon} isLoading={isChecking} onClick={checkNow}>
          {t('screens.adminArea.requestsPanel.checkNow')}
        </PanelCardAction>
      }
    >
      {asked.isError ? (
        <CouldNotRead
          said={t('screens.adminArea.requestsPanel.theRequestsServiceCouldNotBeRead')}
          isTryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      ) : overview === null || vpn === null || solver === null ? (
        <Spinner
          isCentered
          label={t('screens.adminArea.requestsPanel.readingTheRequestsService')}
          size="sm"
        />
      ) : (
        <>
          <SettingList isInset>
            <SettingRow
              title={t('screens.adminArea.requestsPanel.requestsService')}
              description={
                checkedWhen === null
                  ? t('screens.adminArea.requestsPanel.notCheckedYetLookingForIt', {
                      address: overview.address,
                    })
                  : overview.problem === null
                    ? t('screens.adminArea.requestsPanel.atAddressLastCheckedWhen', {
                        address: overview.address,
                        when: checkedWhen,
                      })
                    : t('screens.adminArea.requestsPanel.atAddressLastCheckedWhenProblem', {
                        address: overview.address,
                        when: checkedWhen,
                        problem: translateMessage(overview.problem),
                      })
              }
            >
              {overview.checkedAt === null || overview.isReachable ? null : (
                <HowToFix href={docsFor(overview.problemCode ?? 'RequestsUnreachable')} />
              )}

              {overview.checkedAt === null ? (
                <Badge size="sm">{t('common.notChecked')}</Badge>
              ) : overview.isReachable ? (
                <Badge size="sm" tone="success">
                  {t('common.online')}
                  {overview.status === null ? '' : ` · ${overview.status.version}`}
                </Badge>
              ) : (
                <Badge size="sm" tone="danger">
                  {t('screens.adminArea.requestsPanel.unreachable')}
                </Badge>
              )}
            </SettingRow>

            <SettingRow
              title={t('screens.adminArea.requestsPanel.vPN')}
              description={vpn.detail.split('. ')[0]?.replace(/\.?$/, '.') ?? vpn.detail}
              {...(vpn.detail.includes('. ')
                ? {
                    info: (
                      <PanelCardInfo
                        label={t('screens.adminArea.requestsPanel.aboutTheVpn')}
                        align="start"
                        detail={vpn.detail.split('. ').slice(1).join('. ')}
                      />
                    ),
                  }
                : {})}
            >
              <HowToFix href={vpn.help} />

              <Badge size="sm" tone={vpn.tone}>
                {vpn.label}
              </Badge>
            </SettingRow>

            <SettingRow
              title={t('screens.adminArea.requestsPanel.cloudflareSolver')}
              description={[SOLVER_DOES, solver.detail].filter((part) => part !== '').join(' ')}
            >
              <HowToFix href={solver.help} />

              <Badge size="sm" tone={solver.tone}>
                {solver.label}
              </Badge>
            </SettingRow>

            {overview.status === null ? null : (
              <SettingRow
                title={t('common.indexers')}
                description={
                  overview.status.indexers.total === 0
                    ? t('screens.adminArea.requestsPanel.noneYetAddOneOnThe')
                    : overview.status.indexers.failing.length === 0
                      ? t('screens.adminArea.requestsPanel.enabledOfTotalSwitchedOn', {
                          enabled: overview.status.indexers.enabled.toString(),
                          total: overview.status.indexers.total.toString(),
                        })
                      : t('screens.adminArea.requestsPanel.enabledOfTotalSwitchedOnFailures', {
                          enabled: overview.status.indexers.enabled.toString(),
                          total: overview.status.indexers.total.toString(),
                          failures: overview.status.indexers.failing
                            .map((one) =>
                              t('screens.adminArea.downloadsPanel.nameProblem', {
                                name: one.name,
                                problem: translateMessage(one.problem),
                              }),
                            )
                            .join(' '),
                        })
                }
              >
                {overview.status.indexers.failing.length > 0 ? (
                  <HowToFix
                    href={docsFor(
                      overview.status.indexers.failing.length === 1
                        ? overview.status.indexers.failing[0]?.problemCode
                        : null,
                    )}
                  />
                ) : null}

                {overview.status.indexers.failing.length > 0 ? (
                  <Badge size="sm" tone="warning">
                    {t('screens.adminArea.requestsPanel.countFailing', {
                      count: overview.status.indexers.failing.length,
                    })}
                  </Badge>
                ) : overview.status.indexers.total === 0 ? (
                  <Badge size="sm">{t('common.none')}</Badge>
                ) : (
                  <Badge size="sm" tone="success">
                    {t('common.working')}
                  </Badge>
                )}
              </SettingRow>
            )}
          </SettingList>
        </>
      )}
    </PanelCard>
  );
};

RequestsPanel.displayName = 'RequestsPanel';

export { RequestsPanel };
