import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, CircleCheck } from "@keyline-icons/react-native";
import { hidingSubjectOf } from "@ValenceClient/library/hidingSubjectOf";
import type { Hiding } from "@ValenceClient/library/hidingSubjectOf";
import { useManageProfiles } from "@ValenceClient/profiles/useManageProfiles";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { whySearchFailed } from "@ValenceClient/query/whySearchFailed";
import { useSettled } from "@ValenceClient/timing/useSettled";
import { collapseToShows } from "@ValenceCore/functions/collapseToShows";
import { AGE_RATED_LIBRARY_KINDS } from "@ValenceContracts/constants/AGE_RATED_LIBRARY_KINDS";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { ASwipeToRemove } from "@ValenceMobile/components/ASwipeToRemove/ASwipeToRemove";
import { Button } from "@ValenceMobile/components/Button/Button";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Words } from "@ValenceMobile/components/Words/Words";
import { ATitlePoster } from "@ValenceMobile/components/TheAccount/components/TheProfileTitles/components/ATitlePoster/ATitlePoster";
import { useOwnersPinFirst } from "@ValenceMobile/components/TheAccount/useOwnersPinFirst";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheProfileTitlesProps } from "@ValenceMobile/components/TheAccount/components/TheProfileTitles/TheProfileTitles.types";
import { t } from "@ValenceI18n/t";

const SEARCH_SETTLES_MS = 250;

const MOST_OFFERED = 8;

const ASKED_FOR = 24;

