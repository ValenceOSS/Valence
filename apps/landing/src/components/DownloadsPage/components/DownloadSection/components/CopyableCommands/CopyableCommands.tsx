import { useEffect, useRef, useState } from "react";
import { Check as CheckIcon, Copy as CopyIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { ON_DARK } from "@ValenceLabs/screens/site/ON_DARK";
import type { CopyableCommandsProps } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/CopyableCommands/CopyableCommands.types";

const COPIED_FOR_MILLISECONDS = 1600;

/**
 * A few lines to paste into a terminal, set as a terminal sets them and copied whole in one press.
 * A long line scrolls sideways where there is room for one, and wraps on a phone.
 *
 * @param commands - The lines, one command to each.
 * @param label - What the lines do, said to anybody who cannot see them.
 */
const CopyableCommands = ({ commands, label }: CopyableCommandsProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const resetting = useRef<number | null>(null);

  useEffect(
    () => () => {
      window.clearTimeout(resetting.current ?? undefined);
    },
    [],
  );

  const copy = () => {
    void navigator.clipboard.writeText(commands).then(() => {
      setIsCopied(true);
      window.clearTimeout(resetting.current ?? undefined);
      resetting.current = window.setTimeout(() => {
        setIsCopied(false);
      }, COPIED_FOR_MILLISECONDS);
    });
  };

  return (
    <figure
      aria-label={label}
      className={cn(
        ON_DARK,
        "overflow-hidden rounded-panel border border-[color-mix(in_oklab,var(--color-white)_12%,transparent)] bg-phone-floor [--color-muted:color-mix(in_oklab,var(--color-white)_62%,transparent)]",
      )}
    >
      <figcaption className="flex items-center justify-between border-b border-[color-mix(in_oklab,var(--color-white)_12%,transparent)] px-4 py-1.5">
        <span className="font-mono text-xs uppercase tracking-wide text-muted">Terminal</span>

        <Button
          variant="ghost"
          size="xs"
          icon={isCopied ? CheckIcon : CopyIcon}
          aria-label={isCopied ? "Copied" : "Copy the commands"}
          onClick={copy}
        >
          {isCopied ? "Copied" : "Copy"}
        </Button>
      </figcaption>

      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-text max-sm:whitespace-pre-wrap max-sm:wrap-anywhere sm:text-[0.8rem]">
        {commands.split("\n").map((line) => (
          <span key={line} className="block max-sm:ps-[2ch] max-sm:-indent-[2ch]">
            <span aria-hidden className="select-none text-muted/60">
              $&nbsp;
            </span>
            {line}
          </span>
        ))}
      </pre>
    </figure>
  );
};

CopyableCommands.displayName = "CopyableCommands";

export { CopyableCommands };
