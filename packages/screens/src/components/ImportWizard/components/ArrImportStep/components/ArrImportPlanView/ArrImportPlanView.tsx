import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { ARR_IMPORT_SOURCE_NAMES } from '@ValenceContracts/constants/ARR_IMPORT_SOURCE_NAMES';
import type { ArrImportStanding } from '@ValenceContracts/schemas/ArrImport';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { Message } from '@ValenceI18n/MessageSchema';
import { t } from '@ValenceI18n/t';
import { translateMessage } from '@ValenceI18n/translateMessage';
import { ArrLibraryChoiceRow } from '@ValenceScreens/components/ImportWizard/components/ArrImportStep/components/ArrImportPlanView/components/ArrLibraryChoiceRow/ArrLibraryChoiceRow';
import type { ArrImportPlanViewProps } from '@ValenceScreens/components/ImportWizard/components/ArrImportStep/components/ArrImportPlanView/ArrImportPlanView.types';

const STANDINGS: Readonly<Record<ArrImportStanding, { label: string; tone: BadgeTone }>> = {
  new: { label: t('screens.importWizard.arrImportStep.willBeAdded'), tone: 'accent' },
  kept: { label: t('screens.importWizard.arrImportStep.alreadyInValence'), tone: 'quiet' },
  unsupported: {
    label: t('screens.importWizard.arrImportStep.notBroughtAcross'),
    tone: 'warning',
  },
};

/**
 * One thing a plan would bring in: its name, whether it is new, where it is, which apps it is
 * from, and what was said of it.
 *
 * @param key - What tells it apart from the others in its list.
 * @param name - What it is called.
 * @param standing - Whether it is new, kept or not brought across.
 * @param detail - Where it is, if anywhere.
 * @param from - The apps it is from.
 * @param notes - What was said of it.
 * @returns The line.
 */
const lineOf = (
  key: string,
  name: string,
  standing: ArrImportStanding,
  detail: string | null,
  from: readonly string[],
  notes: readonly Message[],
) => (
  <li key={key} className="flex flex-col gap-0.5 py-1.5">
    <span className="flex flex-wrap items-center gap-2">
      <span className="font-medium text-text">{name}</span>
      <Badge tone={STANDINGS[standing].tone}>{STANDINGS[standing].label}</Badge>
    </span>
    <span className="text-xs text-muted">
      {detail === null
        ? t('screens.importWizard.arrImportStep.fromApps', { apps: from.join(', ') })
        : t('screens.importWizard.arrImportStep.detailFromApps', {
            detail,
            apps: from.join(', '),
          })}
    </span>
    {notes.map((note, index) => (
      <span key={index} className="text-xs text-muted">
        {translateMessage(note)}
      </span>
    ))}
  </li>
);

/**
 * What bringing a setup in would do, before anything is done: each app read and its version or why
 * it could not be read, the download clients, indexers and quality profiles and whether each is new,
 * already in Valence or cannot be brought across and why, the libraries the apps fill with who is to
 * fulfil each, folders no library holds, how much was being waited for, and a field for each
 * password or key the apps show only masked.
 *
 * @param plan - The plan.
 * @param secrets - Masked secrets typed in so far.
 * @param choices - How each library is to be fulfilled, where changed from handing it off.
 * @param isDisabled - Whether everything is locked while the setup is brought in.
 * @param onSecretChange - Called with a secret as typed.
 * @param onChoose - Called with a library's choice.
 */
