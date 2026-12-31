import { useState } from "react";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { CustomWait } from "@ValenceScreens/components/AdminArea/components/WaitChoice/components/CustomWait/CustomWait";
import type { WaitChoiceProps } from "@ValenceScreens/components/AdminArea/components/WaitChoice/WaitChoice.types";
import { t } from "@ValenceI18n/t";

const CUSTOM = "custom";

const NEVER = "never";

/**
 * How long Valence waits on one kind of trouble before giving up on a download: one of the waits on
 * offer, never, or Custom, which turns the control into a field for a wait of somebody's own,
 * starting from the wait in force, with the menu still beside it to go back to one of the others.
 * It stays a field until another choice is made from that menu, however the wait typed compares
 * with those on offer. A wait none of the choices names shows in that field, which follows the wait
 * in force whenever it changes, as when a save is refused and the rules are read again. Where
 * there is a lead choice, such as following the defaults, it comes first and stands for no wait of
 * this one's own, and Custom chosen while it stands starts from the wait it stands for.
 *
 * @param label - The rule, read out.
 * @param choices - The waits on offer, each by its minutes, without never.
 * @param value - The wait now, in minutes, null for never, or nothing where the lead choice stands.
 * @param most - The longest wait the rule allows, in minutes.
 * @param lead - A choice to put first, which stands for no wait of this one's own.
 * @param leadWait - The wait the lead choice stands for, in minutes, or null for never.
 * @param onChange - Told the wait chosen, null for never, or nothing for the lead choice.
 */
const WaitChoice = ({
  label,
  choices,
  value,
  most,
  lead,
  leadWait = null,
  onChange,
}: WaitChoiceProps) => {
  const isOwn = typeof value === "number" && !choices.some((choice) => choice.id === String(value));
  const [isTyping, setIsTyping] = useState(false);
  const [staysCustom, setStaysCustom] = useState(isOwn);
  const isCustom = isTyping || staysCustom || isOwn;
  const inForce = value === undefined ? leadWait : value;
  const options = [
    ...(lead === undefined ? [] : [lead]),
    ...choices,
    { id: CUSTOM, label: t("screens.adminArea.addLibraryDialog.custom") },
    { id: NEVER, label: t("common.never") },
  ];
  const selectedId = isCustom
    ? CUSTOM
    : value === undefined
      ? (lead?.id ?? NEVER)
      : value === null
        ? NEVER
        : String(value);
  const choose = (id: string | null) => {
    if (id === null) {
      return;
    }

    setIsTyping(id === CUSTOM);
    setStaysCustom(id === CUSTOM);

    if (id !== CUSTOM) {
      onChange(id === NEVER ? null : id === lead?.id ? undefined : Number(id));
    }
  };
  const menu = (
    <Select
      aria-label={label}
      value={selectedId}
      onValueChange={choose}
      className={isCustom ? "shrink-0" : "w-full"}
    >
      {options.map((option) => (
        <SelectItem key={option.id} value={option.id}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  );

  if (isCustom) {
    return (
      <div className="flex w-72 max-w-full items-start">
        <CustomWait
          label={label}
          value={typeof inForce === "number" ? inForce : null}
          most={most}
          hasFocusOnMount={isTyping}
          onCommit={onChange}
          menu={menu}
        />
      </div>
    );
  }

  return <div className="w-56 max-w-full">{menu}</div>;
};

WaitChoice.displayName = "WaitChoice";

export { WaitChoice };
