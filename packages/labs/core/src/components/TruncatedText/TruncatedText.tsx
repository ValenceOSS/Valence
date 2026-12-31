import { useLayoutEffect, useRef, useState } from "react";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { TruncatedTextProps } from "@ValenceLabs/core/components/TruncatedText/TruncatedText.types";

/**
 * A line of text that ends in an ellipsis where it runs out of room, and then, and only then, says
 * the whole of itself in a tooltip — so nothing cut short is out of reach, and nothing that fits
 * gains a tooltip repeating what is already there. It measures itself again as its room changes.
 *
 * @param text - The words.
 * @param side - Which side of the text the tooltip opens on.
 * @param keepEnd - How many of its last characters always show, the ellipsis falling before them instead of at the end.
 * @param className - Classes for the text's look and layout.
 */
const TruncatedText = ({ text, side = "top", keepEnd = 0, className }: TruncatedTextProps) => {
  const line = useRef<HTMLSpanElement>(null);
  const [isCut, setIsCut] = useState(false);

  useLayoutEffect(() => {
    const element = line.current;

    if (element === null) {
      return undefined;
    }

    const measure = () => {
      setIsCut(element.scrollWidth > element.clientWidth);
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const watching = new ResizeObserver(measure);

    watching.observe(element);

    return () => {
      watching.disconnect();
    };
  }, [text, isCut]);

  const split = keepEnd > 0 && text.length > keepEnd * 2 ? text.length - keepEnd : text.length;

  return (
    <Tooltip label={text} side={side} disabled={!isCut}>
      {split === text.length ? (
        <span ref={line} className={cn("block min-w-0 truncate", className)}>
          {text}
        </span>
      ) : (
        <span aria-label={text} className={cn("flex min-w-0 whitespace-pre", className)}>
          <span ref={line} aria-hidden="true" className="min-w-0 truncate">
            {text.slice(0, split)}
          </span>
          <span aria-hidden="true" className="shrink-0">
            {text.slice(split)}
          </span>
        </span>
      )}
    </Tooltip>
  );
};

TruncatedText.displayName = "TruncatedText";

export { TruncatedText };
