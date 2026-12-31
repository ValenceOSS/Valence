import { useRef, useState } from "react";
import { Lock as LockIcon, Plus as PlusIcon } from "@keyline-icons/react";
import { EditableList } from "@ValenceLabs/core/components/EditableList/EditableList";
import { EditableListRow } from "@ValenceLabs/core/components/EditableListRow/EditableListRow";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { readOrigin } from "@ValenceCore/network/readOrigin";
import { t } from "@ValenceI18n/t";
import type { OriginListProps } from "@ValenceScreens/components/OriginList/OriginList.types";

/**
 * The addresses Valence accepts sign-ins from, each a row that can be taken away, with the ones worth
 * adding offered as buttons and a new row for typing any other, kept once it reads as an address. Addresses the server's environment names are listed
 * first behind a lock, and cannot be removed here, since removing them would change nothing.
 *
 * @param origins - The addresses that can be changed here.
 * @param onOriginsChange - Told as they change.
 * @param suggestedOrigins - The addresses worth offering.
 * @param configuredOrigins - The addresses the environment names.
 * @param browserOrigin - The address this browser reached Valence on, which is marked.
 * @param isDisabled - Whether the list is held still, as it is while it is being saved.
 */
const OriginList = ({
  origins,
  onOriginsChange,
  suggestedOrigins = [],
  configuredOrigins = [],
  browserOrigin = null,
  isDisabled = false,
}: OriginListProps) => {
  const made = useRef(0);
  const [drafts, setDrafts] = useState<{ key: number; text: string; problem: string | null }[]>([]);
  const [edits, setEdits] = useState<Record<string, { text: string; problem: string | null }>>({});
  const changeable = origins.filter((origin) => !configuredOrigins.includes(origin));
  const shown = [...configuredOrigins, ...changeable];
  const unused = suggestedOrigins.filter((origin) => !shown.includes(origin));

  const keep = (key: number) => {
    const draft = drafts.find((one) => one.key === key);

    if (draft === undefined || draft.text.trim() === "") {
      return;
    }

    const origin = readOrigin(draft.text);

    if (origin === null) {
      setDrafts(
        drafts.map((one) =>
          one.key === key
            ? { ...one, problem: t("screens.originList.eachOriginMustBeAFull") }
            : one,
        ),
      );

      return;
    }

    setDrafts(drafts.filter((one) => one.key !== key));

    if (!shown.includes(origin)) {
      onOriginsChange([...origins, origin]);
    }
  };

  const settle = (origin: string) => {
    const edit = edits[origin];
    const { [origin]: _settled, ...others } = edits;

    if (edit === undefined || edit.text.trim() === "" || edit.text === origin) {
      setEdits(others);

      return;
    }

    const next = readOrigin(edit.text);

    if (next === null) {
      setEdits({
        ...edits,
        [origin]: { ...edit, problem: t("screens.originList.eachOriginMustBeAFull") },
      });

      return;
    }

    setEdits(others);
    onOriginsChange(
      shown.includes(next) && next !== origin
        ? origins.filter((held) => held !== origin)
        : origins.map((held) => (held === origin ? next : held)),
    );
  };

  return (
    <div className="flex flex-col gap-3" inert={isDisabled}>
      {configuredOrigins.length === 0 ? null : (
        <List>
          {configuredOrigins.map((origin) => (
            <ListRow key={origin} title={origin} inline>
              {origin === browserOrigin ? (
                <Badge>{t("screens.originList.thisBrowser")}</Badge>
              ) : null}
              <Tooltip label={t("screens.originList.setByTheEnvironment")}>
                <span className="flex text-muted">
                  <Icon of={LockIcon} label={t("screens.originList.setByTheEnvironment")} />
                </span>
              </Tooltip>
            </ListRow>
          ))}
        </List>
      )}

      <EditableList
        label={t("screens.setupWizard.trustedOrigins")}
        addLabel={t("screens.originList.addAnotherAddress")}
        {...(configuredOrigins.length === 0
          ? { empty: t("screens.originList.enterAtLeastOneOrigin") }
          : {})}
        onAdd={() => {
          if (!isDisabled) {
            made.current += 1;
            setDrafts([...drafts, { key: made.current, text: "", problem: null }]);
          }
        }}
      >
        {changeable.map((origin) => (
          <EditableListRow
            key={origin}
            removeLabel={t("screens.originList.stopTrustingOrigin", { origin })}
            onRemove={() => {
              if (!isDisabled) {
                onOriginsChange(origins.filter((held) => held !== origin));
              }
            }}
          >
            <div className="flex items-center gap-2">
              <Field
                label={t("screens.setupWizard.trustedOrigins")}
                hideLabel
                className="min-w-0 flex-1"
                {...(edits[origin]?.problem ? { error: edits[origin].problem } : {})}
              >
                <Input
                  type="url"
                  value={edits[origin]?.text ?? origin}
                  disabled={isDisabled}
                  onValueChange={(text) => {
                    setEdits({ ...edits, [origin]: { text, problem: null } });
                  }}
                  onBlur={() => {
                    settle(origin);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      settle(origin);
                    }
                  }}
                />
              </Field>
              {origin === browserOrigin ? (
                <Badge>{t("screens.originList.thisBrowser")}</Badge>
              ) : null}
            </div>
          </EditableListRow>
        ))}

        {drafts.map((draft) => (
          <EditableListRow
            key={`draft-${draft.key.toString()}`}
            removeLabel={t("common.forget")}
            onRemove={() => {
              setDrafts(drafts.filter((one) => one.key !== draft.key));
            }}
          >
            <Field
              label={t("screens.originList.addAnotherAddress")}
              hideLabel
              {...(draft.problem === null ? {} : { error: draft.problem })}
            >
              <Input
                type="url"
                autoFocus
                value={draft.text}
                placeholder={t("screens.originList.originExample")}
                disabled={isDisabled}
                onValueChange={(text) => {
                  setDrafts(
                    drafts.map((one) =>
                      one.key === draft.key ? { ...one, text, problem: null } : one,
                    ),
                  );
                }}
                onBlur={() => {
                  keep(draft.key);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    keep(draft.key);
                  }
                }}
              />
            </Field>
          </EditableListRow>
        ))}
      </EditableList>

      {unused.length === 0 ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">{t("screens.originList.suggested")}</span>

          {unused.map((origin) => (
            <Button
              key={origin}
              icon={PlusIcon}
              disabled={isDisabled}
              onClick={() => {
                onOriginsChange([...origins, origin]);
              }}
            >
              {origin}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

OriginList.displayName = "OriginList";

export { OriginList };
