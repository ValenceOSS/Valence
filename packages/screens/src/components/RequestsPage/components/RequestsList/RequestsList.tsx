import { useMe } from '@ValenceClient/requests/useMe';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { isAskedFor } from '@ValenceContracts/functions/isAskedFor';
import { useMemo, useState } from 'react';
import { VirtualGrid } from '@ValenceLabs/core/components/VirtualGrid/VirtualGrid';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Compass as CompassIcon, Search as SearchIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { DownloadProgressReadout } from '@ValenceScreens/components/DownloadProgressReadout/DownloadProgressReadout';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { FilterMenu } from '@ValenceLabs/core/components/FilterMenu/FilterMenu';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { STATUS_BADGE_TONES } from '@ValenceScreens/requests/STATUS_BADGE_TONES';
import { sayCount } from '@ValenceI18n/sayCount';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { removeMediaRequest } from '@ValenceClient/requests/fetchMediaRequests';
import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import { askersOf } from '@ValenceContracts/functions/askersOf';
import { isAskedByMe } from '@ValenceContracts/functions/isAskedByMe';
import { describeAskers } from '@ValenceClient/requests/describeAskers';
import { describeOthersStillWanting } from '@ValenceClient/requests/describeOthersStillWanting';
import { describeRequestBadge } from '@ValenceClient/requests/describeRequestBadge';
import { describeRequestProgress } from '@ValenceClient/requests/describeRequestProgress';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { REQUEST_KIND_NAMES } from '@ValenceScreens/requests/REQUEST_KIND_NAMES';
import { askingOf } from '@ValenceScreens/requests/askingOf';
import { progressOfRequest } from '@ValenceClient/requests/progressOfRequest';
import { describeRequestFilters } from '@ValenceScreens/requests/describeRequestFilters';
import { filterRequests } from '@ValenceScreens/requests/filterRequests';
import { costOfRequest } from '@ValenceScreens/requests/costOfRequest';
import { describeDownloadCost } from '@ValenceScreens/requests/describeDownloadCost';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { RequestsListProps } from './RequestsList.types';
import { say } from '@ValenceI18n/say';
import { catalogueTitleOfRequest } from '@ValenceClient/requests/catalogueTitleOfRequest';

const ONE_ACROSS = 100_000;
const ROW_HEIGHT = 176;

/**
 * The requests on this server, newest first, with where each has got to — waiting on approval,
 * refused and why, not out yet, being searched for, arriving — who asked for it, which library it
 * is for, the quality it is judged at, and, while any is downloading, how far it has got, how fast
 * and how long is left, read again every couple of seconds. Once it has arrived, what it cost takes
 * the progress bar's place: how much was downloaded, and how long the wait was.
 *
 * Everybody's or only your own, depending on what the server sends: it answers with the whole house
 * to whoever may see it and with one person's to everybody else, so there is nothing to decide
 * here. Filtering by who asked therefore appears only for somebody who can see more than their own.
 *
 * A request can be cancelled until it is in the library, which deletes whatever it had started
 * downloading. Choosing one opens it: in the library once it is there, and its page until then.
 *
 * @param onAsk - Called with a title to open its page, as its address names it.
 * @param onOpen - Called to open what is in the library already.
 */
