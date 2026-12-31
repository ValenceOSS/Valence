import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { CheckboxGroup } from "@ValenceLabs/core/components/CheckboxGroup/CheckboxGroup";
import { BOOK_FORMATS } from "@ValenceContracts/schemas/MediaRequest";
import type { BookFormatChooserProps } from "@ValenceScreens/components/BookFormatChooser/BookFormatChooser.types";
import { t } from "@ValenceI18n/t";

const NAMES = {
  ebook: t("common.ebook"),
  audiobook: t("common.audiobook"),
};

/**
 * Which formats of a book to fetch: the ebook, the audiobook, or both, each searched for and
 * tracked on its own, among those offered — only the audiobook where the only library it can go to
 * is for audiobooks.
 *
 * @param value - The formats ticked.
 * @param onChange - Told the formats as they change, in the order they are offered.
 * @param offered - The formats that can be fetched, both where not given.
 */
const BookFormatChooser = ({ value, onChange, offered = BOOK_FORMATS }: BookFormatChooserProps) => (
  <CheckboxGroup
    label={t("screens.adminArea.profileEditor.formats")}
    description={t("screens.bookFormatChooser.eachIsSearchedForOnItsOwn")}
    value={[...value]}
    onValueChange={(next) => {
      onChange(BOOK_FORMATS.filter((format) => next.includes(format)));
    }}
    className="[&>[data-slot=check-items]]:flex [&>[data-slot=check-items]]:gap-4"
  >
    {BOOK_FORMATS.filter((format) => offered.includes(format)).map((format) => (
      <Checkbox key={format} name={format} value={format} label={NAMES[format]} />
    ))}
  </CheckboxGroup>
);

BookFormatChooser.displayName = "BookFormatChooser";

export { BookFormatChooser };
