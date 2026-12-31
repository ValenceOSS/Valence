import { useCallback, useEffect, useRef, useState } from "react";
import { ListOrdered as ListOrderedIcon } from "@keyline-icons/react";
import { ListOrdered as ListOrderedFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { ReaderContentsProps } from "@ValenceScreens/components/ReaderContents/ReaderContents.types";
import { t } from "@ValenceI18n/t";

const INDENT_REM = 0.875;

/**
 * A book's contents, or a series' volumes, as a list dropped from the reader's top bar the way the
 * player lists its chapters: the place open now held still and lit, the rest dimmed until pointed
 * at, and the list opening already scrolled to where somebody is.
 *
 * @param label - What the list is, such as contents or volumes.
 * @param entries - The places to go, each indented as deep as it sits in the book.
 * @param currentId - The place open now, where it is known.
 * @param onSelect - Told a place was chosen.
 * @param onOpenChange - Told when it opens or closes, so the reader can keep its bars up meanwhile.
 */
const ReaderContents = ({
  label,
  entries,
  currentId,
  onSelect,
  onOpenChange,
}: ReaderContentsProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentRef = useRef<HTMLLIElement | null>(null);

  const holdCurrent = useCallback((element: HTMLLIElement | null) => {
    if (element !== null && element !== currentRef.current) {
      element.scrollIntoView({ block: "center" });
    }

    currentRef.current = element;
  }, []);

  useEffect(() => {
    if (isOpen) {
      currentRef.current?.scrollIntoView({ block: "center" });
    }
  }, [isOpen]);

  const show = (next: boolean) => {
    setIsOpen(next);
    onOpenChange?.(next);
  };

  if (entries.length === 0) {
    return null;
  }

  return (
    <Popover
      align="end"
      label={label}
      title={label}
      open={isOpen}
      onOpenChange={show}
      padding="none"
      className="w-[min(22rem,calc(100vw-1.5rem))]"
      trigger={
        <Button
          variant="ghost"
          shape="pill"
          icon={isOpen ? ListOrderedFilledIcon : ListOrderedIcon}
          label={label}
        />
      }
    >
      <ScrollArea maxHeight="min(32rem, 70vh)" fade={24} contentClassName="p-1.5">
        <ul className="flex flex-col gap-0.5">
          {entries.map((entry) => {
            const isCurrent = entry.id === currentId;

            return (
              <li key={entry.id} {...(isCurrent ? { ref: holdCurrent } : {})}>
                <Button
                  variant="plain"
                  morph={false}
                  tooltip={false}
                  aria-label={t("screens.readerContents.goToTitle", { title: entry.label })}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => {
                    show(false);
                    onSelect(entry.id);
                  }}
                  className={cn(
                    "flex h-auto w-full items-baseline justify-start gap-3 rounded-lg px-2 py-2.5 text-start",
                    "transition-[background-color,opacity] duration-150 ease-[var(--ease-out)] motion-reduce:transition-none",
                    isCurrent
                      ? "bg-wash"
                      : "opacity-60 hover:bg-wash hover:opacity-100 focus-visible:opacity-100",
                  )}
                  style={{
                    paddingLeft: `${(0.5 + (entry.depth ?? 0) * INDENT_REM).toString()}rem`,
                  }}
                >
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-sm text-text",
                      isCurrent ? "font-semibold" : "font-medium",
                    )}
                  >
                    {entry.label}
                  </span>

                  {entry.detail === undefined ? null : (
                    <span className="shrink-0 text-xs tabular-nums text-muted">{entry.detail}</span>
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </Popover>
  );
};

ReaderContents.displayName = "ReaderContents";

export { ReaderContents };
