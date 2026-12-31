import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { liftRequestBlock } from "@ValenceClient/requests/fetchMediaRequests";
import type { RequestBlocklistTabProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/RequestBlocklistTab/RequestBlocklistTab.types";

const WHEN = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * The releases this request will not try again, and why each was given up on — a download that
 * failed, or that sat still for hours. Letting one back lets the next search pick it up again,
 * which is what to do when the release was fine and the download client was not.
 *
 * @param request - The request.
 * @param onLifted - Told when a release may be tried again, so whatever is showing it reads again.
 */
const RequestBlocklistTab = ({ request, onLifted }: RequestBlocklistTabProps) => {
  const cache = useQueryClient();
  const blocked = useQuery(requestsQueries.requestBlocklist(request.id));
  const [lifting, setLifting] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (blocked.isError) {
    return (
      <ErrorState
        tryAgainLabel={t("common.tryAgain")}
        size="compact"
        title={t(
          "screens.requestDetailDialog.requestBlocklistTab.whatItWillNotTryAgainCouldNotBeRead",
        )}
        tryingAgain={blocked.isFetching}
        onTryAgain={() => {
          void blocked.refetch();
        }}
      />
    );
  }

  if (blocked.data === undefined) {
    return (
      <Spinner
        center="area"
        label={t("screens.requestDetailDialog.requestBlocklistTab.readingWhatItWillNotTry")}
        size="sm"
      />
    );
  }

  if (blocked.data.length === 0) {
    return (
      <p className="font-body text-sm text-muted">
        {t("screens.requestDetailDialog.requestBlocklistTab.itHasGivenUpOnNothing")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {problem === null ? null : (
        <p role="alert" className="text-sm text-error">
          {problem}
        </p>
      )}

      <ul
        aria-label={t("screens.adminArea.requestDetailDialog.neverAgain")}
        className="flex flex-col gap-2"
      >
        {blocked.data.map((block) => (
          <li
            key={block.id}
            className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-2 last:border-b-0"
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="min-w-0 break-all text-sm text-text">{block.title}</span>
              <span className="text-xs text-muted">
                {translateMessage(block.reason)} · {WHEN.format(new Date(block.at))}
              </span>
            </span>

            <Button
              variant="ghost"
              size="xs"
              loading={lifting === block.id}
              onClick={() => {
                setLifting(block.id);
                setProblem(null);

                void liftRequestBlock(request.id, block.id)
                  .then((refusal) => {
                    if (refusal !== null) {
                      setProblem(refusal.message);

                      return;
                    }

                    worked(t("screens.requestDetailDialog.requestBlocklistTab.liftedTheBlock"));
                    onLifted();

                    return cache.invalidateQueries({
                      queryKey: requestsQueries.requestBlocklist(request.id).queryKey,
                    });
                  })
                  .finally(() => {
                    setLifting(null);
                  });
              }}
            >
              {t("screens.requestDetailDialog.requestBlocklistTab.tryItAgain")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
};

RequestBlocklistTab.displayName = "RequestBlocklistTab";

export { RequestBlocklistTab };
