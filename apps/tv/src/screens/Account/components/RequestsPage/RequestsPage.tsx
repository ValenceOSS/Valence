import { useContext, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { nameTheRequestShelf } from "@ValenceClient/requests/nameTheRequestShelf";
import { progressOfRequest } from "@ValenceClient/requests/progressOfRequest";
import { REQUEST_SHELVES, shelfOfRequest } from "@ValenceClient/requests/shelfOfRequest";
import { isAskedFor } from "@ValenceContracts/functions/isAskedFor";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";
import { REQUEST_POSTER } from "@ValenceTv/components/RequestCard/REQUEST_POSTER";
import { ShelfSkeleton } from "@ValenceTv/screens/Account/components/ShelfSkeleton/ShelfSkeleton";
import { AccountPane } from "@ValenceTv/screens/Account/components/AccountPane/AccountPane";
import { ShowsThePane } from "@ValenceTv/screens/Account/ShowsThePane";
import { RequestShelf } from "@ValenceTv/screens/Account/components/RequestShelf/RequestShelf";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { tokens } from "@ValenceTv/theme/tokens";
import type { RequestsPageProps } from "@ValenceTv/screens/Account/components/RequestsPage/RequestsPage.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const WATCHABLE_KINDS = new Set(["film", "series"]);

/**
 * Everything that has been asked for — this viewer's own, or everyone's for somebody who approves
 * them — as a page of their account: shelves of posters by what each needs next, approving,
 * finishing, its release, a release to be found, or nothing more, newest first on each, each saying
 * how its download is going. The list keeps itself up to date while it is showing, says so where it
 * could not be read, and choosing one opens its page, to see it whole or cancel it.
 *
 * @param onOpen - Told which request was chosen.
 * @param onTop - Told when the remote lands on the first shelf.
 * @param onBelow - Told when the remote lands on any shelf beneath it.
 * @param isReady - Whether to build what is on it, or show its shape while the remote is passing.
 */
const RequestsPage = ({ onOpen, onTop, onBelow, isReady }: RequestsPageProps) => {
  const isShown = useContext(ShowsThePane);
  const requests = useQuery({ ...requestsQueries.mediaRequests(), enabled: isShown });

  const shelves = useMemo(() => {
    const shown = (requests.data ?? [])
      .filter((request) => WATCHABLE_KINDS.has(request.kind) && isAskedFor(request))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

    return REQUEST_SHELVES.map((shelf) => ({
      shelf,
      requests: shown.filter((request) => shelfOfRequest(request) === shelf),
    })).filter(({ requests: onIt }) => onIt.length > 0);
  }, [requests.data]);

  const progress = useQuery(
    requestsQueries.requestProgress(
      isShown &&
        shelves.some(({ requests: onIt }) =>
          onIt.some((request) => request.state === "downloading"),
        ),
    ),
  );
  const goingOf = (request: MediaRequest) => progressOfRequest(request, progress.data ?? []);

  return (
    <AccountPane title={t("common.requests")}>
      {requests.isPending || !isReady ? (
        <>
          <ShelfSkeleton hasName {...REQUEST_POSTER} />
          <ShelfSkeleton hasName {...REQUEST_POSTER} />
        </>
      ) : requests.isError && requests.data === undefined ? (
        <Text style={styles.nothing}>{t("common.thoseCouldNotBeRead")}</Text>
      ) : shelves.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.nothing}>{t("tv.requestsPage.nothingHasBeenAskedForYet")}</Text>
          <Text style={styles.hint}>{t("tv.requestsPage.findSomethingInSearchAndRequest")}</Text>
        </View>
      ) : (
        shelves.map(({ shelf, requests: onIt }, at) => (
          <RequestShelf
            key={shelf}
            name={nameTheRequestShelf(shelf)}
            requests={onIt}
            goingOf={goingOf}
            onFocus={at === 0 ? onTop : onBelow}
            onOpen={onOpen}
          />
        ))
      )}
    </AccountPane>
  );
};

RequestsPage.displayName = "RequestsPage";

const styles = StyleSheet.create({
  empty: { gap: tokens.space.xs },
  nothing: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
  },
  hint: {
    ...OVER_THE_LIGHTS,
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
  },
});

export { RequestsPage };
