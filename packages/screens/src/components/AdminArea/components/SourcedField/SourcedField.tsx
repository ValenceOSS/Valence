import { isSameTitleValue } from "@ValenceCore/functions/isSameTitleValue";
import { History, Lock, RotateCcw, Unlock } from "@keyline-icons/react/fill";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { describeTitleValue } from "@ValenceScreens/components/AdminArea/components/SourcedField/describeTitleValue";
import type { SourcedFieldProps } from "@ValenceScreens/components/AdminArea/components/SourcedField/SourcedField.types";
import { t } from "@ValenceI18n/t";

/**
 * One field of a title's metadata, with where its value came from: beside the label, a badge says
 * where it is the file name's or an edit, and a lock where it is locked, and an edited field says beneath it what the
 * catalogue says, with a way back to it. A menu beside the label, there whenever the pointer or
 * the focus is on the field and always on a touch screen, puts it back, locks it as it stands, or
 * shows its history.
 *
 * @param label - What the field is.
 * @param isLabelHidden - Whether the label is only read out, for a field whose section is named for it.
 * @param state - The field's value, where it came from, and what the catalogue says.
 * @param onReset - Puts the field back to the catalogue's value.
 * @param onLock - Keeps the field as it stands through every refresh.
 * @param onUseCatalogue - Takes up a value the catalogue has changed to since the field was edited.
 * @param onShowHistory - Opens the title's history, where there is one to open.
 * @param isBusy - Whether a change to the field is being saved.
 * @param children - The control the field is edited with.
 * @param className - Extra classes for the caller's own layout.
 */
const SourcedField = ({
  label,
  isLabelHidden = false,
  state,
  onReset,
  onLock,
  onUseCatalogue,
  onShowHistory,
  isBusy = false,
  children,
  className,
}: SourcedFieldProps) => {
  const source = state?.source ?? "catalogue";
  const isEdited = source === "edited" || source === "locked";
  const hasCatalogueMoved =
    isEdited &&
    (state?.catalogueChangedAt ?? null) !== null &&
    !isSameTitleValue(state?.catalogue ?? null, state?.value ?? null);

  const badge = (
    <>
      {source === "catalogue" ? null : source === "locked" ? (
        <Icon of={Lock} size={14} tone="muted" label={t("screens.adminArea.sourcedField.locked")} />
      ) : (
        <Badge size="sm" tone={isEdited ? "accent" : "quiet"}>
          {source === "edited"
            ? t("screens.adminArea.sourcedField.edited")
            : t("screens.adminArea.titlePage.episodeTable.fileName")}
        </Badge>
      )}

      <span className="ms-auto opacity-0 transition-opacity duration-[var(--duration-fast)] group-focus-within/field:opacity-100 group-hover/field:opacity-100 has-[[data-state=open]]:opacity-100 coarse:opacity-100 motion-reduce:transition-none">
        <GroupedMenu
          label={t("common.moreForName", { name: label })}
          size="sm"
          align="end"
          groups={[
            {
              items: [
                ...(isEdited
                  ? [
                      {
                        id: "reset",
                        label:
                          source === "locked"
                            ? t("screens.adminArea.sourcedField.unlockTheField")
                            : t("screens.jobRunner.describeJobGroup.reset"),
                        icon: source === "locked" ? Unlock : RotateCcw,
                        isDisabled: isBusy,
                        onChoose: onReset,
                      },
                    ]
                  : [
                      {
                        id: "lock",
                        label: t("screens.adminArea.libraryLockRow.lock"),
                        icon: Lock,
                        isDisabled: isBusy,
                        onChoose: onLock,
                      },
                    ]),
                ...(onShowHistory === undefined
                  ? []
                  : [
                      {
                        id: "history",
                        label: t("common.history"),
                        icon: History,
                        onChoose: onShowHistory,
                      },
                    ]),
              ],
            },
          ]}
        />
      </span>
    </>
  );
  const hint =
    source !== "edited" ? null : (
      <>
        <span>
          {hasCatalogueMoved
            ? t("screens.adminArea.sourcedField.tmdbChangedTo", {
                value: describeTitleValue(state?.catalogue ?? null),
              })
            : t("screens.adminArea.sourcedField.tmdbSays", {
                value: describeTitleValue(state?.catalogue ?? null),
              })}
        </span>

        <Button
          variant="ghost"
          size="xs"
          disabled={isBusy}
          onClick={hasCatalogueMoved ? onUseCatalogue : onReset}
        >
          {hasCatalogueMoved
            ? t("screens.adminArea.sourcedField.useThis")
            : t("screens.jobRunner.describeJobGroup.reset")}
        </Button>
      </>
    );

  return (
    <Field
      label={label}
      hideLabel={isLabelHidden}
      className={cn("group/field", className)}
      aside={badge}
      description={hint ?? undefined}
    >
      {children}
    </Field>
  );
};

SourcedField.displayName = "SourcedField";

export { SourcedField };
