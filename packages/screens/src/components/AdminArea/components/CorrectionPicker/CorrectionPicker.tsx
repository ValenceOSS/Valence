import {
  ArrowUTurnLeft as ArrowUTurnLeftIcon,
  Search as SearchIcon,
} from "@keyline-icons/react/fill";
import { useEffect, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";

import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import type { CorrectionPickerProps } from "@ValenceScreens/components/AdminArea/components/CorrectionPicker/CorrectionPicker.types";
import { t } from "@ValenceI18n/t";

/**
 * Tells an album, an artist or a book what it really is: searches a catalogue under its name as it
 * opens, and again under whatever it is changed to, offers what came back to choose from, and
 * records the choice so later scans keep it — or forgets an earlier choice, so its files say what
 * it is again from the next scan.
 *
 * @param title - What is being corrected, or nothing while the picker is closed.
 * @param detail - What choosing here changes.
 * @param searchLabel - What the search box asks for.
 * @param startingQuery - What is searched for first.
 * @param search - Searches the catalogue, answering with why it could not where it could not.
 * @param drawMatches - Draws what came back, marking the one being saved and choosing one.
 * @param keyOf - Tells the matches apart.
 * @param choose - Records the choice, answering why it could not where it could not.
 * @param forget - Forgets an earlier choice, answering why it could not where it could not.
 * @param forgetLabel - What the button that forgets it says, where something other than going back
 *   to what the files say fits better.
 * @param onChanged - Told once something was recorded or forgotten.
 * @param onClose - Told it is dismissed.
 */
const CorrectionPicker = <Match,>({
  title,
  detail,
  searchLabel,
  startingQuery,
  search,
  drawMatches,
  keyOf,
  choose,
  forget,
  forgetLabel = t("screens.adminArea.correctionPicker.useWhatTheFilesSay"),
  onChanged,
  onClose,
}: CorrectionPickerProps<Match>) => {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Match[] | { problem: string } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [isForgetting, setIsForgetting] = useState(false);

  useEffect(() => {
    if (title === null) {
      return;
    }

    setQuery(startingQuery);
    setMatches(null);

    if (startingQuery.trim() === "") {
      return;
    }

    let isCurrent = true;

    setIsSearching(true);
    void search(startingQuery).then((found) => {
      if (isCurrent) {
        setMatches(found);
        setIsSearching(false);
      }
    });

    return () => {
      isCurrent = false;
      setIsSearching(false);
    };
  }, [title, startingQuery, search]);

  const look = async (asked: string) => {
    setIsSearching(true);
    setMatches(await search(asked));
    setIsSearching(false);
  };

  const chosen = async (match: Match) => {
    setSaving(keyOf(match));

    const problem = await choose(match);

    setSaving(null);

    if (problem !== null) {
      failed(problem);

      return;
    }

    worked(t("common.correctedTheMatch"));
    onChanged();
    onClose();
  };

  const forgotten = async () => {
    setIsForgetting(true);

    const problem = await forget();

    setIsForgetting(false);

    if (problem !== null) {
      failed(problem);

      return;
    }

    worked(t("screens.adminArea.correctionPicker.itWillSayWhatItsFiles"));
    onChanged();
    onClose();
  };

  return (
    <Dialog
      label={title ?? t("common.thisItem")}
      open={title !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact>
        <DialogTitle>{title ?? t("common.thisItem")}</DialogTitle>
        <DialogSubtitle>{detail}</DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();

              if (query.trim() !== "") {
                void look(query);
              }
            }}
          >
            <Field label={searchLabel} className="min-w-0 flex-1">
              <Input value={query} onValueChange={setQuery} />
            </Field>

            <Button
              type="submit"
              variant="secondary"
              icon={SearchIcon}
              disabled={query.trim() === ""}
              loading={isSearching}
            >
              {t("common.search")}
            </Button>
          </form>

          {isSearching ? <Spinner label={t("common.askingTheCatalogue")} size="sm" /> : null}

          {matches === null || isSearching ? null : "problem" in matches ? (
            <p role="alert" className="font-body text-sm text-muted">
              {matches.problem}
            </p>
          ) : matches.length === 0 ? (
            <p className="font-body text-sm text-muted">
              {t("common.nothingCameBackUnderThatName")}
            </p>
          ) : (
            drawMatches(matches, saving, (match) => {
              void chosen(match);
            })
          )}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
        lead={
          <Button
            variant="secondary"
            icon={ArrowUTurnLeftIcon}
            loading={isForgetting}
            onClick={() => {
              void forgotten();
            }}
          >
            {forgetLabel}
          </Button>
        }
      />
    </Dialog>
  );
};

CorrectionPicker.displayName = "CorrectionPicker";

export { CorrectionPicker };
