import { Check, Copy } from '@keyline-icons/react';
import { useMemo, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { linesOf } from './linesOf';
import { tokensOf } from './tokensOf';
import type { CodeBlockProps } from './CodeBlock.types';
import './code-block.css';

const isMarked = (line: number, marked: CodeBlockProps['marked']) =>
  marked?.some((m) => (typeof m === 'number' ? m === line : line >= m[0] && line <= m[1])) ?? false;

/** A block of code, coloured by what each piece is, with its lines numbered, chosen lines marked with a band, a button to copy it all, and room to fold it down to its first few lines. */
const CodeBlock = ({
  code,
  language = 'tsx',
  label,
  numbers,
  marked,
  copy = true,
  copyLabel = 'Copy code',
  copiedLabel = 'Copied',
  wrap = false,
  foldAt,
  open = false,
  look = 'panel',
  className,
}: CodeBlockProps) => {
  const lines = useMemo(
    () => linesOf(language === 'tsx' ? tokensOf(code) : [{ kind: 'plain', text: code }]),
    [code, language],
  );
  const [copied, setCopied] = useState(false);
  const counted = numbers ?? lines.length > 1;
  const folded = foldAt !== undefined && !open && lines.length > foldAt;
  const take = () => {
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    });
  };
  return (
    <div
      className={['v-code', className].filter(Boolean).join(' ')}
      data-look={look}
      data-wrap={wrap || undefined}
      data-folded={folded || undefined}
      ref={(el) => el?.style.setProperty('--fold', String(foldAt ?? 0))}
    >
      <pre className="v-code-pre" dir="ltr" aria-label={label} tabIndex={wrap ? undefined : 0}>
        <code className="v-code-lines">
          {lines.map((line, at) => (
            <span
              key={at}
              className="v-code-line"
              data-marked={isMarked(at + 1, marked) || undefined}
            >
              {counted ? (
                <span className="v-code-n" aria-hidden="true">
                  {at + 1}
                </span>
              ) : null}
              <span className="v-code-text">
                {line.length === 0
                  ? '\n'
                  : line.map((t, i) =>
                      t.kind === 'plain' ? (
                        t.text
                      ) : (
                        <span key={i} className={`v-code-${t.kind}`}>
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
          className="v-code-copy"
          icon={copied ? Check : Copy}
          label={copied ? copiedLabel : copyLabel}
          onClick={take}
        />
      ) : null}
    </div>
  );
};
CodeBlock.displayName = 'CodeBlock';

export { CodeBlock };
