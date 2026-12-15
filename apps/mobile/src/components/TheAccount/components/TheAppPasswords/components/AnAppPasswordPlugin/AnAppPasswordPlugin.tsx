import { Bin } from '@keyline-icons/react-native';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ACopyable } from '@ValenceMobile/components/ACopyable/ACopyable';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { TextField } from '@ValenceMobile/components/TextField/TextField';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { makeAppPassword } from '@ValenceClient/plugins/makeAppPassword';
import { removeAppPassword } from '@ValenceClient/plugins/removeAppPassword';
import { describeKeyLastUsed } from '@ValenceClient/account/describeKeyLastUsed';
import type { MadeAppPassword } from '@ValenceContracts/schemas/Plugin';
import { say } from '@ValenceI18n/say';
import type { AnAppPasswordPluginProps } from './AnAppPasswordPlugin.types';

const MOST_LABEL_CHARACTERS = 60;

const styles = StyleSheet.create({
  block: { gap: 6 },
  made: { borderRadius: 12, borderWidth: 1, gap: 6, padding: 12 },
  making: { gap: 10 },
  password: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 10 },
  said: { flex: 1, gap: 2 },
  whole: { gap: 20, padding: 16 },
});

/**
 * One plugin's app passwords for this profile, as the web's security page lists them: the address
 * an app is given, the password just made shown this once — each pressed to copy — a way to make
 * another, and each one made with its username, when it was last used and a way to remove it, which
 * asks first, since the app using it stops signing in at once.
 *
 * @param pluginId - The plugin.
 * @param pluginName - Its name, as people know it.
 */
const AnAppPasswordPlugin = ({ pluginId, pluginName }: AnAppPasswordPluginProps) => {
  const colours = useTheColours();
  const queryClient = useQueryClient();
  const read = useQuery(pluginQueries.appPasswords(pluginId));
  const [label, setLabel] = useState('');
  const [isMaking, setIsMaking] = useState(false);
  const [made, setMade] = useState<MadeAppPassword | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const readAgain = () =>
    queryClient.invalidateQueries({ queryKey: pluginQueries.appPasswords(pluginId).queryKey });

  const sayProblem = (error: Error | string) => {
    setProblem(error instanceof Error ? error.message : error);
  };

  const make = () => {
    if (label.trim() === '' || isMaking) {
      return;
    }

    setIsMaking(true);
    setProblem(null);

    void makeAppPassword(pluginId, label.trim())
      .then(async (password) => {
        setMade(password);
        setLabel('');
        await readAgain();
      })
      .catch(sayProblem)
      .finally(() => {
        setIsMaking(false);
      });
  };

  if (read.isPending) {
    return (
      <View style={styles.whole}>
        <ASpinner colour={colours.textMuted} />
      </View>
    );
  }

  if (read.isError) {
    return (
      <View style={styles.whole}>
        <Words tone="danger">
          {say('screens.appPasswordsPanel.yourAppPasswordsCouldNotBeRead')}
        </Words>
      </View>
    );
  }

  return (
    <View style={styles.whole}>
      <View style={styles.block}>
        <Words isStrong>{pluginName}</Words>
        <Words size="small" tone="muted">
          {say('screens.appPasswordsPanel.appsSignInToPluginName', { pluginName })}
        </Words>
      </View>

      <View style={styles.block}>
        <Words isStrong>{say('screens.appPasswordsPanel.address')}</Words>
        <Words size="small" tone="muted">
          {say('screens.appPasswordsPanel.giveThisAddressToTheApp', {
            routes: read.data.routes.map((route) => route.title).join(', '),
          })}
        </Words>
        <ACopyable value={read.data.address} name={say('screens.appPasswordsPanel.address')} />
      </View>

      {made === null ? null : (
        <View style={[styles.made, { borderColor: colours.highlight }]}>
          <Words size="small" tone="accent">
            {say('screens.appPasswordsPanel.copyThePasswordNow')}
          </Words>
          <Words size="small" tone="muted">
            {say('common.username')}
          </Words>
          <ACopyable value={made.password.login} name={say('common.username')} />
          <Words size="small" tone="muted">
            {say('common.password')}
          </Words>
          <ACopyable value={made.secret} name={say('common.password')} />
        </View>
      )}

      <View style={styles.making}>
        <TextField
          label={say('screens.appPasswordsPanel.whatIsItFor')}
          placeholder={say('screens.appPasswordsPanel.myPhone')}
          value={label}
          onValueChange={(value) => {
            setLabel(value.slice(0, MOST_LABEL_CHARACTERS));
          }}
          onSubmit={make}
        />

        <Button isBusy={isMaking} isDisabled={label.trim() === ''} onPress={make}>
          {say('screens.appPasswordsPanel.makeAppPassword')}
        </Button>
      </View>

      {problem === null ? null : <Words tone="danger">{problem}</Words>}

      {read.data.passwords.length === 0 ? (
        <Words size="small" tone="muted">
          {say('screens.appPasswordsPanel.noAppPasswordsYet')}
        </Words>
      ) : (
        read.data.passwords.map((password) => (
          <View key={password.id} style={styles.password}>
            <View style={styles.said}>
              <Words isStrong>{password.label}</Words>
              <Words size="small" tone="muted">
                {[password.login, describeKeyLastUsed(password.lastUsedAt)].join(' · ')}
              </Words>
            </View>

            <Button
              tone="bare"
              label={say('screens.appPasswordsPanel.removeLabel', { label: password.label })}
              onPress={() => {
                Alert.alert(
                  say('screens.appPasswordsPanel.removeThisAppPassword'),
                  say('screens.appPasswordsPanel.labelStopsWorking', {
                    label: password.label,
                    pluginName,
                  }),
                  [
                    { text: say('common.cancel'), style: 'cancel' },
                    {
                      text: say('common.removeIt'),
                      style: 'destructive',
                      onPress: () => {
                        void removeAppPassword(pluginId, password.id)
                          .then(async () => {
                            if (made?.password.id === password.id) {
                              setMade(null);
                            }

                            await readAgain();
                          })
                          .catch(sayProblem);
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
  );
};

AnAppPasswordPlugin.displayName = 'AnAppPasswordPlugin';

export { AnAppPasswordPlugin };
