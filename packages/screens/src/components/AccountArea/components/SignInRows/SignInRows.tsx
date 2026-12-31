import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { t } from "@ValenceI18n/t";
import type { SignInRowsProps } from "@ValenceScreens/components/AccountArea/components/SignInRows/SignInRows.types";

/**
 * The username and email an account signs in with, to read but not to change, since only an
 * administrator may change either. A detail the account does not have is left out rather than
 * shown empty.
 *
 * @param user - Whose account it is.
 */
const SignInRows = ({ user }: SignInRowsProps) =>
  [
    { id: "username", title: t("common.username"), value: user.username ?? null },
    { id: "email", title: t("common.email"), value: user.email },
  ].map((detail) =>
    detail.value === null ? null : (
      <ListRow key={detail.id} title={detail.title}>
        <span className="truncate text-sm text-muted">{detail.value}</span>
      </ListRow>
    ),
  );

SignInRows.displayName = "SignInRows";

export { SignInRows };
