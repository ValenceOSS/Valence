import { codeTokenStyles } from "@ValenceLabs/core/components/CodeBlock/codeTokenStyles";
import { useCopied } from "@ValenceLabs/core/functions/useCopied";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Check, Copy } from "@keyline-icons/react";
import { useMemo } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { linesOf } from "@ValenceLabs/core/components/CodeBlock/linesOf";
import { tokensOf } from "@ValenceLabs/core/components/CodeBlock/tokensOf";
import type { CodeBlockProps } from "@ValenceLabs/core/components/CodeBlock/CodeBlock.types";

const isMarked = (line: number, marked: CodeBlockProps["marked"]) =>
  marked?.some((m) => (typeof m === "number" ? m === line : line >= m[0] && line <= m[1])) ?? false;

/** A block of code, coloured by what each piece is, with its lines numbered, chosen lines marked with a band, a button to copy it all, and room to fold it down to its first few lines. */
const CodeBlock = ({
  code,
  language = "tsx",
  label,
  numbers,
  marked,
  copy = true,
  copyLabel = "Copy code",
  copiedLabel = "Copied",
  wrap = false,
  foldAt,
  open = false,
  look = "panel",
  className,
}: CodeBlockProps) => {
  const lines = useMemo(
    () => linesOf(language === "tsx" ? tokensOf(code) : [{ kind: "plain", text: code }]),
    [code, language],
  );
  const { copied, markCopied } = useCopied();
  const counted = numbers ?? lines.length > 1;
  const folded = foldAt !== undefined && !open && lines.length > foldAt;
  const take = () => {
    void navigator.clipboard.writeText(code).then(markCopied);
  };
  return (
    <div
      className={cn(
        "v-code [--code-bg:light-dark(var(--color-mist),var(--color-void))] [--code-line:1.7em] relative min-w-0 bg-(--code-bg) text-text [font:13px/1.7_var(--mono,ui-monospace,monospace)] [text-align:left] [tab-size:2] data-[look=panel]:overflow-hidden data-[look=panel]:[border:1px_solid_var(--color-border)] data-[look=panel]:rounded-[calc(40px*var(--round))] data-[look=flush]:[border-block-start:1px_solid_var(--color-border)]",
        className,
      )}
      data-look={look}
      data-wrap={wrap || undefined}
      data-folded={folded || undefined}
      ref={(el) => el?.style.setProperty("--fold", String(foldAt ?? 0))}
    >
      <pre
        className="m-0 overflow-x-auto [padding:16px_0_18px] [outline:0] [scrollbar-width:thin] focus-visible:[box-shadow:inset_0_0_0_2px_var(--color-ring)] [.v-code[data-folded]_&]:max-h-[calc(var(--fold)*var(--code-line)+34px)] [.v-code[data-folded]_&]:overflow-y-hidden [.v-code[data-folded]_&]:[mask-image:linear-gradient(var(--color-black)_65%,transparent)]"
        dir="ltr"
        aria-label={label}
        tabIndex={wrap ? undefined : 0}
      >
        <code className="grid min-w-max rounded-none p-0 [font:inherit] [background:none] [.v-code[data-wrap]_&]:min-w-0">
          {lines.map((line, at) => (
            <span
              key={at}
              className="flex ps-5 pe-11 data-marked:bg-[color-mix(in_oklab,var(--color-text)_7%,transparent)] data-marked:[box-shadow:inset_2px_0_var(--color-text)]"
              data-marked={isMarked(at + 1, marked) || undefined}
            >
              {counted ? (
                <span
                  className="me-5 min-w-[2ch] flex-none text-end text-[color-mix(in_oklab,var(--color-muted)_70%,transparent)] tabular-nums select-none"
                  aria-hidden="true"
                >
                  {at + 1}
                </span>
              ) : null}
              <span className="flex-1 whitespace-pre [.v-code[data-wrap]_&]:wrap-anywhere [.v-code[data-wrap]_&]:whitespace-pre-wrap">
                {line.length === 0
                  ? "\n"
                  : line.map((t, i) =>
                      t.kind === "plain" ? (
                        t.text
                      ) : (
                        <span key={i} className={codeTokenStyles({ kind: t.kind })}>
                          {t.text}
                        </span>
                      ),
                    )}
              </span>
            </span>
          ))}
        </code>
      </pre>
      {copy ? (
        <Button
          variant="ghost"
          size="sm"
          className="[&&.v-btn]:absolute [&&.v-btn]:top-2 [&&.v-btn]:end-2 [&&.v-btn]:opacity-0 [&&.v-btn]:[transition:opacity_0.15s_ease,background-color_0.15s_ease] [.v-code:hover_&&.v-btn]:opacity-100 [&&.v-btn:focus-visible]:opacity-100 [&&.v-btn[data-popup-open]]:opacity-100 [@media(hover:none)]:[&&.v-btn]:opacity-100"
          icon={copied ? Check : Copy}
          label={copied ? copiedLabel : copyLabel}
          onClick={take}
        />
      ) : null}
    </div>
  );
};
CodeBlock.displayName = "CodeBlock";

export { CodeBlock };
