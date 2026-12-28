import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Inbox as InboxIcon } from '@keyline-icons/react';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { List } from '@ValenceLabs/core/components/List/List';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { catalogueTitleOfRequest } from '@ValenceClient/requests/catalogueTitleOfRequest';
import { describeOthersStillWanting } from '@ValenceClient/requests/describeOthersStillWanting';
import { removeMediaRequest } from '@ValenceClient/requests/fetchMediaRequests';
import { progressOfRequest } from '@ValenceClient/requests/progressOfRequest';
import { requestsOfMine } from '@ValenceClient/requests/requestsOfMine';
import { useMe } from '@ValenceClient/requests/useMe';
import { askersOf } from '@ValenceContracts/functions/askersOf';
import { RequestRow } from '@ValenceScreens/components/AccountArea/components/RequestsPanel/components/RequestRow/RequestRow';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { askingOf } from '@ValenceScreens/requests/askingOf';
import { placeOfArrival } from '@ValenceScreens/requests/placeOfArrival';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import { say } from '@ValenceI18n/say';

/**
 * What the profile looking has requested, as a page of their account, and nobody else's: what is
 * still on its way in one card, newest first, and what has arrived in the next. Opening one shuts
 * the account and goes to it, in the library once it is there and its page until then; one still on
 * its way can be cancelled once that has been confirmed.
 */
const RequestsPanel = () => {
  const cache = useQueryClient();
  const me = useMe();
  const { go } = usePlace();
  const requests = useQuery(requestsQueries.mediaRequests());
  const libraries = useQuery(libraryQueries.all());
  const { coming, here } = requestsOfMine(requests.data ?? [], me);
  const progress = useQuery(
    requestsQueries.requestProgress(coming.some((request) => request.state === 'downloading')),
  );
  const [cancelling, setCancelling] = useState<MediaRequest | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const named = new Map((libraries.data ?? []).map((library) => [library.id, library.name]));

  const open = (request: MediaRequest) => {
    if (request.state === 'available' && request.mediaId !== null) {
      go({ ...placeOfArrival(request.kind, request.mediaId), account: null });

      return;
    }

    go({ asking: askingOf(catalogueTitleOfRequest(request)), account: null });
  };

  const rows = (shown: readonly MediaRequest[], canCancel: boolean) => (
    <List inset>
      {shown.map((request) => (
        <RequestRow
          key={request.id}
          request={request}
          progress={progressOfRequest(request, progress.data ?? [])}
          libraryName={named.get(request.libraryId) ?? null}
          onOpen={open}
          onCancel={canCancel ? setCancelling : null}
        />
      ))}
    </List>
  );

  if (requests.isError) {
    return (
      <ErrorState
        title={say('common.theRequestsCouldNotBeRead')}
        tryingAgain={requests.isFetching}
        onTryAgain={() => {
          void requests.refetch();
        }}
      />
    );
  }

  if (requests.data === undefined || me === null) {
    return <Spinner center="area" label={say('common.readingTheRequests')} size="sm" />;
  }

  return (
    <>
      {problem === null ? null : (
        <p role="alert" className="text-sm text-error">
          {problem}
        </p>
      )}

      <Card title={say('common.inProgress')} padding="none">
        {coming.length === 0 ? (
          <EmptyState
            icon={InboxIcon}
            title={say('phone.theSearch.asked.nothingAskedForYet')}
            size="compact"
          />
        ) : (
          rows(coming, true)
        )}
      </Card>

      {here.length === 0 ? null : (
        <Card title={say('common.inYourLibrary')} padding="none">
          {rows(here, false)}
        </Card>
      )}

      <AlertDialog
        title={
          cancelling === null
            ? say('common.cancelThisRequest')
            : say('common.cancelTitle', { title: cancelling.title })
        }
        detail={
          (cancelling === null ? null : describeOthersStillWanting(askersOf(cancelling), me)) ??
          say('common.itWillNotBeFetchedAnd')
        }
        confirmLabel={say('common.cancelRequest')}
        destructive
        open={cancelling !== null}
        onOpenChange={(open) => {
          if (!open) {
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

RequestsPanel.displayName = 'RequestsPanel';

export { RequestsPanel };