const ArrImportPlanView = ({
  plan,
  secrets,
  choices,
  isDisabled,
  onSecretChange,
  onChoose,
}: ArrImportPlanViewProps) => {
  const nothing = (
    <p className="text-sm text-muted">{t('screens.importWizard.arrImportStep.nothingHere')}</p>
  );

  return (
    <div className="flex flex-col gap-5">
      <Section title={t('screens.importWizard.arrImportStep.appsRead')}>
        <ul className="flex flex-col divide-y divide-line">
          {plan.sources.map((source) => (
            <li key={`${source.kind}:${source.url}`} className="flex flex-col gap-0.5 py-1.5">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-text">{source.name}</span>
                <Badge>{ARR_IMPORT_SOURCE_NAMES[source.kind]}</Badge>
                {source.version === null ? null : (
                  <span className="text-xs text-muted">{source.version}</span>
                )}
              </span>
              <span className="text-xs text-muted">
                {source.foundThrough === null
                  ? source.url
                  : t('screens.importWizard.arrImportStep.urlFoundThrough', {
                      url: source.url,
                      through: source.foundThrough,
                    })}
              </span>
              {source.problem === null ? null : (
                <span role="alert" className="text-xs text-error">
                  {translateMessage(source.problem)}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Section>

      {plan.secrets.length === 0 ? null : (
        <Section title={t('screens.importWizard.arrImportStep.passwordsAndKeys')}>
          <p className="mb-3 text-sm text-muted">
            {t('screens.importWizard.arrImportStep.theseAppsShowSecretsMasked')}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {plan.secrets.map((secret) => (
              <Field
                key={secret.key}
                label={
                  secret.field === 'password'
                    ? t('screens.importWizard.arrImportStep.passwordForItem', {
                        item: secret.item,
                      })
                    : t('screens.importWizard.arrImportStep.apiKeyForItem', { item: secret.item })
                }
                description={t('screens.importWizard.arrImportStep.fromApps', {
                  apps: secret.from.join(', '),
                })}
              >
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={secrets[secret.key] ?? ''}
                  disabled={isDisabled}
                  onValueChange={(value) => {
                    onSecretChange(secret.key, value);
                  }}
                />
              </Field>
            ))}
          </div>
        </Section>
      )}

      <Section title={t('common.libraries')}>
        <div className="flex flex-col gap-3">
          {plan.libraries.length === 0 ? nothing : null}
          {plan.libraries.map((library) => (
            <ArrLibraryChoiceRow
              key={library.libraryId}
              library={library}
              choice={choices[library.libraryId] ?? 'handOff'}
              isDisabled={isDisabled}
              onChoose={(choice) => {
                onChoose(library.libraryId, choice);
              }}
            />
          ))}
          {plan.unplacedFolders.length === 0 ? null : (
            <Alert
              tone="warning"
              title={t('screens.importWizard.arrImportStep.noLibraryHoldsTheseFolders')}
            >
              <ul className="flex flex-col gap-0.5">
                {plan.unplacedFolders.map((folder) => (
                  <li key={`${folder.from}:${folder.path}`}>
                    {t('screens.importWizard.arrImportStep.pathFromApp', {
                      path: folder.path,
                      app: folder.from,
                    })}
                  </li>
                ))}
              </ul>
            </Alert>
          )}
        </div>
      </Section>

      <Section title={t('screens.downloadsPanel.downloadClientsTable.downloadClients')}>
        {plan.clients.length === 0 ? (
          nothing
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {plan.clients.map((client) =>
              lineOf(
                client.key,
                client.name,
                client.standing,
                client.url,
                client.from,
                client.notes,
              ),
            )}
          </ul>
        )}
      </Section>

      <Section title={t('common.indexers')}>
        {plan.prowlarr === null ? null : (
          <ul className="flex flex-col">
            {lineOf(
              plan.prowlarr.url,
              t('screens.importWizard.arrImportStep.indexersThroughProwlarr', {
                name: plan.prowlarr.name,
                count: plan.prowlarr.indexerCount,
              }),
              plan.prowlarr.standing,
              plan.prowlarr.url,
              [plan.prowlarr.name],
              [],
            )}
          </ul>
        )}
        {plan.indexers.length === 0 && plan.prowlarr === null ? nothing : null}
        <ul className="flex flex-col divide-y divide-line">
          {plan.indexers.map((indexer) =>
            lineOf(
              indexer.key,
              indexer.name,
              indexer.standing,
              indexer.url,
              indexer.from,
              indexer.notes,
            ),
          )}
        </ul>
      </Section>

      <Section title={t('screens.importWizard.arrImportStep.qualityProfiles')}>
        {plan.profiles.length === 0 ? (
          nothing
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {plan.profiles.map((profile) =>
              lineOf(
                profile.key,
                profile.name,
                profile.standing,
                null,
                [profile.from],
                profile.notes,
              ),
            )}
          </ul>
        )}
      </Section>

      <Section title={t('screens.importWizard.arrImportStep.whatWasBeingWaitedFor')}>
        <ul className="flex flex-col gap-1 text-sm text-text">
          <li>
            {t('screens.importWizard.arrImportStep.monitoredFilms', { count: plan.wanted.films })}
          </li>
          <li>
            {t('screens.importWizard.arrImportStep.monitoredSeries', { count: plan.wanted.series })}
          </li>
          <li>
            {t('screens.importWizard.arrImportStep.monitoredArtists', {
              count: plan.wanted.artists,
            })}
          </li>
          <li>
            {t('screens.importWizard.arrImportStep.waitingRequests', {
              count: plan.wanted.requests,
            })}
          </li>
          {plan.wanted.unaskable === 0 ? null : (
            <li className="text-muted">
              {t('screens.importWizard.arrImportStep.titlesWithNoId', {
                count: plan.wanted.unaskable,
              })}
            </li>
          )}
        </ul>
      </Section>
    </div>
  );
};

ArrImportPlanView.displayName = 'ArrImportPlanView';

export { ArrImportPlanView };
