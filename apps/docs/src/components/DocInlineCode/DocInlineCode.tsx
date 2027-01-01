import type { HTMLAttributes } from "react";

/**
 * Draws a piece of code inside a sentence as a soft chip, and leaves the code inside a block to the
 * block.
 *
 * @param className - The class the build gave code it highlighted, which marks it as a block's.
 * @param children - The code.
 */
const DocInlineCode = ({ className, children }: HTMLAttributes<HTMLElement>) =>
  className === undefined ? (
    <code className="mx-0.5 rounded-md [box-decoration-break:clone] bg-[var(--surface-hover)] px-1.5 py-0.5 font-mono text-[0.875em] text-text">
      {children}
    </code>
  ) : (
    <code className={className}>{children}</code>
  );

DocInlineCode.displayName = "DocInlineCode";

export { DocInlineCode };
