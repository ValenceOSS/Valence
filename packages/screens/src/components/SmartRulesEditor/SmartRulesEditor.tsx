import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { EditableList } from "@ValenceLabs/core/components/EditableList/EditableList";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import {
  MOST_SMART_ENTRIES,
  SONG_ORDERS,
  TITLE_ORDERS,
} from "@ValenceContracts/schemas/SmartRules";
import { isEpisodicKind } from "@ValenceContracts/functions/isEpisodicKind";
import { blankRule } from "@ValenceClient/smart/blankRule";
import { songRuleOf } from "@ValenceClient/smart/songRuleOf";
import { titleRuleOf } from "@ValenceClient/smart/titleRuleOf";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { SmartRuleRow } from "@ValenceScreens/components/SmartRulesEditor/components/SmartRuleRow/SmartRuleRow";
import type { SongOrder, TitleOrder } from "@ValenceContracts/schemas/SmartRules";
import type { SmartRuleKind } from "@ValenceClient/smart/SmartDraft";
import type { SmartRulesEditorProps } from "@ValenceScreens/components/SmartRulesEditor/SmartRulesEditor.types";
import { t } from "@ValenceI18n/t";

const SONG_RULE_KINDS = [
  "liked",
  "followedArtist",
  "genre",
  "released",
  "plays",
  "lastPlayed",
  "added",
] as const satisfies readonly SmartRuleKind[];

const TITLE_RULE_KINDS = [
  "watched",
  "genre",
  "released",
  "runtime",
  "rating",
  "yourStars",
  "added",
  "library",
  "ageRating",
] as const satisfies readonly SmartRuleKind[];

/**
 * What an order of songs is called.
 *
 * @param order - The order.
 * @returns Its name.
 */
const nameSongOrder = (order: SongOrder): string => {
  switch (order) {
    case "random":
      return t("screens.smartRules.shuffledNewEachDay");
    case "mostPlayed":
      return t("screens.smartRules.mostPlayedFirst");
    case "lastPlayed":
      return t("screens.smartRules.playedMostRecentlyFirst");
    case "added":
      return t("screens.smartRules.addedMostRecentlyFirst");
    case "released":
      return t("screens.smartRules.releasedMostRecentlyFirst");
    case "title":
      return t("screens.smartRules.byTitle");
  }
};

/**
 * What an order of films and shows is called.
 *
 * @param order - The order.
 * @returns Its name.
 */
const nameTitleOrder = (order: TitleOrder): string => {
  switch (order) {
    case "random":
      return t("screens.smartRules.shuffledNewEachDay");
    case "added":
      return t("screens.smartRules.addedMostRecentlyFirst");
    case "released":
      return t("screens.smartRules.releasedMostRecentlyFirst");
    case "title":
      return t("screens.smartRules.byTitle");
    case "rating":
      return t("screens.smartRules.bestRatedFirst");
    case "yourStars":
      return t("screens.smartRules.mostStarsFirst");
  }
};

/**
 * The rules of a smart playlist or smart collection: what it holds, each rule everything in it
 * keeps, the order it is in and the most it holds. Rules are added, changed and taken away here; a
 * rule that can't be saved as it stands says so once somebody has tried.
 *
 * @param of - Whether the rules are about songs, or films and shows.
 * @param draft - The rules as they are being edited.
 * @param onChange - Told the rules as they change.
 * @param isChecked - Whether somebody has tried to save, so unfinished rules say so.
 * @param children - Rows of the collection's own settings, listed above what it holds.
 */
