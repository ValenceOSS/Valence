import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { saveSubtitleSetup } from '@ValenceClient/admin/saveSubtitleSetup';
import { SUBTITLE_LANGUAGES } from '@ValenceContracts/constants/SUBTITLE_LANGUAGES';
import { failureOfMissing } from '@ValenceScreens/admin/failureOf';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import type { SubtitleSetup } from '@ValenceContracts/schemas/SubtitleFinding';
import type { SubtitleSettings } from '@ValenceContracts/schemas/SubtitleSettings';
import { SourceRow } from './components/SourceRow/SourceRow';
import { say } from '@ValenceI18n/say';

const LANGUAGE_NAMES = new Intl.DisplayNames(undefined, { type: 'language' });

const LANGUAGE_CHOICES = SUBTITLE_LANGUAGES.map((code) => ({
  id: code,
  label: LANGUAGE_NAMES.of(code) ?? code,
}));

const AUTO = 'auto';

const MODEL_CHOICES: { id: SubtitleSettings['whisperModel']; label: string }[] = [
  { id: 'tiny', label: say('screens.adminArea.subtitlesCard.modelTiny') },
  { id: 'base', label: say('screens.adminArea.subtitlesCard.modelBase') },
  { id: 'small', label: say('common.small') },
  { id: 'medium', label: say('common.medium') },
  { id: 'large-v3-turbo', label: say('screens.adminArea.subtitlesCard.modelLarge') },
];

const HEARD_CHOICES = [
  { id: AUTO, label: say('screens.adminArea.subtitlesCard.whateverIsSpoken') },
  ...LANGUAGE_CHOICES,
];

type Draft = {
  openSubtitlesKey: string;
  openSubtitlesUsername: string;
  openSubtitlesPassword: string;
  subdlKey: string;
  languages: string[];
  isAutomatic: boolean;
  filmMinimumScore: number;
  episodeMinimumScore: number;
  writesSubtitles: boolean;
  whisperModel: SubtitleSettings['whisperModel'];
  whisperLanguage: string | null;
  translatesToEnglish: boolean;
};

/**
 * What the form starts from: the account and languages saved, and every secret left empty, since
 * an empty one keeps what is saved.
 *
 * @param setup - The settings as saved.
 * @returns The form's first state.
 */
const draftOf = (setup: SubtitleSetup): Draft => ({
  openSubtitlesKey: '',
  openSubtitlesUsername: setup.openSubtitlesUsername,
  openSubtitlesPassword: '',
  subdlKey: '',
  languages: [...setup.languages],
  isAutomatic: setup.isAutomatic,
  filmMinimumScore: setup.filmMinimumScore,
  episodeMinimumScore: setup.episodeMinimumScore,
  writesSubtitles: setup.writesSubtitles,
  whisperModel: setup.whisperModel,
  whisperLanguage: setup.whisperLanguage,
  translatesToEnglish: setup.translatesToEnglish,
});

const MATCH_CHOICES = [
  { id: '100', label: say('screens.adminArea.subtitlesCard.exactFileOnly') },
  ...[95, 90, 85, 80, 75, 70, 60, 50].map((score) => ({
    id: score.toString(),
    label: say('screens.adminArea.subtitlesCard.scoreOrMore', { score: score.toString() }),
  })),
  { id: '0', label: say('common.anything') },
];

/**
 * The info button beside a setting's name.
 *
 * @param label - The setting.
 * @param detail - What to say about it.
 * @returns The button.
 */
const about = (label: string, detail: string) => (
  <PanelCardInfo
    label={say('screens.adminArea.statStrip.aboutLabel', { label })}
    detail={detail}
    align="start"
  />
);

/**
 * The minimum scores to offer, keeping one saved that is not among them.
 *
 * @param value - The minimum score saved.
 * @returns The choices.
 */
const matchChoicesFor = (value: number) =>
  MATCH_CHOICES.some((one) => one.id === value.toString())
    ? MATCH_CHOICES
    : [
        ...MATCH_CHOICES,
        {
          id: value.toString(),
          label: say('screens.adminArea.subtitlesCard.scoreOrMore', { score: value.toString() }),
        },
      ].toSorted((one, other) => Number(other.id) - Number(one.id));

