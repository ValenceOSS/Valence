import { useState } from "react";
import { CERTIFICATE_AGES } from "@ValenceCore/constants/CERTIFICATE_AGES";
import { ChevronRight as ChevronRightIcon } from "@keyline-icons/react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { regionName } from "@ValenceScreens/live/regionName";
import { describeRatingAge } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/components/ContentRatingField/describeRatingAge";
import type { ContentRatingFieldProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/components/ContentRatingField/ContentRatingField.types";
import { t } from "@ValenceI18n/t";

const COUNTRY_CODE = /^[a-z]{2}$/iu;

/**
 * Leaves out the countries given no rating, so an empty field is a rating taken away.
 *
 * @param ratings - The ratings by country.
 * @returns Those that say something.
 */
const keptOf = (ratings: Readonly<Record<string, string>>): Record<string, string> =>
  Object.fromEntries(Object.entries(ratings).filter(([, rating]) => rating.trim() !== ""));

/**
 * A title's content ratings: the server's own country first, picked from the ratings it knows with
 * the age each is for, since that one decides what a child's profile may see, then every other
 * country's as written, folded away behind how many there are so a title rated in forty countries
 * takes no more room than one rated in two, and a way to add another country. The rating and the
 * way to the others take a column each of the grid the fields around them stand on.
 *
 * @param ratings - The ratings by country.
 * @param region - The server's own country, whose rating decides ages.
 * @param onRatingsChange - Told the ratings as they now stand.
 * @param isDisabled - Whether the ratings cannot be changed, such as where they are locked; the
 *   other countries can still be opened and read.
 */
const ContentRatingField = ({
  ratings,
  region,
  onRatingsChange,
  isDisabled = false,
}: ContentRatingFieldProps) => {
  const [added, setAdded] = useState<readonly string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const known = CERTIFICATE_AGES[region];
  const own = ratings[region] ?? "";
  const others = [
    ...new Set([...Object.keys(ratings), ...added].filter((country) => country !== region)),
  ].sort();
  const code = typed.trim().toUpperCase();
  const canAdd = COUNTRY_CODE.test(code) && code !== region && !others.includes(code);

  /**
   * Sets one country's rating.
   *
   * @param country - The country.
   * @param rating - Its rating, or nothing to take it away.
   */
  const rate = (country: string, rating: string) => {
    onRatingsChange(keptOf({ ...ratings, [country]: rating }));
  };

  const ownAge = own === "" ? null : describeRatingAge(region, own);

  return (
    <div className="flex flex-col gap-3" {...(isOpen ? { "data-open": true } : {})}>
      <div
        className={cn("grid items-start gap-4 @xl:grid-cols-2", isOpen ? "@4xl:grid-cols-4" : "")}
      >
        {known === undefined ? (
          <Field
            label={regionName(region)}
            hideLabel
            {...(ownAge === null ? {} : { description: ownAge, descriptionPlacement: "below" })}
          >
            <Input
              value={own}
              disabled={isDisabled}
              onValueChange={(next) => {
                rate(region, next);
              }}
            />
          </Field>
        ) : (
          <Field label={regionName(region)} hideLabel>
            <Select
              value={own}
              disabled={isDisabled}
              onValueChange={(id) => {
                if (id !== null) {
                  ((rating) => {
                    rate(region, rating);
                  })(id);
                }
              }}
            >
              {[
                { id: "", label: t("screens.adminArea.contentRatingField.noRating") },
                ...Object.keys(known).flatMap((rating) => {
                  const age = describeRatingAge(region, rating);

                  return age === null ? [] : [{ id: rating, label: rating, detail: age }];
                }),
                ...(own !== "" && !Object.hasOwn(known, own) ? [{ id: own, label: own }] : []),
              ].map((option) => (
                <SelectItem
                  key={option.id}
                  value={option.id}
                  detail={"detail" in option ? option.detail : undefined}
                >
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </Field>
        )}

        <Button
          variant="plain"
          size="xs"
          aria-expanded={isOpen}
          morph={false}
          className="flex h-8 items-center justify-start gap-2 self-start text-[0.8125rem] text-text [&>.v-btn-text]:contents"
          onClick={() => {
            setIsOpen(!isOpen);
          }}
        >
          <Icon
            of={ChevronRightIcon}
            size={14}
            className={cn(
              "transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] motion-reduce:transition-none",
              isOpen ? "rotate-90" : "",
            )}
          />
          {t("screens.adminArea.contentRatingField.otherCountries")}
          <Badge size="sm">{others.length.toLocaleString()}</Badge>
        </Button>
      </div>

      {isOpen ? (
        <div className="flex flex-col gap-3 rounded-lg border border-line p-3">
          {others.length === 0 ? null : (
            <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4 @4xl:grid-cols-6 @6xl:grid-cols-8">
              {others.map((country) => (
                <Field key={country} label={regionName(country)}>
                  <Input
                    size="sm"
                    value={ratings[country] ?? ""}
                    disabled={isDisabled}
                    onValueChange={(next) => {
                      rate(country, next);
                    }}
                  />
                </Field>
              ))}
            </div>
          )}

          {isDisabled ? null : (
            <form
              className="flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();

                if (canAdd) {
                  setAdded([...added, code]);
                  setTyped("");
                }
              }}
            >
              <Field
                label={t("screens.adminArea.contentRatingField.countryCode")}
                hideLabel
                className="w-36"
              >
                <Input
                  size="sm"
                  placeholder={t("screens.adminArea.contentRatingField.countryCode")}
                  value={typed}
                  onValueChange={setTyped}
                />
              </Field>
              <Button type="submit" variant="secondary" size="sm" disabled={!canAdd}>
                {t("screens.adminArea.contentRatingField.addCountry")}
              </Button>
            </form>
          )}
        </div>
      ) : null}
    </div>
  );
};

ContentRatingField.displayName = "ContentRatingField";

export { ContentRatingField };
