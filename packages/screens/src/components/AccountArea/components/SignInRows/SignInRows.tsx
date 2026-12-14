import { SettingRow } from '@ValenceUI/SettingRow';
import { say } from '@ValenceI18n/say';
import type { SignInRowsProps } from './SignInRows.types';

/**
 * The username and email an account signs in with, to read but not to change, since only an
 * administrator may change either. A detail the account does not have is left out rather than
 * shown empty.
 *
 * @param user - Whose account it is.
 */
const SignInRows = ({ user }: SignInRowsProps) =>
  [
    { id: 'username', title: say('common.username'), value: user.username ?? null },
    { id: 'email', title: say('common.email'), value: user.email },
  ].map((detail) =>
    detail.value === null ? null : (
      <SettingRow key={detail.id} title={detail.title}>
        <span className="truncate text-sm text-text-muted">{detail.value}</span>
      </SettingRow>
    ),
  );

SignInRows.displayName = 'SignInRows';

export { SignInRows };
