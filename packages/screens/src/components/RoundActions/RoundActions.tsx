import { MoreHorizontal as MoreHorizontalIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { cn } from "@ValenceLabs/core/functions/cn";
import type {
  RoundAction,
  RoundActionsProps,
} from "@ValenceScreens/components/RoundActions/RoundActions.types";

const MOST_SHOWN = 5;

/**
 * A joined group of glass buttons beside a title's play button, each named by a tooltip, folding whatever
 * does not fit into a last menu in the same order; an action with choices opens them from its own
 * button.
 *
 * @param label - What the menu of the rest is, read out to anybody who cannot see it.
 * @param actions - Everything that can be done, most wanted first.
 * @param className - Extra classes for the caller's own layout.
 */
const RoundActions = ({ label, actions, className }: RoundActionsProps) => {
  const isFolding = actions.length > MOST_SHOWN;
  const shown = isFolding ? actions.slice(0, MOST_SHOWN - 1) : actions;
  const folded = isFolding ? actions.slice(MOST_SHOWN - 1) : [];

  const buttonFor = (action: RoundAction) => (
    <Button
      key={action.id}
      variant="glass"
      size="lg"
      icon={action.icon}
      label={action.label}
      pressed={action.isChosen === true}
      disabled={action.isDisabled === true}
      loading={action.isBusy === true}
      {...(action.choices === undefined ? { onClick: action.onChoose } : {})}
    >
      {action.choices === undefined ? undefined : (
        <ButtonMenu align="center">
          {action.choices.map((choice) => (
            <DropdownItem key={choice.id} onClick={choice.onChoose}>
              {choice.label}
            </DropdownItem>
          ))}
        </ButtonMenu>
      )}
    </Button>
  );

  return (
    <div className={cn("flex items-center", className)}>
      <ButtonGroup label={label} variant="glass">
        {shown.map(buttonFor)}

        {folded.length === 0 ? null : (
          <Button variant="glass" size="lg" icon={MoreHorizontalIcon} label={label}>
            <ButtonMenu align="end">
              {folded.map((action) =>
                action.choices === undefined ? (
                  <DropdownItem
                    key={action.id}
                    icon={action.icon}
                    current={action.isChosen === true}
                    disabled={action.isDisabled === true}
                    onClick={action.onChoose}
                  >
                    {action.label}
                  </DropdownItem>
                ) : (
                  <DropdownGroup key={action.id} label={action.label}>
                    {action.choices.map((choice) => (
                      <DropdownItem key={choice.id} onClick={choice.onChoose}>
                        {choice.label}
                      </DropdownItem>
                    ))}
                  </DropdownGroup>
                ),
              )}
            </ButtonMenu>
          </Button>
        )}
      </ButtonGroup>
    </div>
  );
};

RoundActions.displayName = "RoundActions";

export { RoundActions };
