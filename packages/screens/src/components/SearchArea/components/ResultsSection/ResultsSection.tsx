import { useId } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { t } from "@ValenceI18n/t";
import type { ResultsSectionProps } from "@ValenceScreens/components/SearchArea/components/ResultsSection/ResultsSection.types";

/**
 * One kind of search result under its own heading, with a way to see only that kind.
 *
 * @param title - What kind of result it holds.
 * @param onSeeAll - Told to show only this kind; without it, there is no way to.
 * @param children - The results.
 */
const ResultsSection = ({ title, onSeeAll, children }: ResultsSectionProps) => {
  const heading = useId();

  return (
    <section aria-labelledby={heading} className="flex flex-col gap-4">
      <header className="flex min-h-8 items-center justify-between gap-3">
        <h2 id={heading} className="text-lg font-semibold tracking-tight text-text">
          {title}
        </h2>

        {onSeeAll === undefined ? null : (
          <Button variant="link" size="sm" tooltip={false} onClick={onSeeAll}>
            {t("common.seeAll")}
          </Button>
        )}
      </header>

      {children}
    </section>
  );
};

ResultsSection.displayName = "ResultsSection";

export { ResultsSection };
