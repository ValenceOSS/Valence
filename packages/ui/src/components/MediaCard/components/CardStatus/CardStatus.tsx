import { useState } from "react";
import { Badge } from "@ValenceUI/Badge";
import { ToneMark } from "@ValenceUI/ToneMark";
import { Tooltip } from "@ValenceUI/Tooltip";
import type { CardStatusProps } from "@ValenceUI/CardStatus.types";

/**
 * A status laid over a card's artwork, in the tone it is drawn in everywhere else: on a dark,
 * blurred backing and tinted more strongly than inline, so it reads over a bright picture. Where it
 * is only an icon, it is a round mark in its colour, or a count and the mark where there is a count
 * worth seeing, its words shown while the pointer is on it or its card has keyboard focus, and read
 * out in its place, so it fits the smallest card.
 *
 * @param status - What the status says, its tone, any mark of its own, whether it is only that
 *   mark, and any count to show beside it.
 * @param isOpen - Whether its words are shown with no pointer on it, as they are while the card it
 *   is on has keyboard focus, where only its mark is drawn.
 */
const CardStatus = ({ status, isOpen = false }: CardStatusProps) => {
  const [isHovered, setIsHovered] = useState(false);

  return status.isIconOnly === true ? (
    <Tooltip label={status.label} isOpen={isOpen || isHovered}>
      <span
        onPointerEnter={() => {
          setIsHovered(true);
        }}
        onPointerLeave={() => {
          setIsHovered(false);
        }}
        className="inline-flex rounded-full bg-overlay backdrop-blur-md"
      >
        {status.count === undefined ? (
          <ToneMark
            size="md"
            tone={status.tone}
            icon={status.icon}
            label={status.label}
            className="bg-current/30"
          />
        ) : (
          <span role="img" aria-label={status.label} className="inline-flex">
            <Badge
              size="sm"
              tone={status.tone}
              {...(status.icon === undefined ? {} : { icon: status.icon })}
              className="h-5 gap-1 rounded-full bg-current/30 ps-2 pe-[0.1875rem] font-semibold tabular-nums"
            >
              {status.count}
            </Badge>
          </span>
        )}
      </span>
    </Tooltip>
  ) : (
    <span className="inline-flex overflow-hidden rounded-md bg-overlay backdrop-blur-md">
      <Badge
        size="md"
        tone={status.tone}
        {...(status.icon === undefined ? {} : { icon: status.icon })}
        className="bg-current/30 font-semibold"
      >
        {status.label}
      </Badge>
    </span>
  );
};

CardStatus.displayName = "CardStatus";

export { CardStatus };
