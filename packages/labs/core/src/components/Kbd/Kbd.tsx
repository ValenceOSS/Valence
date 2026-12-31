import { useMemo } from "react";
import type { KbdProps } from "@ValenceLabs/core/components/Kbd/Kbd.types";
import { isApple } from "@ValenceLabs/core/components/Kbd/isApple";
import { keysOf } from "@ValenceLabs/core/components/Kbd/keysOf";
import { cn } from "@ValenceLabs/core/functions/cn";
import { kbdKeyStyles } from "@ValenceLabs/core/components/Kbd/kbdKeyStyles";

const NAMES: Readonly<Record<string, string>> = {
  "⌘": "Command",
  "⌃": "Control",
  "⌥": "Option",
  "⇧": "Shift",
  "↵": "Enter",
  "⏎": "Enter",
  "⌫": "Backspace",
  "⌦": "Delete",
  "⎋": "Escape",
  "⇥": "Tab",
  "↑": "Up arrow",
  "↓": "Down arrow",
  "←": "Left arrow",
  "→": "Right arrow",
  Ctrl: "Control",
  Esc: "Escape",
};

/** A keyboard shortcut drawn as keys, read aloud by name, with mod showing ⌘ on Apple devices and Ctrl elsewhere. */
const Kbd = ({
  keys,
  look = "cap",
  variant = "secondary",
  tone = "page",
  size = "md",
  names = NAMES,
  className,
}: KbdProps) => {
  const apple = useMemo(() => isApple(), []);
  const shown = keysOf(keys).map((k) => (k === "mod" ? (apple ? "⌘" : "Ctrl") : k));
  return (
    <kbd
      className={cn("v-kbd inline-flex shrink-0 align-baseline [font:inherit]", className)}
      data-look={look}
      data-variant={variant}
      data-tone={tone}
      data-size={size}
    >
      <span
        className={cn(
          "inline-flex items-center gap-[3px]",
          size === "sm" && "gap-[2px]",
          look === "plain" && "gap-[0.12em]",
        )}
        aria-hidden="true"
      >
        {shown.map((k, i) => (
          <kbd
            key={`${k}-${i}`}
            className={cn(
              kbdKeyStyles({
                size,
                variant,
                tone,
                look,
                wide: [...k].length > 1,
                symbol: /^[^\p{L}\p{N}]$/u.test(k),
              }),
            )}
            data-wide={[...k].length > 1 || undefined}
            data-symbol={/^[^\p{L}\p{N}]$/u.test(k) || undefined}
          >
            {k}
          </kbd>
        ))}
      </span>
      <span className="sr-only">{shown.map((k) => names[k] ?? k).join(" ")}</span>
    </kbd>
  );
};
Kbd.displayName = "Kbd";

export { Kbd };
