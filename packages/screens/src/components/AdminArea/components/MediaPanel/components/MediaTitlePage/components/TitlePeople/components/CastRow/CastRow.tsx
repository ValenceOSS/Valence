import { useState } from "react";
import { User as UserIcon } from "@keyline-icons/react";
import {
  ChevronDown as ChevronDownIcon,
  ChevronUp as ChevronUpIcon,
  ChevronsUp as ChevronsUpIcon,
  X as XIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { CastRowProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitlePeople/components/CastRow/CastRow.types";
import { t } from "@ValenceI18n/t";

/**
 * One person in a title's cast on its People tab: their picture and name, the part they play,
 * saved once typing stops, and ways to move them up or down the billing or take them off.
 *
 * @param member - The person and their part.
 * @param onRole - Told the part changed.
 * @param onMoveToTop - Moves them to the top of the billing, where they are not there already.
 * @param onMoveUp - Moves them one place earlier, where there is a place.
 * @param onMoveDown - Moves them one place later, where there is a place.
 * @param onRemove - Takes them off the cast.
 */
const CastRow = ({ member, onRole, onMoveToTop, onMoveUp, onMoveDown, onRemove }: CastRowProps) => {
  const [role, setRole] = useState(member.role);
  const settle = () => {
    if (role.trim() !== member.role) {
      onRole(role.trim());
    }
  };

  return (
    <li className="flex flex-wrap items-center gap-3 py-2 @xl:flex-nowrap">
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-raised text-muted">
        {member.imageUrl === null ? (
          <Icon of={UserIcon} size={18} />
        ) : (
          <img src={member.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
        )}
      </span>
      <span className="min-w-0 flex-1 truncate font-body text-sm font-medium text-text @xl:max-w-64">
        {member.name}
      </span>
      <Field
        label={t("screens.adminArea.titlePeople.roleOfName", { name: member.name })}
        hideLabel
        className="min-w-40 flex-1"
      >
        <Input
          size="sm"
          placeholder={t("common.role")}
          value={role}
          onValueChange={setRole}
          onBlur={settle}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              settle();
            }
          }}
        />
      </Field>
      <span className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          label={t("screens.adminArea.titlePeople.moveNameToTheTop", { name: member.name })}
          disabled={onMoveToTop === undefined}
          {...(onMoveToTop === undefined ? {} : { onClick: onMoveToTop })}
          icon={ChevronsUpIcon}
        ></Button>
        <Button
          variant="ghost"
          size="sm"
          label={t("screens.adminArea.titlePeople.moveNameUp", { name: member.name })}
          disabled={onMoveUp === undefined}
          {...(onMoveUp === undefined ? {} : { onClick: onMoveUp })}
          icon={ChevronUpIcon}
        ></Button>
        <Button
          variant="ghost"
          size="sm"
          label={t("screens.adminArea.titlePeople.moveNameDown", { name: member.name })}
          disabled={onMoveDown === undefined}
          {...(onMoveDown === undefined ? {} : { onClick: onMoveDown })}
          icon={ChevronDownIcon}
        ></Button>
        <Button
          variant="ghost"
          size="sm"
          label={t("screens.adminArea.titlePeople.takeNameOff", { name: member.name })}
          onClick={onRemove}
          icon={XIcon}
        ></Button>
      </span>
    </li>
  );
};

CastRow.displayName = "CastRow";

export { CastRow };
