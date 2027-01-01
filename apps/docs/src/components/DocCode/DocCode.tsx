import { isValidElement, useRef } from "react";
import { Check as CheckIcon, Copy as CopyIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { useCopied } from "@ValenceLabs/core/functions/useCopied";
import type { HTMLAttributes } from "react";

/**
 * Draws a block of code: highlighted, labelled with its language, and copyable in one press.
 *
 * @param children - The `code` element the build produced, carrying its language as a class.
 */
const DocCode = ({ children }: HTMLAttributes<HTMLPreElement>) => {
  const block = useRef<HTMLPreElement>(null);
  const { copied, markCopied } = useCopied();
  const language = isValidElement<{ className?: string }>(children)
    ? /language-(?<name>[\w-]+)/u.exec(children.props.className ?? "")?.groups?.name
    : undefined;

  const copy = () => {
    void navigator.clipboard.writeText(block.current?.textContent ?? "").then(markCopied);
  };

  return (
    <div className="my-6 overflow-hidden rounded-xl bg-[var(--home-card)]">
      <div className="flex items-center justify-between bg-[var(--surface-hover)] px-4 py-1.5">
        <span className="font-mono text-xs text-text-muted">{language ?? "text"}</span>

        <Button
          variant="ghost"
          size="xs"
          icon={copied ? CheckIcon : CopyIcon}
          aria-label={copied ? "Copied" : "Copy code"}
          onClick={copy}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <pre ref={block} className="overflow-x-auto p-4 font-mono text-sm leading-relaxed">
        {children}
      </pre>
    </div>
  );
};

DocCode.displayName = "DocCode";

export { DocCode };
