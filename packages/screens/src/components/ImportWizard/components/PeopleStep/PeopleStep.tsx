import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { fetchImportPeople } from '@ValenceClient/imports/fetchImportPeople';
import { givePlexPin } from '@ValenceClient/imports/givePlexPin';
import type { MediaImportPerson } from '@ValenceContracts/schemas/MediaImport';
import { t } from '@ValenceI18n/t';
import { Choice } from '@ValenceScreens/components/Choice/Choice';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import type { PeopleStepProps } from '@ValenceScreens/components/ImportWizard/components/PeopleStep/PeopleStep.types';

const NOBODY = '';

/**
 * Who comes across: everybody on the old server, each of whom can be left out, which of them is the
 * administrator doing this so their own account is used rather than a new one made, and a Plex
 * Home member's PIN where one is needed to read their watching.
 *
 * @param source - The server being brought across.
 * @param onContinue - Told who to leave out and which of them is the administrator.
 * @param onBack - Told to go back a step.
 */
const PeopleStep = ({ source, onContinue, onBack }: PeopleStepProps) => {
  const [people, setPeople] = useState<MediaImportPerson[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [me, setMe] = useState<string | null>(null);
  const [pins, setPins] = useState<Readonly<Record<string, string>>>({});
  const [pinProblems, setPinProblems] = useState<Readonly<Record<string, string>>>({});

  const read = useCallback(async () => {
    setProblem(null);

    const answer = await fetchImportPeople(source.id);

    if (answer.kind === 'refused') {
      setProblem(answer.refusal?.message ?? t('error.common.thatCouldNotBeDone'));

      return;
    }

    setPeople(answer.value.people);
    setMe((held) => held ?? answer.value.people.find((one) => one.isAdministrator)?.id ?? null);
  }, [source.id]);

  useEffect(() => {
    void read();
  }, [read]);

  if (problem !== null) {
    return (
      <ErrorState
        size="section"
        title={t('error.common.thatCouldNotBeDone')}
        detail={problem}
        onTryAgain={() => {
          void read();
        }}
      />
    );
  }

  if (people === null) {
    return <Spinner center="area" label={t('screens.importWizard.peopleStep.readingWhoIsOnIt')} />;
  }

  const giveTheirPin = async (person: MediaImportPerson) => {
    const answer = await givePlexPin(source.id, { userId: person.id, pin: pins[person.id] ?? '' });

    if (answer.kind === 'refused') {
      setPinProblems((held) => ({
        ...held,
        [person.id]: answer.refusal?.message ?? t('error.common.thatCouldNotBeDone'),
      }));

      return;
    }

    setPinProblems((held) => ({ ...held, [person.id]: '' }));
    await read();
  };

  return (
    <div className="flex flex-col gap-6">
      <Card title={t('screens.importWizard.peopleStep.everybodyOnSource', { source: source.name })}>
        <div className="flex flex-col gap-5">
          <Choice
            label={t('screens.importWizard.peopleStep.whichOfThemIsYou')}
            options={[
              { id: NOBODY, label: t('screens.importWizard.peopleStep.noneOfThem') },
              ...people.map((person) => ({ id: person.id, label: person.name })),
            ]}
            value={me ?? NOBODY}
            onSelect={(id) => {
              setMe(id === NOBODY ? null : id);
            }}
          />

          <p className="text-sm text-muted">
            {t('screens.importWizard.peopleStep.yourOwnAccountIsUsedForYou')}
          </p>

          <ul className="flex flex-col gap-4">
            {people.map((person) => (
              <li key={person.id} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Checkbox
                    label={person.name}
                    checked={!left.has(person.id)}
                    onCheckedChange={(checked) => {
                      setLeft((held) => {
                        const next = new Set(held);

                        if (checked) {
                          next.delete(person.id);
                        } else {
                          next.add(person.id);
                        }

                        return next;
                      });
                    }}
                  />

                  {person.isAdministrator ? (
                    <Badge tone="quiet">{t('common.administrator')}</Badge>
                  ) : null}

                  {person.isDisabled ? (
                    <Badge tone="quiet">{t('screens.importWizard.peopleStep.disabled')}</Badge>
                  ) : null}
                </div>

                {person.access === 'needsPin' ? (
                  <div className="flex flex-wrap items-end gap-2 ps-7">
                    <Field
                      label={t('screens.importWizard.peopleStep.theirPin')}
                      description={t(
                        'screens.importWizard.peopleStep.withoutTheirPinTheyAreLeftOut',
                      )}
                      {...(pinProblems[person.id] === undefined || pinProblems[person.id] === ''
                        ? {}
                        : { error: pinProblems[person.id] })}
                    >
                      <Input
                        type="password"
                        value={pins[person.id] ?? ''}
                        onValueChange={(pin) => {
                          setPins((held) => ({ ...held, [person.id]: pin }));
                        }}
                        autoComplete="new-password"
                      />
                    </Field>

                    <Button
                      variant="secondary"
                      disabled={!/^\d{4}$/.test(pins[person.id] ?? '')}
                      onClick={() => {
                        void giveTheirPin(person);
                      }}
                    >
                      {t('screens.importWizard.peopleStep.usePin')}
                    </Button>
                  </div>
                ) : null}

                {person.access === 'unreadable' ? (
                  <p className="ps-7 text-sm text-muted">
                    {t('screens.importWizard.peopleStep.plexWillNotShareTheirWatching')}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <Button onClick={onBack}>{t('common.back')}</Button>

        <Button
          variant="primary"
          onClick={() => {
            onContinue({ skipUserIds: [...left], meUserId: me });
          }}
        >
          {t('common.continue')}
        </Button>
      </div>
    </div>
  );
};

PeopleStep.displayName = 'PeopleStep';

export { PeopleStep };
