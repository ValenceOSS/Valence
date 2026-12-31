import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { WaitChoice } from "@ValenceScreens/components/AdminArea/components/WaitChoice/WaitChoice";
import type { WaitRowProps } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/components/WaitRow/WaitRow.types";

/**
 * One kind of trouble a download can get into, and how long Valence waits before giving up on it:
 * one of the waits on offer, one of somebody's own, or never, which leaves the download alone
 * however long it takes.
 *
 * @param title - What the trouble is.
 * @param description - What it looks like.
 * @param choices - The waits on offer, without never.
 * @param value - The wait now, in minutes, or null for never.
 * @param most - The longest wait the rule allows, in minutes.
 * @param onChange - Told the wait chosen, or null for never.
 */
const WaitRow = ({ title, description, choices, value, most, onChange }: WaitRowProps) => (
  <ListRow title={title} description={description}>
    <WaitChoice
      label={title}
      choices={choices}
      value={value}
      most={most}
      onChange={(next) => {
        if (next !== undefined) {
          onChange(next);
        }
      }}
    />
  </ListRow>
);

WaitRow.displayName = "WaitRow";

export { WaitRow };
