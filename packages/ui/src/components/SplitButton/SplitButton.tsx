import { ChevronDown as ChevronDownIcon } from "@keyline-icons/react";
import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import { OptionMenu } from "@ValenceUI/OptionMenu";
import { cn } from "@ValenceUI/cn";
import { JOINED_LOOKS } from "@ValenceUI/tokens/joinedLooks";
import { PLAY_FACE } from "@ValenceUI/tokens/PLAY_FACE";
import { PRESS_MOTION } from "@ValenceUI/animations/motion";
import type { SplitButtonProps } from "@ValenceUI/SplitButton.types";

const JOINED_SHAPES = {
  confirm: "confirmJoined",
  secondary: "secondaryJoined",
  raised: "raisedJoined",
} as const;

const JOINED_ACTIONS = {
  confirm: JOINED_LOOKS.confirm,
  secondary: JOINED_LOOKS.secondary,
  raised: JOINED_LOOKS.raised,
} as const;

const PARTED_ACTIONS = {
  confirm: JOINED_LOOKS.confirmParted,
  secondary: JOINED_LOOKS.secondaryParted,
  raised: JOINED_LOOKS.raisedParted,
} as const;

const PARTED_SHAPES = {
  confirm: "confirmParted",
  secondary: "secondaryParted",
  raised: "raisedParted",
} as const;

const PLAY_ARROW = "size-[3.25rem] coarse:size-[3.25rem] rounded-e-[0.875rem] shadow-none";

const PLAY_JOINED = "rounded-[0.875rem] shadow-[var(--shadow-lifted)]";

const PARTED_FACE =
  "h-11 gap-2 rounded-[0.75rem] rounded-e-[4px] px-4 text-[0.9375rem] font-semibold shadow-[var(--shadow-lifted)]";

/**
 * One large action with a second at its end: Play, with which edition of a film it plays chosen
 * from an arrow, or Play with Shuffle beside it. The two read as one control split by a hairline,
 * so the common case stays a single press and the other stays out of the way until wanted.
 *
 * @param children - What the main part says.
 * @param onClick - Called when the main part is pressed.
 * @param then - A second action at the end instead of a choice: what it is called, its icon, and
 *   what pressing it does.
 * @param choiceLabel - What the arrow chooses, read out to anybody who cannot see it.
 * @param choiceName - The heading over the choices.
 * @param options - What can be chosen.
 * @param selectedId - What is chosen now.
 * @param onSelect - Called with what was chosen.
 * @param tone - How loudly it stands.
 * @param endTone - How loudly its end stands, where that is quieter than the action, such as a grey
 *   Shuffle beside a white Play; the two then meet without a hairline, their colours parting them.
 * @param size - How large it stands: as large as a title's Play button, matching the play face and
 *   anything joined beside it; large for the answer of a page; medium to stand level with the
 *   fields and joined choices of a row; small for a card's heading.
 * @param shape - Whether the end runs on from the action behind a hairline, or sits a sliver apart
 *   as its own square, the way Play and Start again stand on a title.
 * @param isDisabled - Whether neither part can be pressed.
 * @param footer - Something to say beneath the choices, such as what changing them does.
 * @param className - Extra classes for the caller's own layout.
 */
const SplitButton = (props: SplitButtonProps) => {
  const {
    children,
    onClick,
    tone = "confirm",
    endTone = tone,
    size = "lg",
    shape = "joined",
    isDisabled = false,
    className,
  } = props;
  const endLook = endTone === tone ? "" : "before:hidden";
  const endSize =
    size === "sm"
      ? "size-7 before:inset-y-1.5"
      : size === "md"
        ? "size-8 before:inset-y-2"
        : size === "play" && shape === "joined"
          ? cn(PLAY_ARROW, "before:inset-y-3.5")
          : "";

  return (
    <div
      className={cn(
        "inline-flex min-w-0",
        shape === "parted" ? "gap-[3px]" : size === "play" ? PLAY_JOINED : "",
        className,
      )}
    >
      <Button
        variant={tone}
        size={shape === "parted" || size === "play" ? "none" : size}
        {...(shape === "parted" ? {} : { joins: "next" as const })}
        disabled={isDisabled}
        className={cn(
          "min-w-0 flex-1",
          shape === "parted"
            ? PARTED_FACE
            : cn(
                size === "play" ? cn(PLAY_FACE, "rounded-e-none shadow-none") : "",
                tone === "confirm" ? "" : "border-e-0",
                tone === "raised" ? "shadow-none" : "",
              ),
        )}
        onClick={onClick}
      >
        {children}
      </Button>

      {props.then === undefined ? (
        <OptionMenu
          label={props.choiceLabel}
          trigger={
            <Icon of={ChevronDownIcon} size={size === "sm" ? 14 : size === "play" ? 18 : 16} />
          }
          triggerShape={shape === "parted" ? PARTED_SHAPES[endTone] : JOINED_SHAPES[endTone]}
          align="end"
          isDisabled={isDisabled}
          groups={[
            {
              name: props.choiceName,
              options: props.options,
              selectedId: props.selectedId,
              onSelect: props.onSelect,
            },
          ]}
          {...(endSize === "" && endLook === "" ? {} : { className: cn(endSize, endLook) })}
          {...(props.footer === undefined ? {} : { footer: props.footer })}
        />
      ) : (
        <Button
          variant="bare"
          size="none"
          isIconOnly
          label={props.then.label}
          disabled={isDisabled}
          className={cn(
            "shrink-0 items-center",
            PRESS_MOTION,
            "disabled:cursor-not-allowed disabled:opacity-50",
            shape === "parted" ? PARTED_ACTIONS[endTone] : JOINED_ACTIONS[endTone],
            endSize,
            endLook,
          )}
          onClick={props.then.onClick}
        >
          {props.then.icon}
        </Button>
      )}
    </div>
  );
};

SplitButton.displayName = "SplitButton";

export { SplitButton };
