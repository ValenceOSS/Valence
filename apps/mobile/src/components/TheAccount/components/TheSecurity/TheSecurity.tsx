import { AppWindow, CodeXml, KeyRound, ShieldCheck } from '@keyline-icons/react-native';
import { useQuery } from '@tanstack/react-query';
import { fetchApiKeys } from '@ValenceClient/account/fetchApiKeys';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { RequestFailed } from '@ValenceClient/query/RequestFailed';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { listPasskeys } from '@ValenceClient/session/auth';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { AnAccountRow } from '@ValenceMobile/components/AnAccountRow/AnAccountRow';
import { PASSKEYS } from '@ValenceMobile/components/TheAccount/PASSKEYS';
import { say } from '@ValenceI18n/say';
import type { TheSecurityProps } from './TheSecurity.types';

const API_KEYS = ['account', 'apiKeys'] as const;

const NOT_ALLOWED = 403;

/**
 * How this account signs in and what else may act as it, each a row opening a page of its own:
 * two-factor authentication, on or off; its passkeys, how many; its API keys, where the account may
 * make them; and an app password for each plugin that answers apps outside Valence.
 *
 * @param onOpen - Opens one of its pages.
 */
const TheSecurity = ({ onOpen }: TheSecurityProps) => {
  const who = useQuery(sessionQueries.who());
  const passkeys = useQuery({ queryKey: PASSKEYS, queryFn: listPasskeys });
  const apiKeys = useQuery({ queryKey: API_KEYS, queryFn: fetchApiKeys, retry: false });
  const contributions = useQuery(pluginQueries.contributions());
  const plugins = contributions.data?.apps ?? [];
  const passkeyCount = passkeys.data?.length ?? 0;
  const keyCount = apiKeys.data?.length ?? 0;
  const isKeyless = apiKeys.error instanceof RequestFailed && apiKeys.error.status === NOT_ALLOWED;

  return (
    <>
      <AGroup title={say('common.signingIn')}>
        <AnAccountRow
          icon={ShieldCheck}
          says={say('common.twoStepSignIn')}
          value={who.data?.twoFactorEnabled === true ? say('common.on') : say('common.off')}
          onPress={() => {
            onOpen('twoFactor');
          }}
        />
        <AnAccountRow
          icon={KeyRound}
          says={say('common.passkeys')}
          {...(passkeyCount === 0 ? {} : { value: passkeyCount.toString() })}
          onPress={() => {
            onOpen('passkeys');
          }}
        />
      </AGroup>

      {isKeyless ? null : (
        <AGroup>
          <AnAccountRow
            icon={CodeXml}
            says={say('screens.accountArea.aPIKeys')}
            {...(keyCount === 0 ? {} : { value: keyCount.toString() })}
            onPress={() => {
              onOpen('apiKeys');
            }}
          />
        </AGroup>
      )}

      {plugins.length === 0 ? null : (
        <AGroup title={say('screens.appPasswordsPanel.appPasswords')}>
          {plugins.map((plugin) => (
            <AnAccountRow
              key={plugin.pluginId}
              icon={AppWindow}
              says={plugin.pluginName}
              onPress={() => {
                onOpen(`appPasswords:${plugin.pluginId}`);
              }}
            />
          ))}
        </AGroup>
      )}
    </>
  );
};

TheSecurity.displayName = 'TheSecurity';

export { TheSecurity };
