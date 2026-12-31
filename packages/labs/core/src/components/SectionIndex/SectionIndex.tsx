import { useEffect, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { useSectionInView } from "@ValenceLabs/core/functions/useSectionInView";
import type { SectionIndexProps } from "@ValenceLabs/core/components/SectionIndex/SectionIndex.types";

/** A long page's sections listed down its side, marking the one being read and taking the page to any of them when pressed, keeping it marked until the page is scrolled by hand. */
const SectionIndex = ({ label, sections, className }: SectionIndexProps) => {
  const inView = useSectionInView(sections.map((section) => section.id));
  const [chosen, setChosen] = useState<string | null>(null);
  const reading = chosen ?? inView;

  useEffect(() => {
    if (chosen === null) return;

    const letGo = () => {
      setChosen(null);
    };

    window.addEventListener("wheel", letGo, { once: true, passive: true });
    window.addEventListener("touchmove", letGo, { once: true, passive: true });
    window.addEventListener("keydown", letGo, { once: true });

    return () => {
      window.removeEventListener("wheel", letGo);
      window.removeEventListener("touchmove", letGo);
      window.removeEventListener("keydown", letGo);
    };
  }, [chosen]);

  return (
    <nav aria-label={label} className={cn("flex flex-col gap-0.5", className)}>
      {sections.map((section) => {
        const current = section.id === reading;

        return (
          <Button
            key={section.id}
            variant="plain"
            aria-current={current ? "location" : undefined}
            data-current={current ? "" : undefined}
            onClick={() => {
              setChosen(section.id);
              document
                .getElementById(section.id)
                ?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
            }}
            className={cn(
              "relative flex w-full items-center justify-between gap-2 py-1.5 pe-2 ps-3 text-start text-[13px] text-muted",
              "transition-colors duration-150 ease-[var(--ease-out)] motion-reduce:transition-none pointer-fine:hover:text-text",
              "before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:bg-transparent before:transition-colors",
              "data-current:font-medium data-current:text-text data-current:before:bg-text",
            )}
          >
            <span className="truncate">{section.label}</span>
            {section.note === undefined ? null : (
              <span className="shrink-0 text-xs text-muted tabular-nums">{section.note}</span>
            )}
          </Button>
        );
      })}
    </nav>
  );
};
SectionIndex.displayName = "SectionIndex";

export { SectionIndex };