/**
 * Where Valence finds subtitles for what the libraries hold, and what it does with them: the
 * languages offered first, fetching on its own, writing them with Whisper, and the keys for
 * OpenSubtitles and SubDL. Each setting saves as it is changed; a key or password is never shown
 * once saved.
 */
const SubtitlesCard = () => {
  const cache = useQueryClient();
  const asked = useQuery(adminQueries.subtitleSetup());
  const [pending, setPending] = useState<Partial<Draft>>({});
  const [secrets, setSecrets] = useState<{
    openSubtitlesKey: string;
    openSubtitlesUsername: string | null;
    openSubtitlesPassword: string;
    subdlKey: string;
  }>({
    openSubtitlesKey: '',
    openSubtitlesUsername: null,
    openSubtitlesPassword: '',
    subdlKey: '',
  });
  const [savingSource, setSavingSource] = useState<'openSubtitles' | 'subdl' | null>(null);
  const title = say('common.subtitles');
  const setup = asked.data;

  if (asked.isError || setup === undefined) {
    return (
      <Card title={title}>
        {asked.isError ? (
          <ErrorState
            size="compact"
            title={say('screens.adminArea.subtitlesCard.theSubtitleSettingsCouldNotBe')}
            tryingAgain={asked.isFetching}
            tryAgainLabel={say('common.tryAgain')}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : (
          <Spinner
            center="area"
            size="sm"
            label={say('screens.adminArea.subtitlesCard.readingTheSubtitleSettings')}
          />
        )}
      </Card>
    );
  }

  const shown = { ...draftOf(setup), ...pending };

  const save = (patch: Partial<Draft>): Promise<boolean> => {
    setPending((was) => ({ ...was, ...patch }));

    return saveSubtitleSetup({ ...shown, ...patch }).then((answer) => {
      setPending({});

      if (
        tellOutcome(
          say('screens.adminArea.subtitlesCard.savedTheSubtitleSettings'),
          failureOfMissing(answer),
        ) &&
        answer !== null
      ) {
        cache.setQueryData(adminQueries.subtitleSetup().queryKey, answer);
        void cache.invalidateQueries({ queryKey: ['subtitles'] });

        return true;
      }

      return false;
    });
  };

  const username = secrets.openSubtitlesUsername ?? setup.openSubtitlesUsername;

  return (
    <div className="flex flex-col gap-4">
      <Card
        title={title}
        padding="none"
        actions={about(
          title,
          say('screens.adminArea.subtitlesCard.findSubtitlesForWhatYourLibraries'),
        )}
      >
        <List inset>
          <ListRow
            title={say('screens.adminArea.subtitlesCard.languages')}
            description={say('screens.adminArea.subtitlesCard.languagesDetail')}
          >
            <Select
              multiple
              aria-label={say('screens.adminArea.subtitlesCard.languages')}
              size="sm"
              placeholder={say('common.none')}
              value={shown.languages}
              onValueChange={(languages) => {
                void save({ languages });
              }}
              className="w-56 max-w-full"
            >
              {LANGUAGE_CHOICES.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </ListRow>

          <ListRow
            title={say('screens.adminArea.subtitlesCard.fetchAutomatically')}
            description={say('screens.adminArea.subtitlesCard.fetchAutomaticallyDetail')}
          >
            <Switch
              label={say('screens.adminArea.subtitlesCard.fetchAutomatically')}
              hideLabel
              checked={shown.isAutomatic}
              onCheckedChange={() => {
                void save({ isAutomatic: !shown.isAutomatic });
              }}
            />
          </ListRow>

          {shown.isAutomatic
            ? (['film', 'episode'] as const).map((which) => {
                const value = which === 'film' ? shown.filmMinimumScore : shown.episodeMinimumScore;
                const label =
                  which === 'film'
                    ? say('screens.adminArea.subtitlesCard.filmMatch')
                    : say('screens.adminArea.subtitlesCard.episodeMatch');

                return (
                  <ListRow
                    key={which}
                    title={label}
                    info={about(
                      label,
                      say('screens.adminArea.subtitlesCard.onlyTakesASubtitleThatScores'),
                    )}
                    description={
                      which === 'film'
                        ? say('screens.adminArea.subtitlesCard.filmMatchDetail')
                        : say('screens.adminArea.subtitlesCard.episodeMatchDetail')
                    }
                  >
                    <Select
                      aria-label={label}
                      size="sm"
                      className="w-56 max-w-full"
                      value={value.toString()}
                      onValueChange={(next) => {
                        if (next !== null) {
                          ((id) => {
                            void save(
                              which === 'film'
                                ? { filmMinimumScore: Number(id) }
                                : { episodeMinimumScore: Number(id) },
                            );
                          })(next);
                        }
                      }}
                    >
                      {matchChoicesFor(value).map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </ListRow>
                );
              })
            : null}

          <ListRow
            title={say('screens.adminArea.subtitlesCard.writeSubtitlesWithWhisper')}
            info={about(
              say('screens.adminArea.subtitlesCard.whisper'),
              setup.canWriteSubtitles
                ? say('screens.adminArea.subtitlesCard.forFilmsAndEpisodesWithNoSubtitles')
                : say('screens.adminArea.subtitlesCard.whisperIsNotInstalledWithThe'),
            )}
            description={
              setup.canWriteSubtitles
                ? say('screens.adminArea.subtitlesCard.whisperDetail')
                : say('screens.adminArea.subtitlesCard.whisperNotInstalled')
            }
          >
            <Switch
              label={say('screens.adminArea.subtitlesCard.writeSubtitlesWithWhisper')}
              hideLabel
              checked={shown.writesSubtitles}
              disabled={!setup.canWriteSubtitles && !shown.writesSubtitles}
              onCheckedChange={() => {
                void save({ writesSubtitles: !shown.writesSubtitles });
              }}
            />
          </ListRow>

          {shown.writesSubtitles ? (
            <>
              <ListRow
                title={say('screens.adminArea.hardware.model')}
                description={say('screens.adminArea.subtitlesCard.modelDetail')}
              >
                <Select
                  aria-label={say('screens.adminArea.hardware.model')}
                  size="sm"
                  className="w-56 max-w-full"
                  value={shown.whisperModel}
                  onValueChange={(next) => {
                    if (next !== null) {
                      ((id) => {
                        const picked = MODEL_CHOICES.find((choice) => choice.id === id);

                        if (picked !== undefined) {
                          void save({ whisperModel: picked.id });
                        }
                      })(next);
                    }
                  }}
                >
                  {MODEL_CHOICES.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </Select>
              </ListRow>

              <ListRow
                title={say('screens.adminArea.subtitlesCard.languageSpoken')}
                description={say('screens.adminArea.subtitlesCard.languageSpokenDetail')}
              >
                <Select
                  aria-label={say('screens.adminArea.subtitlesCard.languageSpoken')}
                  size="sm"
                  className="w-56 max-w-full"
                  value={shown.whisperLanguage ?? AUTO}
                  onValueChange={(next) => {
                    if (next !== null) {
                      ((id) => {
                        void save({ whisperLanguage: id === AUTO ? null : id });
                      })(next);
                    }
                  }}
                >
                  {HEARD_CHOICES.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </Select>
              </ListRow>

              <ListRow
                title={say('screens.adminArea.subtitlesCard.writeThemInEnglish')}
                description={say('screens.adminArea.subtitlesCard.translatesWhatIsSaidIntoEnglish')}
              >
                <Switch
                  label={say('screens.adminArea.subtitlesCard.writeThemInEnglish')}
                  hideLabel
                  checked={shown.translatesToEnglish}
                  onCheckedChange={() => {
                    void save({ translatesToEnglish: !shown.translatesToEnglish });
                  }}
                />
              </ListRow>
            </>
          ) : null}
        </List>
      </Card>

      <Card title={say('common.sources')} padding="none">
        <List inset>
          <SourceRow
            title={say('screens.adminArea.subtitlesCard.openSubtitles')}
            description={
              setup.openSubtitlesUsername === ''
                ? say('screens.adminArea.subtitlesCard.openSubtitlesDetail')
                : say('screens.adminArea.subtitlesCard.openSubtitlesDetailWithAccount', {
                    username: setup.openSubtitlesUsername,
                  })
            }
            isSet={setup.hasOpenSubtitlesKey}
            freeKeyAt="https://www.opensubtitles.com/en/consumers"
            canSave={
              secrets.openSubtitlesKey !== '' ||
              secrets.openSubtitlesPassword !== '' ||
              username !== setup.openSubtitlesUsername
            }
            isSaving={savingSource === 'openSubtitles'}
            onCancel={() => {
              setSecrets((was) => ({
                ...was,
                openSubtitlesKey: '',
                openSubtitlesUsername: null,
                openSubtitlesPassword: '',
              }));
            }}
            onSave={() => {
              setSavingSource('openSubtitles');

              return save({
                openSubtitlesKey: secrets.openSubtitlesKey,
                openSubtitlesUsername: username,
                openSubtitlesPassword: secrets.openSubtitlesPassword,
              }).then((isSaved) => {
                setSavingSource(null);

                if (isSaved) {
                  setSecrets((was) => ({
                    ...was,
                    openSubtitlesKey: '',
                    openSubtitlesUsername: null,
                    openSubtitlesPassword: '',
                  }));
                }

                return isSaved;
              });
            }}
            fields={
              <>
                <Field label={say('common.aPIKey')}>
                  <Input
                    type="password"
                    autoComplete="off"
                    size="sm"
                    placeholder={
                      setup.hasOpenSubtitlesKey
                        ? say('screens.adminArea.emailCard.savedLeaveEmptyToKeep')
                        : ''
                    }
                    value={secrets.openSubtitlesKey}
                    onValueChange={(openSubtitlesKey) => {
                      setSecrets((was) => ({ ...was, openSubtitlesKey }));
                    }}
                  />
                </Field>
                <div className="grid items-start gap-3 sm:grid-cols-2">
                  <Field label={say('common.username')}>
                    <Input
                      autoComplete="off"
                      size="sm"
                      value={username}
                      onValueChange={(openSubtitlesUsername) => {
                        setSecrets((was) => ({ ...was, openSubtitlesUsername }));
                      }}
                    />
                  </Field>
                  <Field label={say('common.password')}>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      size="sm"
                      placeholder={
                        setup.hasOpenSubtitlesPassword
                          ? say('screens.adminArea.emailCard.savedLeaveEmptyToKeep')
                          : ''
                      }
                      value={secrets.openSubtitlesPassword}
                      onValueChange={(openSubtitlesPassword) => {
                        setSecrets((was) => ({ ...was, openSubtitlesPassword }));
                      }}
                    />
                  </Field>
                </div>
              </>
            }
          />

          <SourceRow
            title={say('screens.adminArea.subtitlesCard.subdl')}
            description={say('screens.adminArea.subtitlesCard.askedToo')}
            isSet={setup.hasSubdlKey}
            freeKeyAt="https://subdl.com/panel/api"
            canSave={secrets.subdlKey !== ''}
            isSaving={savingSource === 'subdl'}
            onCancel={() => {
              setSecrets((was) => ({ ...was, subdlKey: '' }));
            }}
            onSave={() => {
              setSavingSource('subdl');

              return save({ subdlKey: secrets.subdlKey }).then((isSaved) => {
                setSavingSource(null);

                if (isSaved) {
                  setSecrets((was) => ({ ...was, subdlKey: '' }));
                }

                return isSaved;
              });
            }}
            fields={
              <Field label={say('common.aPIKey')}>
                <Input
                  type="password"
                  autoComplete="off"
                  size="sm"
                  value={secrets.subdlKey}
                  onValueChange={(subdlKey) => {
                    setSecrets((was) => ({ ...was, subdlKey }));
                  }}
                />
              </Field>
            }
          />
        </List>
      </Card>
    </div>
  );
};

SubtitlesCard.displayName = 'SubtitlesCard';

export { SubtitlesCard };
