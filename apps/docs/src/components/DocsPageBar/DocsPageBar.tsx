import { useState } from "react";
import {
  ChevronRight as ChevronRightIcon,
  List as ListIcon,
  PanelLeft as PagesIcon,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Drawer } from "@ValenceLabs/core/components/Drawer/Drawer";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { NAVIGATION } from "@ValenceDocs/content/NAVIGATION";
import { DocsNav } from "@ValenceDocs/components/DocsNav/DocsNav";
import type { DocsPageBarProps } from "@ValenceDocs/components/DocsPageBar/DocsPageBar.types";

const FEWEST_HEADINGS = 2;

/**
 * The strip a narrow screen keeps under the site's bar in place of the columns either side of a
 * page: where the page sits, which opens the list of every page, and at its far end the sections of
 * the page itself, each in a sheet that closes once something is chosen from it.
 *
 * @param sectionTitle - The part of the documentation the page belongs to.
 * @param title - The page being read.
 * @param headings - The page's sections, left out where there are too few to be worth listing.
 */
const DocsPageBar = ({ sectionTitle, title, headings = [] }: DocsPageBarProps) => {
  const [isListOpen, setIsListOpen] = useState(false);
  const [isOutlineOpen, setIsOutlineOpen] = useState(false);

  return (
    <div className="sticky top-16 z-30 flex h-12 items-center justify-between gap-2 border-b border-border bg-[var(--home-back)] px-3 sm:px-5 lg:hidden">
      <Button
        variant="subtle"
        aria-label={`Open the list of pages, now on ${title}`}
        className="min-w-0 bg-transparent! px-3"
        onClick={() => {
          setIsListOpen(true);
        }}
      >
        <Icon of={PagesIcon} size={18} className="shrink-0" />
        <span className="shrink-0 max-[22.5rem]:hidden">{sectionTitle}</span>
        <Icon
          of={ChevronRightIcon}
          size={14}
          className="shrink-0 opacity-60 max-[22.5rem]:hidden"
        />
        <span className="truncate text-text">{title}</span>
      </Button>

      {headings.length < FEWEST_HEADINGS ? null : (
        <Button
          variant="ghost"
          icon={ListIcon}
          label="On this page"
          className="shrink-0"
          onClick={() => {
            setIsOutlineOpen(true);
          }}
        />
      )}

      <Drawer open={isListOpen} onOpenChange={setIsListOpen}>
        <DialogHeader compact close>
          <DialogTitle>Documentation pages</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <DocsNav
            sections={NAVIGATION}
            isFolded
            onNavigate={() => {
              setIsListOpen(false);
            }}
          />
        </DialogContent>
      </Drawer>

      <Drawer open={isOutlineOpen} onOpenChange={setIsOutlineOpen}>
        <DialogHeader compact close>
          <DialogTitle>On this page</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <ul className="-mx-3 flex flex-col">
            {headings.map((heading) => (
              <li key={heading.id}>
                <a
                  href={`#${heading.id}`}
                  className={cn(
                    "flex min-h-11 items-center rounded-tile py-2 pe-3 text-[0.9375rem] leading-snug no-underline active:bg-wash pointer-fine:hover:bg-wash focus-visible:[outline:var(--focus-ring)]",
                    heading.level === 2 ? "ps-3 font-medium text-text" : "ps-7 text-muted",
                  )}
                  onClick={() => {
                    setIsOutlineOpen(false);
                  }}
                >
                  {heading.text}
                </a>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Drawer>
    </div>
  );
};

DocsPageBar.displayName = "DocsPageBar";

export { DocsPageBar };