const styles = StyleSheet.create({
  name: { flex: 1, gap: 2 },
  padded: { gap: 8, padding: 16 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});

/**
 * The films and shows one profile is blocked from, or allowed past its age limits, as a page of its
 * own: each taken off by a swipe, and a search of the films and shows to add another, a show taken
 * whole, that leaves out what is already blocked or allowed. Each found title says its age rating
 * and year, so the owner can tell whether the profile's limits already reach it.
 *
 * @param profileId - The profile.
 * @param effect - Whether this is the page of what is blocked or of what is allowed.
 */
const TheProfileTitles = ({ profileId, effect }: TheProfileTitlesProps) => {
  const colours = useTheColours();
  const cache = useQueryClient();
  const manage = useManageProfiles();
  const { first, sheet } = useOwnersPinFirst();
  const list = useQuery(profileQueries.list());
  const query = profileQueries.titles(profileId);
  const held = useQuery(query);
  const [typed, setTyped] = useState("");
  const [changing, setChanging] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const search = useSettled(typed.trim(), SEARCH_SETTLES_MS);
  const libraries = useQuery({ ...libraryQueries.all(), enabled: search !== "" });
  const libraryIds = (libraries.data ?? [])
    .filter((library) => AGE_RATED_LIBRARY_KINDS.includes(library.kind))
    .map((library) => library.id);
  const found = useQuery({
    ...libraryQueries.across(libraryIds, { search, limit: ASKED_FOR, withDetails: true }),
    enabled: search !== "" && libraryIds.length > 0,
  });
  const name = list.data?.profiles.find((one) => one.id === profileId)?.name ?? "";
  const isBlocking = effect === "deny";
  const decided = new Set((held.data ?? []).map((one) => one.subjectId));
  const these = (held.data ?? []).filter((one) => one.effect === effect);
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

  const keep = async (subjectId: string, change: Parameters<typeof manage>[0]) => {
    setChanging(subjectId);
    setProblem(null);

    const refused = await manage(change);

    setChanging(null);

    if (refused !== null) {
      setProblem(refused);

      return false;
    }

    await cache.invalidateQueries({ queryKey: query.queryKey });

    return true;
  };

  const add = (subject: Hiding) => {
    first(async () => {
      const isKept = await keep(subject.subjectId, {
        path: `/${profileId}/titles`,
        method: "PUT",
        body: { kind: subject.kind, subjectId: subject.subjectId, effect },
      });

      if (isKept) {
        setTyped("");
      }
    });
  };

  const forget = (subject: Pick<Hiding, "kind" | "subjectId">) => {
    first(async () => {
      await keep(subject.subjectId, {
        path: `/${profileId}/titles/${subject.kind}/${subject.subjectId}`,
        method: "DELETE",
      });
    });
  };

  return (
    <>
      <AGroup>
        <View style={styles.padded}>
          <TextField
            label={t("common.findATitle")}
            value={typed}
            onValueChange={setTyped}
            placeholder={t("common.findATitle")}
            keyboard="search"
            isLabelHidden
          />
          {problem === null ? null : <Words tone="danger">{problem}</Words>}
        </View>

        {typed.trim() === "" ? null : found.isError ? (
          <View style={styles.padded}>
            <Words tone="danger">{whySearchFailed(found.error)}</Words>
          </View>
        ) : isFinding ? (
          <View style={styles.padded}>
            <ASpinner colour={colours.textMuted} />
          </View>
        ) : offered.length === 0 ? (
          <View style={styles.padded}>
            <Words tone="muted">{t("common.nothingMatchesThat")}</Words>
          </View>
        ) : (
          offered.map(({ subject, media }) => (
            <View key={subject.subjectId} style={styles.row}>
              <ATitlePoster mediaId={media.id} isOfTitle={subject.kind === "series"} />
              <View style={styles.name}>
                <Words lines={2}>{subject.title}</Words>
                <Words size="small" tone="muted" lines={1}>
                  {[
                    subject.kind === "series" ? t("common.wholeSeries") : null,
                    (media.certification ?? "") === ""
                      ? t("screens.adminArea.contentRatingField.noRating")
                      : t("core.ageRating.rated", { rating: media.certification ?? "" }),
                    media.year === null ? null : `${media.year}`,
                  ]
                    .filter((part) => part !== null)
                    .join(" · ")}
                </Words>
              </View>
              <Button
                tone="quiet"
                icon={isBlocking ? Ban : CircleCheck}
                label={
                  isBlocking
                    ? t("screens.adminArea.linkedServersPanel.blockName", { name: subject.title })
                    : t("screens.householdProfiles.allowTitle", { title: subject.title })
                }
                isBusy={changing === subject.subjectId}
                isDisabled={changing !== null}
                onPress={() => {
                  add(subject);
                }}
              >
                {isBlocking ? t("common.block") : t("screens.decideForSomebody.allow")}
              </Button>
            </View>
          ))
        )}
      </AGroup>

      <AGroup>
        {held.isError ? (
          <View style={styles.padded}>
            <Words tone="danger">
              {t("screens.householdProfiles.namesTitlesCouldNotBeRead", { name })}
            </Words>
          </View>
        ) : held.data === undefined ? (
          <View style={styles.padded}>
            <ASpinner colour={colours.textMuted} />
          </View>
        ) : these.length === 0 ? (
          <View style={styles.padded}>
            <Words size="small" tone="muted">
              {t(
                isBlocking
                  ? "phone.theAccount.parentalControls.nothingIsBlockedForName"
                  : "phone.theAccount.parentalControls.nothingIsAllowedForName",
                { name },
              )}
            </Words>
          </View>
        ) : (
          these.map((exception) => (
            <ASwipeToRemove
              key={exception.subjectId}
              label={t("common.forgetName", { name: exception.title })}
              onRemove={() => {
                forget(exception);
              }}
            >
              <View style={styles.row}>
                <ATitlePoster
                  mediaId={exception.artworkMediaId}
                  isOfTitle={exception.kind === "series"}
                />
                <View style={styles.name}>
                  <Words lines={2}>{exception.title}</Words>
                  {exception.kind === "series" ? (
                    <Words size="small" tone="muted" lines={1}>
                      {t("common.wholeSeries")}
                    </Words>
                  ) : null}
                </View>
              </View>
            </ASwipeToRemove>
          ))
        )}
      </AGroup>

      {sheet}
    </>
  );
};

TheProfileTitles.displayName = "TheProfileTitles";

export { TheProfileTitles };
