import { useEffect, useState } from "react";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { isUsernameAvailable } from "@ValenceClient/admin/isUsernameAvailable";
import { UsernameSchema } from "@ValenceContracts/schemas/SetupLink";
import { MAXIMUM_USERNAME_LENGTH } from "@ValenceContracts/constants/MAXIMUM_USERNAME_LENGTH";
import { MINIMUM_USERNAME_LENGTH } from "@ValenceContracts/constants/MINIMUM_USERNAME_LENGTH";
import { t } from "@ValenceI18n/t";
import type { UsernameFieldProps } from "@ValenceScreens/components/UsernameField/UsernameField.types";

type Checked = { username: string; isAvailable: boolean | null };

const PAUSE_MILLISECONDS = 300;

/**
 * A username, checked as it is typed: whether it is one a username may be, and once it is, whether
 * somebody else already holds it. What a username may be is only said once one breaks it. The account's own username is always free to it.
 *
 * @param value - The username typed.
 * @param onValueChange - Told as it changes.
 * @param userId - The account it is for, when there is one already.
 * @param current - The username the account holds now.
 * @param isOptional - Whether it may be left empty.
 * @param checksAvailability - Whether to ask the server if it is free, which nothing can be asked
 *   before there is an administrator to ask as.
 * @param autoComplete - What a browser may fill it with, which is nothing unless the account is the
 *   browser's own.
 * @param problem - What is wrong that only the form can know, such as it being left empty.
 * @param isLabelHidden - Whether its label is for screen readers only, where a row already names it.
 * @param onBlur - Told when it is left.
 * @param onKeyDown - Told of each key pressed in it.
 * @param className - Where it sits.
 */
const UsernameField = ({
  value,
  onValueChange,
  userId,
  current = null,
  isOptional = false,
  checksAvailability = true,
  autoComplete = "off",
  problem,
  isLabelHidden = false,
  onBlur,
  onKeyDown,
  className,
}: UsernameFieldProps) => {
  const [checked, setChecked] = useState<Checked | null>(null);
  const wanted = value.trim();
  const isUnchanged = current !== null && wanted.toLowerCase() === current.toLowerCase();
  const isWellFormed = UsernameSchema.safeParse(wanted).success;

  useEffect(() => {
    if (!checksAvailability || wanted === "" || isUnchanged || !isWellFormed) {
      return;
    }

    let isStale = false;
    const timer = setTimeout(() => {
      void isUsernameAvailable(wanted, userId).then((isAvailable) => {
        if (!isStale) {
          setChecked({ username: wanted, isAvailable });
        }
      });
    }, PAUSE_MILLISECONDS);

    return () => {
      isStale = true;
      clearTimeout(timer);
    };
  }, [checksAvailability, wanted, userId, isUnchanged, isWellFormed]);

  const rule = t("screens.usernameField.lettersDigitsDotsAndUnderscores", {
    least: MINIMUM_USERNAME_LENGTH,
    most: MAXIMUM_USERNAME_LENGTH,
  });
  const answer = checked?.username === wanted ? checked.isAvailable : null;
  const error =
    wanted === "" && problem !== undefined
      ? problem
      : wanted === "" || isUnchanged
        ? undefined
        : !isWellFormed
          ? rule
          : answer === false
            ? t("error.account.thatUsernameIsAlreadyInUse")
            : undefined;
  const description =
    wanted !== "" && !isUnchanged && isWellFormed && answer === true
      ? t("screens.usernameField.thatUsernameIsFree")
      : undefined;

  return (
    <Field
      label={isOptional ? t("screens.usernameField.usernameOptional") : t("common.username")}
      hideLabel={isLabelHidden}
      {...(error !== undefined ? { error } : description === undefined ? {} : { description })}
      {...(className === undefined ? {} : { className })}
    >
      <Input
        value={value}
        onValueChange={onValueChange}
        autoComplete={autoComplete}
        {...(onBlur === undefined ? {} : { onBlur })}
        {...(onKeyDown === undefined ? {} : { onKeyDown })}
      />
    </Field>
  );
};

UsernameField.displayName = "UsernameField";

export { UsernameField };