const SmartRulesEditor = ({ of, draft, onChange, isChecked, children }: SmartRulesEditorProps) => {
  const made = useRef(0);
  const isSongs = of === "songs";
  const songGenres = useQuery({ ...musicQueries.genres(), enabled: isSongs });
  const facets = useQuery({ ...libraryQueries.facets(), enabled: !isSongs });
  const libraries = useQuery({ ...libraryQueries.all(), enabled: !isSongs });
  const kinds = isSongs
    ? SONG_RULE_KINDS
    : draft.holds === "films"
      ? TITLE_RULE_KINDS
      : TITLE_RULE_KINDS.filter((kind) => kind !== "runtime");
  const genres = (isSongs ? songGenres.data : facets.data?.genres) ?? [];
  const videoLibraries = (libraries.data ?? []).flatMap((one) =>
    (draft.holds === "films" ? one.kind === "movies" : isEpisodicKind(one.kind))
      ? [{ id: one.id, name: one.name }]
      : [],
  );

  const limit = draft.limit.trim();
  const isLimitWrong =
    isChecked &&
    limit !== "" &&
    !(Number.isInteger(Number(limit)) && Number(limit) >= 1 && Number(limit) <= MOST_SMART_ENTRIES);

  const add = () => {
    made.current += 1;

    const unused = kinds.find((kind) => !draft.rules.some((rule) => rule.kind === kind));

    onChange({
      ...draft,
      rules: [
        ...draft.rules,
        blankRule(unused ?? (isSongs ? "liked" : "watched"), `new-${String(made.current)}`),
      ],
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {isSongs && children === undefined ? null : (
        <List>
          {children}
          {isSongs ? null : (
            <ListRow title={t("common.holds")}>
              <ToggleGroup
                label={t("common.holds")}
                size="sm"
                value={draft.holds}
                onValueChange={(next) => {
                  if (next === "films" || next === "series") {
                    onChange({ ...draft, holds: next });
                  }
                }}
              >
                <Toggle value="films">{t("common.films")}</Toggle>
                <Toggle value="series">{t("common.shows")}</Toggle>
              </ToggleGroup>
            </ListRow>
          )}
        </List>
      )}

      <section className="flex flex-col gap-2.5">
        <h3 className="text-sm font-medium text-text" aria-hidden="true">
          {t("screens.adminArea.downloadsPanel.rules")}
        </h3>

        <EditableList
          label={t("screens.adminArea.downloadsPanel.rules")}
          addLabel={t("screens.smartRules.addARule")}
          onAdd={add}
          empty={
            isSongs
              ? t("screens.smartRules.withNoRulesSongs")
              : t("screens.smartRules.withNoRulesTitles")
          }
        >
          {draft.rules.map((rule) => {
            const isComplete = (isSongs ? songRuleOf(rule) : titleRuleOf(rule)) !== null;

            return (
              <SmartRuleRow
                key={rule.key}
                rule={rule}
                kinds={kinds.some((kind) => kind === rule.kind) ? kinds : [...kinds, rule.kind]}
                genres={genres}
                libraries={videoLibraries}
                note={
                  !isSongs && rule.kind === "runtime" && draft.holds === "series"
                    ? t("screens.smartRules.onlyFilmsHaveARuntime")
                    : null
                }
                problem={isChecked && !isComplete ? t("screens.smartRules.finishThisRule") : null}
                onChange={(next) => {
                  onChange({
                    ...draft,
                    rules: draft.rules.map((one) => (one.key === rule.key ? next : one)),
                  });
                }}
                onRemove={() => {
                  onChange({
                    ...draft,
                    rules: draft.rules.filter((one) => one.key !== rule.key),
                  });
                }}
              />
            );
          })}
        </EditableList>
      </section>

      <List>
        <ListRow title={t("common.order")}>
          <Select
            size="sm"
            aria-label={t("common.order")}
            value={draft.order}
            onValueChange={(next) => {
              if (next !== null) {
                onChange({ ...draft, order: next });
              }
            }}
            className="w-60"
          >
            {isSongs
              ? SONG_ORDERS.map((order) => (
                  <SelectItem key={order} value={order}>
                    {nameSongOrder(order)}
                  </SelectItem>
                ))
              : TITLE_ORDERS.map((order) => (
                  <SelectItem key={order} value={order}>
                    {nameTitleOrder(order)}
                  </SelectItem>
                ))}
          </Select>
        </ListRow>

        <ListRow
          title={t("screens.smartRules.limit")}
          {...(isLimitWrong
            ? {
                description: (
                  <span role="alert" className="text-error">
                    {t("screens.smartRules.aWholeNumberUpTo", {
                      most: MOST_SMART_ENTRIES.toLocaleString(),
                    })}
                  </span>
                ),
              }
            : {})}
        >
          <Input
            size="sm"
            inputMode="numeric"
            aria-label={t("screens.smartRules.limit")}
            aria-invalid={isLimitWrong}
            placeholder={t("common.noLimit")}
            value={draft.limit}
            onValueChange={(next) => {
              onChange({ ...draft, limit: next });
            }}
            className="w-32"
          />
        </ListRow>
      </List>
    </div>
  );
};

SmartRulesEditor.displayName = "SmartRulesEditor";

export { SmartRulesEditor };
