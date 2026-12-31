import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { connectImportSource } from '@ValenceClient/imports/connectImportSource';
import { forgetImportSource } from '@ValenceClient/imports/forgetImportSource';
import { MediaImportKindSchema } from '@ValenceContracts/schemas/MediaImport';
import type { MediaImportKind } from '@ValenceContracts/schemas/MediaImport';
import { t } from '@ValenceI18n/t';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import type { SourceStepProps } from '@ValenceScreens/components/ImportWizard/components/SourceStep/SourceStep.types';

/**
 * The words that help somebody find what each kind of server asks for.
 *
 * @param kind - The kind of server.
 * @returns Its name, an example address, what its key is called and where to find it.
 */
const wordsFor = (kind: MediaImportKind) =>
  kind === 'plex'
    ? {
        title: t('screens.importWizard.sourceStep.plex'),
        address: t('screens.importWizard.sourceStep.plexAddressExample'),
        key: t('screens.importWizard.sourceStep.plexToken'),
        where: t('screens.importWizard.sourceStep.whereToFindAPlexToken'),
      }
    : kind === 'emby'
      ? {
          title: t('screens.importWizard.sourceStep.emby'),
          address: t('screens.importWizard.sourceStep.mediaBrowserAddressExample'),
          key: t('common.aPIKey'),
          where: t('screens.importWizard.sourceStep.whereToFindAnEmbyKey'),
        }
      : {
          title: t('screens.importWizard.sourceStep.jellyfin'),
          address: t('screens.importWizard.sourceStep.mediaBrowserAddressExample'),
          key: t('common.aPIKey'),
          where: t('screens.importWizard.sourceStep.whereToFindAJellyfinKey'),
        };

/**
 * The first step of bringing everything across: which server it comes from, where it answers and
 * its key, checked by reading it before going on, or a server connected before to carry on with.
 *
 * @param sources - The servers already connected.
 * @param onConnected - Told the server to go on with.
 * @param onForgotten - Told when a connected server is forgotten.
 */
const SourceStep = ({ sources, onConnected, onForgotten }: SourceStepProps) => {
  const [kind, setKind] = useState<MediaImportKind>('jellyfin');
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const words = wordsFor(kind);

  const connect = async () => {
    setIsConnecting(true);
    setProblem(null);

    const answer = await connectImportSource({ kind, url: url.trim(), token: token.trim() });

    setIsConnecting(false);

    if (answer.kind === 'refused') {
      setProblem(answer.refusal?.message ?? t('error.common.thatCouldNotBeDone'));

      return;
    }

    onConnected(answer.value);
  };

  return (
    <div className="flex flex-col gap-6">
      {sources.length === 0 ? null : (
        <Card title={t('screens.importWizard.sourceStep.connectedBefore')}>
          <ul className="flex flex-col gap-2">
            {sources.map((source) => (
              <li key={source.id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-sm text-text">
                  {t('screens.importWizard.sourceStep.nameAtAddress', {
                    name: source.name,
                    address: source.url,
                  })}
                </span>

                <span className="flex shrink-0 gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      void forgetImportSource(source.id).then((answer) => {
                        if (answer.kind === 'answered') {
                          onForgotten(source.id);
                        }
                      });
                    }}
                  >
                    {t('common.forget')}
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={() => {
                      onConnected(source);
                    }}
                  >
                    {t('screens.importWizard.sourceStep.carryOn')}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title={t('common.server')}>
        <div className="flex flex-col gap-4">
          <RadioGroup
            label={t('screens.importWizard.sourceStep.whereIsEverythingNow')}
            look="tiles"
            value={kind}
            onValueChange={(chosen) => {
              const read = MediaImportKindSchema.safeParse(chosen);

              if (read.success) {
                setKind(read.data);
              }
            }}
          >
            {(['jellyfin', 'emby', 'plex'] as const).map((one) => (
              <Radio
                key={one}
                value={one}
                label={wordsFor(one).title}
                description={
                  one === 'plex'
                    ? t('screens.importWizard.sourceStep.signsInWithPlexToken')
                    : t('screens.importWizard.sourceStep.signsInWithApiKey')
                }
              />
            ))}
          </RadioGroup>

          <Field
            label={t('common.address')}
            description={t('screens.importWizard.sourceStep.theAddressValenceCanReachItOn')}
          >
            <Input
              type="url"
              value={url}
              onValueChange={setUrl}
              placeholder={words.address}
              autoComplete="url"
            />
          </Field>

          <Field
            label={words.key}
            description={words.where}
            {...(problem === null ? {} : { error: problem })}
          >
            <Input
              type="password"
              value={token}
              onValueChange={setToken}
              autoComplete="new-password"
            />
          </Field>

          <div className="flex justify-end">
            <Button
              variant="primary"
              loading={isConnecting}
              disabled={url.trim() === '' || token.trim() === ''}
              onClick={() => {
                void connect();
              }}
            >
              {t('common.connect')}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

SourceStep.displayName = 'SourceStep';

export { SourceStep };
