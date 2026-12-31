import { isBookRequest } from "@ValenceContracts/functions/isBookRequest";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { FilterMenu } from "@ValenceLabs/core/components/FilterMenu/FilterMenu";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { pickMediaRelease } from "@ValenceClient/requests/fetchMediaRequests";
import { ReleasePickTable } from "@ValenceScreens/components/AdminArea/components/ReleasePickTable/ReleasePickTable";
import type { Release } from "@ValenceContracts/schemas/Indexer";
import type { RequestReleasesTabProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/RequestReleasesTab/RequestReleasesTab.types";
import { leaveOutTheUnnamed } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/RequestReleasesTab/leaveOutTheUnnamed";
import { t } from "@ValenceI18n/t";

/**
 * Every release the indexers have for a request, judged against its quality profile and in the
 * order they would be chosen — which says both what was taken and why the rest were not — with any
 * one of them to fetch instead, or, for a film already here, to keep beside it as a second
 * version. Releases whose names are some other title are left out until asked for, since a loose
 * search can bring back far more of them than of this one. The search can be narrowed to some of
 * the indexers it was made on, and searched again on just those — or made by hand, by whatever is
 * typed, for a release the request's own search does not find.
 *
 * @param request - The request.
 * @param scope - The season or episode the search is narrowed to, or nothing for all of it.
 * @param onPicked - Told the request once the pick is on its way.
 */
const RequestReleasesTab = ({ request, scope = null, onPicked }: RequestReleasesTabProps) => {
  const [chosenIndexers, setChosenIndexers] = useState<string[] | null>(null);
  const [typing, setTyping] = useState("");
  const [typed, setTyped] = useState<string | null>(null);
  const everywhere = useQuery(requestsQueries.mediaRequestReleases(request.id, scope));
  const found = useQuery(
    requestsQueries.mediaRequestReleases(request.id, scope, chosenIndexers, typed),
  );
  const offered = (everywhere.data?.indexers ?? []).map((report) => ({
    id: report.indexerId,
    label: report.indexerName,
  }));
  const [picking, setPicking] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [showsTheUnnamed, setShowsTheUnnamed] = useState(false);
  const { id } = request;

  const pick = useCallback(
    (release: Release, keepsBoth: boolean) => {
      setPicking(release.id);
      setProblem(null);

      void pickMediaRelease(id, release, keepsBoth)
        .then(({ value, refusal }) => {
          if (value === null) {
            setProblem(
              refusal?.message ??
                t("screens.requestDetailDialog.requestReleasesTab.thatReleaseCouldNotBeFetched"),
            );

            return;
          }

          worked(t("screens.requestDetailDialog.requestReleasesTab.fetchingThatRelease"));
          onPicked(value);
        })
        .finally(() => {
          setPicking(null);
        });
    },
    [id, onPicked],
  );

  const sorted = found.data === undefined ? null : leaveOutTheUnnamed(found.data);

  if (found.isError) {
    return (
      <ErrorState
        tryAgainLabel={t("common.tryAgain")}
        size="compact"
        title={t("screens.requestDetailDialog.requestReleasesTab.theReleasesCouldNotBeRead")}
        tryingAgain={found.isFetching}
        onTryAgain={() => {
          void found.refetch();
        }}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();

          const asked = typing.replace(/\s+/gu, " ").trim();

          setTyped(asked === "" ? null : asked);
        }}
      >
        <Field
          label={t("screens.adminArea.releaseSearchPanel.searchFor")}
          className="min-w-0 flex-1"
        >
          <Input
            type="search"
            value={typing}
            onValueChange={setTyping}
            placeholder={t("screens.requestDetailDialog.requestReleasesTab.typeYourOwnSearch")}
          />
        </Field>
        <Button type="submit" variant="secondary" size="sm">
          {t("common.search")}
        </Button>
        {typed === null ? null : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setTyping("");
              setTyped(null);
            }}
          >
            {t("screens.requestDetailDialog.requestReleasesTab.backToItsOwnSearch")}
          </Button>
        )}
      </form>

      {problem === null ? null : (
        <p role="alert" className="text-sm text-error">
          {problem}
        </p>
      )}

      {offered.length < 2 && (sorted === null || sorted.leftOut === 0) ? null : (
        <div className="flex items-center justify-between gap-3">
          {offered.length < 2 ? (
            <span />
          ) : (
            <FilterMenu
              label={t("common.indexers")}
              showsWords
              groups={[{ name: t("common.indexers"), options: offered }]}
              selected={new Set(chosenIndexers ?? offered.map((option) => option.id))}
              onChange={(next) => {
                setChosenIndexers(next.size === offered.length ? null : [...next]);
              }}
            />
          )}

          {sorted === null || sorted.leftOut === 0 ? null : (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setShowsTheUnnamed((was) => !was);
              }}
            >
              {showsTheUnnamed
                ? t("screens.requestDetailDialog.requestReleasesTab.hideTheUnnamed")
                : t("screens.requestDetailDialog.requestReleasesTab.showTheUnnamed", {
                    count: sorted.leftOut,
                  })}
            </Button>
          )}
        </div>
      )}

      {found.data === undefined || sorted === null ? (
        <Spinner center="area" label={t("common.askingEveryIndexer")} size="sm" />
      ) : (
        <ReleasePickTable
          isHereAlready={
            request.kind === "film" &&
            request.items.some((item) => item.state === "filed" || item.state === "available")
          }
          kind={
            isMusicRequest(request.kind) ? "music" : isBookRequest(request.kind) ? "book" : "video"
          }
          narrations={request.narrations ?? []}
          found={showsTheUnnamed ? found.data : sorted.found}
          foundAt={found.dataUpdatedAt}
          pickingId={picking}
          emptyMessage={t(
            "screens.requestDetailDialog.requestReleasesTab.nothingTheIndexersHaveIsFor",
          )}
          onPick={pick}
        />
      )}
    </div>
  );
};

RequestReleasesTab.displayName = "RequestReleasesTab";

export { RequestReleasesTab };
