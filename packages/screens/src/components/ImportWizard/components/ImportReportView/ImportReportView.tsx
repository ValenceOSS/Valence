import { Badge } from "@ValenceUI/Badge";
import { StatStrip } from "@ValenceUI/StatStrip";
import type {
  MediaImportCounts,
  MediaImportReportPerson,
} from "@ValenceContracts/schemas/MediaImport";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { PanelCard } from "@ValenceUI/PanelCard";
import type { ImportReportViewProps } from "@ValenceScreens/components/ImportWizard/components/ImportReportView/ImportReportView.types";

/**
 * The numbers of an import, each as a tile.
 *
 * @param counts - The counts.
 * @returns The tiles.
 */
const tilesOf = (counts: MediaImportCounts) => [
  { id: "people", label: t("common.people"), value: counts.people },
  { id: "libraries", label: t("common.libraries"), value: counts.libraries },
  {
    id: "matched",
    label: t("screens.importWizard.importReportView.matched"),
    value: t("screens.importWizard.importReportView.matchedOfItems", {
      matched: counts.matched.toString(),
      items: counts.items.toString(),
    }),
  },
  { id: "watched", label: t("common.watched"), value: counts.watched },
  { id: "resumes", label: t("common.inProgress"), value: counts.resumes },
  { id: "plays", label: t("screens.importWizard.importReportView.plays"), value: counts.plays },
  { id: "favourites", label: t("common.favourites"), value: counts.favourites },
  { id: "ratings", label: t("screens.ratingPanel.ratings"), value: counts.ratings },
  { id: "playlists", label: t("common.playlists"), value: counts.playlists },
  { id: "collections", label: t("common.collections"), value: counts.collections },
  {
    id: "markers",
    label: t("screens.importWizard.importReportView.markers"),
    value: counts.markers,
  },
];

/**
 * What one person gets, in a sentence.
 *
 * @param person - The person.
 * @returns What they get.
 */
const whatTheyGet = (person: MediaImportReportPerson): string =>
  t("screens.importWizard.importReportView.watchedResumesPlaysFavouritesRatingsPlaylists", {
    watched: person.watched.toString(),
    resumes: person.resumes.toString(),
    plays: person.plays.toString(),
    favourites: person.favourites.toString(),
    ratings: person.ratings.toString(),
    playlists: person.playlists.toString(),
  });

/**
 * What a person may see once they are across.
 *
 * @param person - The person.
 * @returns Their libraries and age ceiling, in words.
 */
const whatTheyMaySee = (person: MediaImportReportPerson): string => {
  const libraries =
    person.libraries === null
      ? t("common.everyLibrary2")
      : t("common.count.libraries", { count: person.libraries });

  return person.maximumAge === null
    ? libraries
    : t("screens.importWizard.importReportView.librariesUpToAge", {
        libraries,
        age: person.maximumAge.toString(),
      });
};

/**
 * The report of an import's dry run, and of the import once it is done: how much of everything,
 * who each person is and what they will get, what could not be matched and why, and what stays
 * behind.
 *
 * @param report - The report.
 */
const ImportReportView = ({ report }: ImportReportViewProps) => (
  <div className="flex flex-col gap-6">
    <StatStrip
      label={t("screens.importWizard.importReportView.whatComesAcross")}
      items={tilesOf(report.counts)}
    />

    {report.written === null ? null : (
      <StatStrip
        label={t("screens.importWizard.importReportView.whatWasWritten")}
        items={tilesOf(report.written)}
      />
    )}

    <PanelCard title={t("common.people")}>
      <ul className="flex flex-col gap-3">
        {report.people.map((person) => (
          <li key={person.sourceUserId} className="flex flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-text">
              {person.name}

              {person.isYou ? (
                <Badge size="sm" tone="accent">
                  {t("screens.ratingPanel.you")}
                </Badge>
              ) : null}

              {person.isAdministrator ? (
                <Badge size="sm" tone="quiet">
                  {t("common.administrator")}
                </Badge>
              ) : null}

              {person.outcome === "failed" ? (
                <Badge size="sm" tone="danger">
                  {t("screens.importWizard.importReportView.couldNotBeBroughtAcross")}
                </Badge>
              ) : null}
            </span>

            {person.skipped === null ? (
              <>
                <span className="text-xs text-text-muted">{whatTheyGet(person)}</span>
                <span className="text-xs text-text-muted">{whatTheyMaySee(person)}</span>
              </>
            ) : (
              <span className="text-xs text-text-muted">{translateMessage(person.skipped)}</span>
            )}
          </li>
        ))}
      </ul>
    </PanelCard>

    {report.unmatchedTotal === 0 ? null : (
      <PanelCard title={t("screens.importWizard.importReportView.notMatched")}>
        <ul className="flex flex-col gap-2">
          {report.unmatched.map((item, index) => (
            <li key={`${item.title}-${index.toString()}`} className="flex flex-col">
              <span className="text-sm text-text">
                {item.year === null
                  ? item.title
                  : t("common.titleYear", {
                      title: item.title,
                      year: item.year.toString(),
                    })}
              </span>
              <span className="text-xs text-text-muted">{translateMessage(item.reason)}</span>
            </li>
          ))}
        </ul>

        {report.unmatchedTotal > report.unmatched.length ? (
          <p className="mt-3 text-sm text-text-muted">
            {t("screens.importWizard.importReportView.andCountMore", {
              count: report.unmatchedTotal - report.unmatched.length,
            })}
          </p>
        ) : null}
      </PanelCard>
    )}

    <PanelCard title={t("screens.importWizard.arrImportStep.notBroughtAcross")}>
      <ul className="flex list-disc flex-col gap-1 ps-5 text-sm text-text-muted">
        {report.notBroughtAcross.map((said) => (
          <li key={said.message}>{translateMessage(said)}</li>
        ))}
      </ul>
    </PanelCard>
  </div>
);

ImportReportView.displayName = "ImportReportView";

export { ImportReportView };
