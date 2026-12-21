import { Bin, PenLine } from '@keyline-icons/react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, StyleSheet, View } from 'react-native';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import { deletePasskey, listPasskeys, renamePasskey } from '@ValenceClient/session/auth';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { Words } from '@ValenceMobile/components/Words/Words';
import { PASSKEYS } from '@ValenceMobile/components/TheAccount/PASSKEYS';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';

const styles = StyleSheet.create({
  act: { padding: 10 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  section: { gap: 10, padding: 16 },
  words: { flex: 1, gap: 2 },
});

/**
 * The passkeys this account signs in with, each to rename or, asked first, remove. A passkey is
 * added from the web, which is where a passkey can be made for a server at an address of its
 * owner's choosing.
 */
const ThePasskeys = () => {
  const cache = useQueryClient();
  const colours = useTheColours();
  const passkeys = useQuery({ queryKey: PASSKEYS, queryFn: listPasskeys });

  return (
    <AGroup>
      <View style={styles.section}>
        {passkeys.isPending ? <ASpinner colour={colours.textMuted} /> : null}

        {(passkeys.data ?? []).length === 0 && !passkeys.isPending ? (
          <Words tone="muted">{say('phone.theAccount.theSecurity.noPasskeysYetAddOneFrom')}</Words>
        ) : null}

        {(passkeys.data ?? []).map((passkey) => {
          const name = passkey.name ?? say('phone.theAccount.theSecurity.aPasskey');
          const added =
            passkey.createdAt === null || passkey.createdAt === undefined
              ? null
              : saidWhen(passkey.createdAt);

          return (
            <View key={passkey.id} style={styles.row}>
              <View style={styles.words}>
                <Words>{name}</Words>
                {added === null ? null : (
                  <Words size="small" tone="muted">
                    {say('phone.theAccount.theSecurity.addedCreatedAt', { createdAt: added })}
                  </Words>
                )}
              </View>

              <Button
                tone="bare"
                label={say('common.renameName', { name })}
                onPress={() => {
                  Alert.prompt(
                    say('phone.theAccount.theSecurity.renamePasskey'),
                    undefined,
                    (next) => {
                      if (next.trim() !== '') {
                        void renamePasskey(passkey.id, next.trim()).then(async () =>
                          cache.invalidateQueries({ queryKey: PASSKEYS }),
                        );
                      }
                    },
                    'plain-text',
                    name,
                  );
                }}
              >
                <View style={styles.act}>
                  <Icon of={PenLine} size={18} colour={colours.textMuted} />
                </View>
              </Button>

              <Button
                tone="bare"
                label={say('common.forgetName', { name })}
                onPress={() => {
                  Alert.alert(
                    say('common.removeName', { name }),
                    say('phone.theAccount.theSecurity.itWillNoLongerSignYou'),
                    [
                      { text: say('common.keepIt'), style: 'cancel' },
                      {
                        text: say('common.removeIt'),
                        style: 'destructive',
                        onPress: () => {
                          void deletePasskey(passkey.id).then(async () =>
                            cache.invalidateQueries({ queryKey: PASSKEYS }),
                          );
                        },
                      },
                    ],
                  );
                }}
              >
                <View style={styles.act}>
                  <Icon of={Bin} size={18} colour={colours.textMuted} />
                </View>
              </Button>
            </View>
          );
        })}
      </View>
    </AGroup>
  );
};

ThePasskeys.displayName = 'ThePasskeys';

export { ThePasskeys };