const RequestsList = ({ onAsk, onOpen }: RequestsListProps) => {
  const cache = useQueryClient();
  const me = useQuery(sessionQueries.who());
  const asMe = useMe();
  const requests = useQuery(requestsQueries.mediaRequests());
  const libraries = useQuery(libraryQueries.all());
  const [filters, setFilters] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState('');
  const everything = useMemo(() => (requests.data ?? []).filter(isAskedFor), [requests.data]);
  const named = useMemo(
    () => new Map((libraries.data ?? []).map((library) => [library.id, library.name])),
    [libraries.data],
  );
  const groups = useMemo(() => describeRequestFilters(everything, named), [everything, named]);
  const shown = useMemo(
    () => filterRequests(everything, filters, search),
    [everything, filters, search],
  );
  const progress = useQuery(
    requestsQueries.requestProgress(shown.some((request) => request.state === 'downloading')),
  );
  const [cancelling, setCancelling] = useState<MediaRequest | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (requests.isError) {
    return (
      <ErrorState
        size="section"
        title={say('common.theRequestsCouldNotBeRead')}
        tryingAgain={requests.isFetching}
        onTryAgain={() => {
          void requests.refetch();
        }}
      />
    );
  }

  if (requests.data === undefined || me.data === undefined) {
    return <Spinner center="page" label={say('common.readingTheRequests')} />;
  }

  if (everything.length === 0) {
    return (
      <ErrorState
        quiet
        size="section"
        icon={CompassIcon}
        title={say('screens.requestsPage.requestsList.nothingHasBeenRequestedYet')}
        detail={say('screens.requestsPage.requestsList.findSomethingOnExploreOrSearch')}
      />
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <FilterMenu
          label={say('common.filterTheRequests')}
          clearLabel={say('ui.filterMenu.clearFilters')}
          countLabel={(count) => sayCount('common.countFiltersOn', count)}
          groups={groups}
          selected={filters}
          onChange={setFilters}
        />

        <Input
          aria-label={say('common.searchTheRequests')}
          size="sm"
          icon={SearchIcon}
          type="search"
          placeholder={say('common.aTitleOrWhoAsked')}
          value={search}
          onValueChange={setSearch}
          className="w-56 max-w-full"
        />
      </div>

      {problem === null ? null : (
        <p role="alert" className="text-sm text-error">
          {problem}
        </p>
      )}

      {shown.length === 0 ? (
        <ErrorState
          quiet
          size="section"
          icon={CompassIcon}
          title={say('screens.requestsPage.requestsList.nothingMatchesThat')}
          detail={say('screens.requestsPage.requestsList.clearAFilterOrSearchFor')}
        />
      ) : null}

      <VirtualGrid
        label={say('common.requests')}
        count={shown.length}
        leastCardWidth={ONE_ACROSS}
        rowHeight={ROW_HEIGHT}
        gap={12}
      >
        {(at) => {
          const request = shown[at];

          if (request === undefined) {
            return null;
          }

          const badge = describeRequestBadge(request);
          const said = describeRequestProgress(request);
          const going = progressOfRequest(request, progress.data ?? []);
          const spent = costOfRequest(request);
          const cost = describeDownloadCost(spent.bytes, spent.seconds);

          return (
            <Card
              key={request.id}
              padding="sm"
              title={
                request.year === null
                  ? request.title
                  : `${request.title} (${request.year.toString()})`
              }
              actions={
                <>
                  {isAskedByMe(request, asMe) &&
                  request.state !== 'filed' &&
                  request.state !== 'available' ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setCancelling(request);
                      }}
                    >
                      {say('common.cancel')}
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      if (request.state === 'available' && request.mediaId !== null) {
                        onOpen(request.kind, request.mediaId);

                        return;
                      }

                      onAsk(askingOf(catalogueTitleOfRequest(request)));
                    }}
                  >
                    {request.state === 'available' && request.mediaId !== null
                      ? say('common.open')
                      : say('common.details')}
                  </Button>
                </>
              }
            >
              <div className="flex flex-wrap items-start gap-4">
                {isMusicRequest(request.kind) ? (
                  <MusicArtwork
                    src={request.posterUrl}
                    label={say('common.theCoverOfTitle', { title: request.title })}
                    shape={request.kind === 'artist' ? 'round' : 'square'}
                    className="w-16"
                  />
                ) : (
                  <span className="aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-[calc(20px*var(--round))] bg-wash ring-1 ring-border">
                    {request.posterUrl === null ? null : (
                      <img
                        src={request.posterUrl}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </span>
                )}

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge size="sm" tone="quiet">
                      {REQUEST_KIND_NAMES[request.kind]}
                    </Badge>
                    <Badge
                      size="sm"
                      tone={STATUS_BADGE_TONES[badge.tone]}
                      shine={STATUS_BADGE_TONES[badge.tone] === 'working'}
                      soft={STATUS_BADGE_TONES[badge.tone] === 'working'}
                    >
                      {badge.label}
                    </Badge>
                  </span>

                  <span className="text-xs text-muted">
                    {[
                      describeAskers(askersOf(request), asMe),
                      named.get(request.libraryId) ?? null,
                      request.profileName,
                    ]
                      .filter((part) => part !== null)
                      .join(' · ')}
                  </span>

                  {said === null ? null : <span className="text-xs text-muted">{said}</span>}
                  {request.refusedBecause === null ? null : (
                    <span className="break-words text-xs text-muted">
                      {say('screens.requestsPage.requestsList.refusedRefusedBecause', {
                        refusedBecause: sayAgain(request.refusedBecause),
                      })}
                    </span>
                  )}
                  {badge.detail === null ? null : (
                    <span className="break-words text-xs text-muted">{badge.detail}</span>
                  )}

                  {going !== null || cost === null ? null : (
                    <span className="text-xs text-muted">{cost}</span>
                  )}

                  {going === null ? null : (
                    <Progress
                      label={say('common.howFarTitleHasDownloaded', { title: request.title })}
                      value={Math.round(going.progress * 1000) / 10}
                      showValue
                      detail={<DownloadProgressReadout progress={going} className="text-muted" />}
                    />
                  )}
                </div>
              </div>
            </Card>
          );
        }}
      </VirtualGrid>

      <AlertDialog
        title={
          cancelling === null
            ? say('common.cancelThisRequest')
            : say('common.cancelTitle', { title: cancelling.title })
        }
        detail={
          (cancelling === null ? null : describeOthersStillWanting(askersOf(cancelling), asMe)) ??
          say('common.itWillNotBeFetchedAnd')
        }
        confirmLabel={say('common.cancelRequest')}
        dismissLabel={say('common.keepIt')}
        destructive
        open={cancelling !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setCancelling(null);
          }
        }}
        onConfirm={() => {
          const gone = cancelling;

          setCancelling(null);
          setProblem(null);

          if (gone !== null) {
            void removeMediaRequest(gone.id, true).then((refusal) => {
              if (refusal !== null) {
                setProblem(refusal.message);
              }

              void cache.invalidateQueries({ queryKey: requestsQueries.key });
            });
          }
        }}
      />
    </>
  );
};

RequestsList.displayName = 'RequestsList';

export { RequestsList };
