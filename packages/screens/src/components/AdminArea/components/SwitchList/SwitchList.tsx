import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import type { SwitchListProps } from "@ValenceScreens/components/AdminArea/components/SwitchList/SwitchList.types";

/**
 * A short list of things each switched on or off — libraries, roles, people — every one drawn with
 * its face, its name and a line about it, in a well of its own beneath the setting it belongs to.
 *
 * @param label - What the list is, for anybody who cannot see it.
 * @param items - The things.
 * @param isOn - Whether one is on.
 * @param isLocked - Whether one cannot be switched, where it must stay as it is.
 * @param onToggle - Told which was switched.
 * @param endOf - What stands in place of one's switch, where something does, such as how a task
 *   run on it went.
 */
const SwitchList = ({
  label,
  items,
  isOn,
  isLocked = () => false,
  onToggle,
  endOf = () => null,
}: SwitchListProps) => (
  <ul
    aria-label={label}
    className="valence-well my-3 flex flex-col divide-y divide-line rounded-xl"
  >
    {items.map((item) => (
      <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
        {item.face}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-medium text-text">{item.name}</span>
          {item.detail === undefined ? null : (
            <span className="truncate text-xs text-muted tabular-nums">{item.detail}</span>
          )}
        </span>
        {endOf(item.id) ?? (
          <Switch
            label={item.name}
            hideLabel
            checked={isOn(item.id)}
            disabled={isLocked(item.id)}
            onCheckedChange={() => {
              onToggle(item.id);
            }}
          />
        )}
      </li>
    ))}
  </ul>
);

SwitchList.displayName = "SwitchList";

export { SwitchList };
