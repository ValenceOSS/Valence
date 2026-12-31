import type { ChosenChoiceProps } from "@ValenceScreens/components/ChosenChoice/ChosenChoice.types";

/**
 * What was chosen on a dialog's first step, held at the top of the next one as its tile, its name
 * and what it is for, so the step says what it is filling in.
 *
 * @param label - Its name.
 * @param about - What it is for.
 * @param lead - Its tile.
 */
const ChosenChoice = ({ label, about, lead }: ChosenChoiceProps) => (
  <div className="flex items-center gap-3 rounded-xl bg-[var(--surface-hover)] px-3 py-2.5">
    {lead}
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-sm font-medium text-text">{label}</span>
      <span className="text-xs text-text-muted">{about}</span>
    </span>
  </div>
);

ChosenChoice.displayName = "ChosenChoice";

export { ChosenChoice };
