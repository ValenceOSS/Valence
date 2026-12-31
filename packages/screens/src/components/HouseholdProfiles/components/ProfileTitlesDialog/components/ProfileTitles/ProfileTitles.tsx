import { Card } from "@ValenceLabs/core/components/Card/Card";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban as BanFilledIcon,
  Bin as BinFilledIcon,
  CircleCheck as CircleCheckFilledIcon,
  Search as SearchFilledIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { whySearchFailed } from "@ValenceClient/query/whySearchFailed";
import { changeProfiles } from "@ValenceClient/profiles/changeProfiles";
import { hidingSubjectOf } from "@ValenceClient/library/hidingSubjectOf";
import type { Hiding } from "@ValenceClient/library/hidingSubjectOf";
import { useSettled } from "@ValenceClient/timing/useSettled";
import { collapseToShows } from "@ValenceCore/functions/collapseToShows";
import { AGE_RATED_LIBRARY_KINDS } from "@ValenceContracts/constants/AGE_RATED_LIBRARY_KINDS";
import { TitlePoster } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/components/ProfileTitles/components/TitlePoster/TitlePoster";
import type { ProfileTitlesProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/components/ProfileTitles/ProfileTitles.types";
import { t } from "@ValenceI18n/t";

const SEARCH_SETTLES_MS = 250;

const MOST_OFFERED = 6;

const ASKED_FOR = 24;

/**
 * The films and shows one profile is blocked from, or allowed past its age limits, as a page of the
 * parental controls, as the phone's page is: a search for another to add first, leaving out what is
 * already blocked or allowed, then each one with its poster and a way to take it off. A show's episode is offered as the whole series wherever it
 * belongs to one, and each found title says its age rating and year, so the owner can tell whether
 * its age limits already reach it.
 *
 * @param profile - Whose titles.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @param effect - Whether this is the page of what is blocked or of what is allowed.
 * @param onChanging - Handed each change before it is made, to make it once anything it needs
 *   first is in place.
 */
const ProfileTitles = ({
  profile,
  accountId,
  effect,
  onChanging = (then) => {
    then();
  },
}: ProfileTitlesProps) => {
  const cache = useQueryClient();
  const [typed, setTyped] = useState("");
  const [changing, setChanging] = useState<string | null>(null);
  const search = useSettled(typed.trim(), SEARCH_SETTLES_MS);
  const whose = accountId === undefined ? {} : { accountId };
  const query = profileQueries.titles(profile.id, accountId);
  const held = useQuery(query);
  const libraries = useQuery({ ...libraryQueries.all(), enabled: search !== "" });
  const isBlocking = effect === "deny";
  const these = (held.data ?? []).filter((one) => one.effect === effect);
  const decided = new Set((held.data ?? []).map((one) => one.subjectId));
  const libraryIds = (libraries.data ?? [])
    .filter((library) => AGE_RATED_LIBRARY_KINDS.includes(library.kind))
    .map((library) => library.id);
  const found = useQuery({
    ...libraryQueries.across(libraryIds, { search, limit: ASKED_FOR, withDetails: true }),
    enabled: search !== "" && libraryIds.length > 0,
  });

  const offered = [
    ...new Map(
      collapseToShows(found.data ?? []).map((media) => {
        const subject = hidingSubjectOf(media);

        return [subject.subjectId, { subject, media }] as const;
      }),
    ).values(),
  ]
    .filter(({ subject }) => !decided.has(subject.subjectId))
    .slice(0, MOST_OFFERED);

  const isFinding =
    search !== typed.trim() ||
    libraries.isPending ||
    (found.data === undefined && found.isFetching);

  const keep = async (subjectId: string, change: Parameters<typeof changeProfiles>[0]) => {
    setChanging(subjectId);

    const refused = await changeProfiles(change);

    setChanging(null);

    if (refused !== null) {
      failed(refused);

      return false;
    }

    await cache.invalidateQueries({ queryKey: query.queryKey });

    return true;
  };

  const decide = async (subject: Hiding) => {
    const isKept = await keep(subject.subjectId, {
      path: `/${profile.id}/titles`,
      method: "PUT",
      body: { kind: subject.kind, subjectId: subject.subjectId, effect },
      ...whose,
    });

    if (isKept) {
      setTyped("");
    }
  };

  const forget = (subject: Pick<Hiding, "kind" | "subjectId">) =>
    keep(subject.subjectId, {
      path: `/${profile.id}/titles/${subject.kind}/${subject.subjectId}`,
      method: "DELETE",
      ...whose,
    });

  return (
    <div className="flex flex-col gap-4">
      <Card padding="none">
        <div className="flex flex-col divide-y divide-border">
          <div className="px-5 py-4">
            <Field label={t("common.findATitle")} hideLabel>
              <Input
                type="search"
                size="sm"
                shape="pill"
                placeholder={t("common.findATitle")}
                icon={SearchFilledIcon}
                autoComplete="off"
                value={typed}
                onValueChange={setTyped}
              />
            </Field>
          </div>

          {typed.trim() === "" ? null : found.isError ? (
            <div className="px-5 py-4">
              <ErrorState
                size="compact"
                title={whySearchFailed(found.error)}
                tryingAgain={found.isFetching}
                onTryAgain={() => {
                  void found.refetch();
                }}
              />
            </div>
          ) : isFinding ? (
            <div className="px-5 py-4">
              <Spinner size="sm" label={t("common.loading")} />
            </div>
          ) : offered.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted">{t("common.nothingMatchesThat")}</p>
          ) : (
            <ul
              aria-label={t("common.findATitle")}
              className="flex flex-col divide-y divide-border"
            >
              {offered.map(({ subject, media }) => (
                <li key={subject.subjectId} className="flex items-center gap-3 px-5 py-3">
                  <TitlePoster mediaId={media.id} isOfTitle={subject.kind === "series"} />

                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="line-clamp-2 text-sm font-medium text-text">
                      {subject.title}
                    </span>
                    <span className="truncate text-xs text-muted">
                      {[
                        subject.kind === "series" ? t("common.wholeSeries") : null,
                        (media.certification ?? "") === ""
                          ? t("screens.adminArea.contentRatingField.noRating")
                          : t("core.ageRating.rated", { rating: media.certification ?? "" }),
                        media.year === null ? null : `${media.year}`,
                      ]
                        .filter((part) => part !== null)
                        .join(" · ")}
                    </span>
                  </span>

                  <Button
                    variant="secondary"
                    size="sm"
                    shape="pill"
                    icon={isBlocking ? BanFilledIcon : CircleCheckFilledIcon}
                    aria-label={
                      isBlocking
                        ? t("screens.adminArea.linkedServersPanel.blockName", {
                            name: subject.title,
                          })
                        : t("screens.householdProfiles.allowTitle", { title: subject.title })
                    }
                    disabled={changing !== null}
                    onClick={() => {
                      onChanging(() => {
                        void decide(subject);
                      });
                    }}
                  >
                    {isBlocking ? t("common.block") : t("screens.decideForSomebody.allow")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card padding="none">
        {held.isError ? (
          <div className="px-5 py-4">
            <ErrorState
              size="compact"
              title={t("screens.householdProfiles.namesTitlesCouldNotBeRead", {
                name: profile.name,
              })}
              tryingAgain={held.isFetching}
              onTryAgain={() => {
                void held.refetch();
              }}
            />
          </div>
        ) : held.data === undefined ? (
          <div className="px-5 py-4">
            <Spinner size="sm" label={t("common.loading")} />
          </div>
        ) : these.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">
            {t(
              isBlocking
                ? "phone.theAccount.parentalControls.nothingIsBlockedForName"
                : "phone.theAccount.parentalControls.nothingIsAllowedForName",
              { name: profile.name },
            )}
          </p>
        ) : (
          <ul
            aria-label={t(
              isBlocking
                ? "phone.theAccount.parentalControls.blockedTitles"
                : "phone.theAccount.parentalControls.allowedTitles",
            )}
            className="flex flex-col divide-y divide-border"
          >
            {these.map((exception) => (
              <li key={exception.subjectId} className="flex items-center gap-3 px-5 py-3">
                <TitlePoster
                  mediaId={exception.artworkMediaId}
                  isOfTitle={exception.kind === "series"}
                />

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="line-clamp-2 text-sm font-medium text-text">
                    {exception.title}
                  </span>
                  {exception.kind === "series" ? (
                    <span className="truncate text-xs text-muted">{t("common.wholeSeries")}</span>
                  ) : null}
                </span>

                <Button
                  variant="ghost"
                  size="sm"
                  icon={BinFilledIcon}
                  tooltip={false}
                  className="text-error"
                  label={t("common.forgetName", { name: exception.title })}
                  disabled={changing === exception.subjectId}
                  onClick={() => {
                    onChanging(() => {
                      void forget(exception);
                    });
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

ProfileTitles.displayName = "ProfileTitles";

export { ProfileTitles };
