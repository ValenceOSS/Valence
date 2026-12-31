import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import type { MediaImportReportPerson } from '@ValenceContracts/schemas/MediaImport';
import { t } from '@ValenceI18n/t';
import { translateMessage } from '@ValenceI18n/translateMessage';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ImportFigures } from '@ValenceScreens/components/ImportWizard/components/ImportFigures/ImportFigures';
import type { ImportReportViewProps } from '@ValenceScreens/components/ImportWizard/components/ImportReportView/ImportReportView.types';

/**
 * What one person gets, in a sentence.
 *
 * @param person - The person.
 * @returns What they get.
 */
const whatTheyGet = (person: MediaImportReportPerson): string =>
  t('screens.importWizard.importReportView.watchedResumesPlaysFavouritesRatingsPlaylists', {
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
      ? t('common.everyLibrary2')
      : t('common.count.libraries', { count: person.libraries });

  return person.maximumAge === null
    ? libraries
    : t('screens.importWizard.importReportView.librariesUpToAge', {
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
    <ImportFigures
      title={t('screens.importWizard.importReportView.whatComesAcross')}
      counts={report.counts}
    />

    {report.written === null ? null : (
      <ImportFigures
        title={t('screens.importWizard.importReportView.whatWasWritten')}
        counts={report.written}
      />
    )}

    <Card title={t('common.people')}>
      <ul className="flex flex-col gap-3">
        {report.people.map((person) => (
          <li key={person.sourceUserId} className="flex flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-text">
              {person.name}

              {person.isYou ? <Badge tone="accent">{t('screens.ratingPanel.you')}</Badge> : null}

              {person.isAdministrator ? (
                <Badge tone="quiet">{t('common.administrator')}</Badge>
              ) : null}

              {person.outcome === 'failed' ? (
                <Badge tone="error">
                  {t('screens.importWizard.importReportView.couldNotBeBroughtAcross')}
                </Badge>
              ) : null}
            </span>

            {person.skipped === null ? (
              <>
                <span className="text-xs text-muted">{whatTheyGet(person)}</span>
                <span className="text-xs text-muted">{whatTheyMaySee(person)}</span>
              </>
            ) : (
              <span className="text-xs text-muted">{translateMessage(person.skipped)}</span>
            )}
          </li>
        ))}
      </ul>
    </Card>

    {report.unmatchedTotal === 0 ? null : (
      <Card title={t('screens.importWizard.importReportView.notMatched')}>
        <ul className="flex flex-col gap-2">
          {report.unmatched.map((item, index) => (
            <li key={`${item.title}-${index.toString()}`} className="flex flex-col">
              <span className="text-sm text-text">
                {item.year === null
                  ? item.title
                  : t('common.titleYear', {
                      title: item.title,
                      year: item.year.toString(),
                    })}
              </span>
              <span className="text-xs text-muted">{translateMessage(item.reason)}</span>
            </li>
          ))}
        </ul>

        {report.unmatchedTotal > report.unmatched.length ? (
          <p className="mt-3 text-sm text-muted">
            {t('screens.importWizard.importReportView.andCountMore', {
              count: report.unmatchedTotal - report.unmatched.length,
            })}
          </p>
        ) : null}
      </Card>
    )}

    <Card title={t('screens.importWizard.arrImportStep.notBroughtAcross')}>
      <ul className="flex list-disc flex-col gap-1 ps-5 text-sm text-muted">
        {report.notBroughtAcross.map((said) => (
          <li key={said.message}>{translateMessage(said)}</li>
        ))}
      </ul>
    </Card>
  </div>
);

ImportReportView.displayName = 'ImportReportView';

export { ImportReportView };
