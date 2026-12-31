import { useEffect, useRef, useState } from "react";
import { Check as CheckIcon, Copy as CopyIcon } from "@keyline-icons/react";
import { Icon } from "@ValenceUI/Icon";
import { Button } from "@ValenceUI/Button";
import type { CopyableCommandsProps } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/CopyableCommands/CopyableCommands.types";

const COPIED_FOR_MILLISECONDS = 1600;

/**
 * A few lines to paste into a terminal, set as a terminal sets them and copied whole in one press.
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
      className="overflow-hidden rounded-xl border border-[color-mix(in_oklab,var(--color-on-scrim)_12%,transparent)] bg-phone-floor [--color-text:var(--color-on-scrim)] [--color-text-muted:color-mix(in_oklab,var(--color-on-scrim)_62%,transparent)] [--surface-hover:color-mix(in_oklab,var(--color-on-scrim)_10%,transparent)] [--surface-active:color-mix(in_oklab,var(--color-on-scrim)_18%,transparent)]"
    >
      <figcaption className="flex items-center justify-between border-b border-[color-mix(in_oklab,var(--color-on-scrim)_12%,transparent)] px-4 py-1.5">
        <span className="font-mono text-xs uppercase tracking-wide text-text-muted">Terminal</span>

        <Button
          variant="ghost"
          size="xs"
          label={isCopied ? "Copied" : "Copy the commands"}
          className="text-text"
          onClick={copy}
        >
          {isCopied ? <Icon of={CheckIcon} size={14} /> : <Icon of={CopyIcon} size={14} />}
          <span>{isCopied ? "Copied" : "Copy"}</span>
        </Button>
      </figcaption>

      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-text sm:text-[0.8rem]">
        {commands.split("\n").map((line) => (
          <span key={line} className="block">
            <span aria-hidden className="select-none text-text-muted/60">
              ${" "}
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
