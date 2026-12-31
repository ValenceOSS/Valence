import { Bin as RemoveIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { choiceTileStyles } from "@ValenceLabs/core/components/ChoiceTile/choiceTileStyles";
import { tileBadgeStyles } from "@ValenceLabs/core/components/ChoiceTile/tileBadgeStyles";
import type { ChoiceTileProps } from "@ValenceLabs/core/components/ChoiceTile/ChoiceTile.types";

/**
 * A large tile that opens a choice, such as a picture, a border or a theme, showing what is chosen
 * now or a picture behind its name, with a way to take the choice away in its corner that shows on
 * hover or focus.
 *
 * @param label - What choosing it does, read out and shown when showsLabel is set.
 * @param onClick - Told it was pressed.
 * @param icon - A glyph above the name.
 * @param showsLabel - Whether the name is shown on the tile rather than only read out.
 * @param backdrop - A picture filling the tile behind its name, dimmed so the name reads.
 * @param children - What is chosen now, drawn in the middle.
 * @param shape - Square, or wide for a short row.
 * @param onRemove - Takes the choice away, offered in the corner when given.
 * @param removeLabel - What taking it away is called.
 * @param disabled - Whether it can be pressed.
 * @param className - Classes for the tile.
 */
const ChoiceTile = ({
  label,
  onClick,
  icon,
  showsLabel = false,
  backdrop,
  children,
  shape = "square",
  onRemove,
  removeLabel = "Remove",
  disabled = false,
  className,
}: ChoiceTileProps) => (
  <div className="group/tile relative min-w-0">
    <Button
      variant="plain"
      morph={false}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(choiceTileStyles({ shape }), className)}
    >
      {backdrop === undefined ? null : (
        <span
          aria-hidden
          className="absolute inset-0 -z-10 grid overflow-hidden *:size-full *:object-cover after:absolute after:inset-0 after:bg-void/45"
        >
          {backdrop}
        </span>
      )}

      {children === undefined ? null : (
        <span className="grid size-full place-items-center">{children}</span>
      )}

      {icon === undefined && !showsLabel ? null : (
        <span
          aria-hidden
          className={cn(
            "flex flex-col items-center gap-2.5 text-center text-sm font-semibold",
            backdrop === undefined ? "text-text" : "text-mist",
          )}
        >
          {icon === undefined ? null : (
            <span className={tileBadgeStyles()}>
              <Icon of={icon} size={22} />
            </span>
          )}
          {showsLabel ? label : null}
        </span>
      )}
    </Button>

    {onRemove === undefined ? null : (
      <Button
        variant="glass"
        size="xs"
        shape="pill"
        icon={RemoveIcon}
        label={removeLabel}
        onClick={onRemove}
        className="absolute end-2 top-2 opacity-0 transition-opacity group-focus-within/tile:opacity-100 pointer-fine:group-hover/tile:opacity-100 pointer-coarse:opacity-100"
      />
    )}
  </div>
);

ChoiceTile.displayName = "ChoiceTile";

export { ChoiceTile };
