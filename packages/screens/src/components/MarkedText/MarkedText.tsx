import { cn } from "@ValenceLabs/core/functions/cn";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { readMessageLines } from "@ValenceCore/functions/readMessageLines";
import type { ReactNode } from "react";
import type { Mark } from "@ValenceCore/functions/readMarks.types";
import type { MarkedTextProps } from "@ValenceScreens/components/MarkedText/MarkedText.types";
import { t } from "@ValenceI18n/t";

const CHIP = "rounded-sm px-1 py-px box-decoration-clone";

/**
 * Draws runs of formatted text as the formatting asks.
 *
 * @param marks - The runs.
 * @returns What to draw.
 */
const drawMarks = (marks: readonly Mark[]): ReactNode[] =>
  marks.map((mark, at) => {
    const key = at.toString();

    switch (mark.kind) {
      case "text":
        return mark.text;
      case "code":
        return (
          <span key={key} className={cn(CHIP, "bg-wash")}>
            <code className="font-mono text-[0.85em]">{mark.text}</code>
          </span>
        );
      case "bold":
        return (
          <strong key={key} className="font-bold">
            {drawMarks(mark.marks)}
          </strong>
        );
      case "italic":
        return <em key={key}>{drawMarks(mark.marks)}</em>;
      case "underline":
        return <u key={key}>{drawMarks(mark.marks)}</u>;
      case "strike":
        return (
          <s key={key} className="decoration-2">
            {drawMarks(mark.marks)}
          </s>
        );
      case "spoiler":
        return (
          <span
            key={key}
            tabIndex={0}
            className={cn(
              CHIP,
              "bg-[var(--color-track)] text-transparent outline-none transition-colors duration-150 hover:bg-transparent hover:text-[inherit] focus-visible:bg-transparent focus-visible:text-[inherit] focus-visible:focus-ring motion-reduce:transition-none",
            )}
          >
            {drawMarks(mark.marks)}
          </span>
        );
      case "link":
        return mark.marks.length === 1 &&
          mark.marks[0]?.kind === "text" &&
          mark.marks[0].text === mark.href ? (
          <Link key={key} href={mark.href} newTabText={t("common.opensInANewTab")}>
            {mark.href}
          </Link>
        ) : (
          <Tooltip key={key} label={mark.href}>
            <span>
              <Link href={mark.href} newTabText={t("common.opensInANewTab")}>
                {drawMarks(mark.marks)}
              </Link>
            </span>
          </Tooltip>
        );
    }
  });

/**
 * A short message drawn with the light formatting a chat app such as Discord allows — bold,
 * italic, underlined, struck through, hidden until pointed at, code, links, quoted lines and lists —
 * read from what was typed rather than written as markup, so nothing typed can become anything but
 * text and web links. Nothing is ever drawn as markup: every run is set as text. A link whose words
 * differ from where it goes says where it goes when pointed at, so words cannot disguise an address.
 *
 * @param text - What was written.
 */
const MarkedText = ({ text }: MarkedTextProps) => (
  <span className="flex flex-col">
    {readMessageLines(text).map((line, at) => (
      <span
        key={at.toString()}
        className={
          line.kind === "quote"
            ? "border-s-2 border-[var(--surface-line)] ps-3.5"
            : line.kind === "item"
              ? 'relative ps-4 before:absolute before:start-1 before:content-["•"]'
              : ""
        }
      >
        {line.marks.length === 0 ? " " : drawMarks(line.marks)}
      </span>
    ))}
  </span>
);

MarkedText.displayName = "MarkedText";

export { MarkedText };
