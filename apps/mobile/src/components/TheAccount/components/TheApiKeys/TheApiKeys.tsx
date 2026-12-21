import { Bin, Plus } from '@keyline-icons/react-native';
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { AnAccountRow } from '@ValenceMobile/components/AnAccountRow/AnAccountRow';
import { ASecretToKeep } from '@ValenceMobile/components/ASecretToKeep/ASecretToKeep';
import { AStepCard } from '@ValenceMobile/components/AStepCard/AStepCard';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { TextField } from '@ValenceMobile/components/TextField/TextField';
import { Toggle } from '@ValenceMobile/components/Toggle/Toggle';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { RequestFailed } from '@ValenceClient/query/RequestFailed';
import {
  createApiKey,
  fetchApiKeys,
  revokeApiKey,
  setApiKeyEnabled,
} from '@ValenceClient/account/fetchApiKeys';
import { describeKeyLastUsed } from '@ValenceClient/account/describeKeyLastUsed';
import type { ApiKey } from '@ValenceContracts/schemas/ApiKey';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

const NOT_ALLOWED = 403;

const styles = StyleSheet.create({
  key: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 10 },
  said: { flex: 1, gap: 2 },
  whole: { gap: 12, padding: 16 },
});

/**
 * The API keys on this account, as the web's security panel lists them: what each may do, when it
 * was last used, a switch to turn it off and on and a way to revoke it, and the making of a new
 * one, which is shown once — pressed to copy — and never again, since the server keeps only a hash
 * of it. Revoking asks first, since whatever uses the key stops working at once.
 */
const TheApiKeys = () => {
  const colours = useTheColours();
  const [keys, setKeys] = useState<ApiKey[] | null>(null);
  const [isReading, setIsReading] = useState(true);
  const [isNotAllowed, setIsNotAllowed] = useState(false);
  const [name, setName] = useState('');
  const [isMaking, setIsMaking] = useState(false);
  const [made, setMade] = useState<{ name: string; key: string } | null>(null);
  const [hasMade, setHasMade] = useState(false);

  const read = useCallback(async () => {
    try {
      setKeys(await fetchApiKeys());
    } catch (error) {
      setIsNotAllowed(error instanceof RequestFailed && error.status === NOT_ALLOWED);
      setKeys(null);
    }

    setIsReading(false);
  }, []);

  useEffect(() => {
    void read();
  }, [read]);

  const make = () => {
    if (name.trim() === '') {
      return;
    }

    setIsMaking(true);
    void createApiKey({
      name: name.trim(),
      expiresInDays: null,
      permissions: null,
      rateLimit: null,
    })
      .then(async (key) => {
        if (key !== null) {
          setHasMade(true);
          setMade({ name: key.name, key: key.key });
          setName('');
        }

        await read();
      })
      .finally(() => {
        setIsMaking(false);
      });
  };

  if (isReading || isNotAllowed || keys === null) {
    return (
      <AGroup>
        <View style={styles.whole}>
          {isReading ? (
            <ASpinner colour={colours.textMuted} />
          ) : isNotAllowed ? (
            <Words tone="muted">{say('screens.apiKeyPanel.thisAccountIsNotAllowedTo')}</Words>
          ) : (
            <Words tone="danger">{say('screens.apiKeyPanel.yourKeysCouldNotBeRead')}</Words>
          )}
        </View>
      </AGroup>
    );
  }

  return (
    <>
      {made === null ? null : (
        <AStepCard key="made" isArrived={false}>
          <ASecretToKeep
            says={say('screens.apiKeyPanel.copyNameNowItWillNotBeShownAgain', { name: made.name })}
            secrets={[{ name: say('common.aPIKey'), value: made.key }]}
            onDone={() => {
              setMade(null);
            }}
          />
        </AStepCard>
      )}

      {made === null ? (
        <AStepCard key="making" isArrived={!hasMade}>
          <AGroup>
            <View style={styles.whole}>
              <Words size="small" tone="muted">
                {say('screens.apiKeyPanel.aKeyLetsSomethingThatIs')}
              </Words>

              <TextField
                label={say('screens.apiKeyPanel.whatIsThisKeyFor')}
                placeholder={say('screens.apiKeyPanel.homeAssistant')}
                value={name}
                onValueChange={setName}
                onSubmit={make}
              />
            </View>

            <AnAccountRow
              icon={Plus}
              says={say('screens.apiKeyPanel.createKey')}
              isBusy={isMaking}
              isDisabled={name.trim() === ''}
              onPress={make}
            />
          </AGroup>
        </AStepCard>
      ) : null}

      <AStepCard isArrived>
        <AGroup>
          <View style={styles.whole}>
            {keys.length === 0 ? (
              <Words size="small" tone="muted">
                {say('screens.apiKeyPanel.noKeysYet')}
              </Words>
            ) : (
              keys.map((key) => (
                <View key={key.id} style={styles.key}>
                  <View style={styles.said}>
                    <Words isStrong>{key.name}</Words>
                    <Words size="small" tone="muted">
                      {[
                        describeKeyLastUsed(key.lastRequestAt),
                        key.permissions === null
                          ? say('screens.apiKeyPanel.noPermissions')
                          : sayCount('common.count.permissions', key.permissions.length),
                      ].join(' · ')}
                    </Words>
                  </View>

                  <Toggle
                    label={
                      key.enabled
                        ? say('common.turnNameOff', { name: key.name })
                        : say('common.turnNameOn', { name: key.name })
                    }
                    isOn={key.enabled}
                    onToggle={() => {
                      void setApiKeyEnabled(key.id, !key.enabled).then(() => read());
                    }}
                  />

                  <Button
                    tone="bare"
                    label={say('screens.apiKeyPanel.revokeName', { name: key.name })}
                    onPress={() => {
                      Alert.alert(
                        say('screens.apiKeyPanel.revokeName', { name: key.name }),
                        undefined,
                        [
                          { text: say('common.cancel'), style: 'cancel' },
                          {
                            text: say('screens.apiKeyPanel.revokeName', { name: key.name }),
                            style: 'destructive',
                            onPress: () => {
                              void revokeApiKey(key.id).then(() => read());
                            },
                          },
                        ],
                      );
                    }}
                  >
                    <Icon of={Bin} size={20} colour={colours.danger} />
                  </Button>
                </View>
              ))
            )}
          </View>
        </AGroup>
      </AStepCard>
    </>
  );
};

TheApiKeys.displayName = 'TheApiKeys';

export { TheApiKeys };
