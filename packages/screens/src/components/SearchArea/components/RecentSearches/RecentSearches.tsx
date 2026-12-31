import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { History as HistoryIcon, X as XIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { t } from "@ValenceI18n/t";
import type { RecentSearchesProps } from "@ValenceScreens/components/SearchArea/components/RecentSearches/RecentSearches.types";

const CHOICE = "[data-recent-search]";

const STEPS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

/**
 * A search field with what was searched for lately under it, shown while the field is empty and
 * focus is on it or on the list. The arrows move between the field and the searches.
 *
 * @param children - The search field.
 * @param searches - What was searched for, newest first.
 * @param isFieldEmpty - Whether nothing is typed.
 * @param onChoose - Told to search for one again.
 * @param onForget - Told to forget one.
 * @param onClear - Told to forget them all.
 */
const RecentSearches = ({
  children,
  searches,
  isFieldEmpty,
  onChoose,
  onForget,
  onClear,
}: RecentSearchesProps) => {
  const [hasFocus, setHasFocus] = useState(false);
  const whole = useRef<HTMLDivElement>(null);
  const isShown = hasFocus && isFieldEmpty && searches.length > 0;

  const backToTheField = () => {
    whole.current?.querySelector("input")?.focus();
  };

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = STEPS[event.key];

    if (!isShown || by === undefined || whole.current === null) {
      return;
    }

    const stops = [
      ...whole.current.querySelectorAll<HTMLElement>("input"),
      ...whole.current.querySelectorAll<HTMLElement>(CHOICE),
    ];
    const at = stops.findIndex((stop) => stop === document.activeElement);
    const next = stops[at + by];

    if (at === -1 || next === undefined) {
      return;
    }

    event.preventDefault();
    next.focus();
  };

  return (
    <div
      ref={whole}
      className="flex flex-col gap-3"
      onKeyDown={step}
      onFocus={() => {
        setHasFocus(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setHasFocus(false);
        }
      }}
    >
      {children}

      {isShown ? (
        <section
          aria-label={t("common.recentSearches")}
          className="flex flex-col gap-1"
          onMouseDown={(event) => {
            event.preventDefault();
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm text-muted">{t("common.recentSearches")}</h2>
            <Button
              variant="subtle"
              onClick={() => {
                backToTheField();
                onClear();
              }}
            >
              {t("common.clearAll")}
            </Button>
          </div>

          <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
            {searches.map((one) => (
              <li key={one.words} className="flex items-center gap-2">
                <Button
                  variant="subtle"
                  icon={HistoryIcon}
                  className="min-w-0 flex-1 justify-start"
                  data-recent-search=""
                  onClick={() => {
                    backToTheField();
                    onChoose(one.words);
                  }}
                >
                  <span className="truncate">{one.words}</span>
                </Button>
                <Button
                  variant="subtle"
                  icon={XIcon}
                  label={t("common.removeWordsFromRecentSearches", { words: one.words })}
                  onClick={() => {
                    backToTheField();
                    onForget(one.words);
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
};

RecentSearches.displayName = "RecentSearches";

export { RecentSearches };
