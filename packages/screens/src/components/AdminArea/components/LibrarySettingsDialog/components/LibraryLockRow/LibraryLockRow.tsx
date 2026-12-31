import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { saveLibraryLock } from "@ValenceClient/admin/saveLibraryLock";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import type { LibraryLockRowProps } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LibraryLockRow/LibraryLockRow.types";
import { t } from "@ValenceI18n/t";

const USUAL_MINUTES = "60";

const RELOCK_CHOICES = [
  { id: "5", label: t("common.count.minutes", { count: 5 }) },
  { id: "15", label: t("common.count.minutes", { count: 15 }) },
  { id: "30", label: t("common.count.minutes", { count: 30 }) },
  { id: USUAL_MINUTES, label: t("common.count.hours", { count: 1 }) },
  { id: "240", label: t("common.count.hours", { count: 4 }) },
  { id: "1440", label: t("common.count.hours", { count: 24 }) },
];

/**
 * Locks a library behind a password or PIN, saying how long an unlocking lasts, or takes the lock
 * away, as one row of its settings with a switch: turning it on opens a small form beneath the row,
 * turning it off takes the lock away, and a lock that is there can be changed beside it. Saved on its own rather than with the rest of
 * the library's settings, since a lock is not something to change by accident while renaming it.
 *
 * @param libraryId - The library.
 * @param hasLock - Whether it is locked already.
 */
const LibraryLockRow = ({ libraryId, hasLock }: LibraryLockRowProps) => {
  const cache = useQueryClient();
  const [isSetting, setIsSetting] = useState(false);
  const [secret, setSecret] = useState("");
  const [minutes, setMinutes] = useState(USUAL_MINUTES);

  const save = (lock: string | null) => {
    void saveLibraryLock(libraryId, {
      secret: lock,
      relockMinutes: Number.parseInt(minutes, 10),
    }).then((saved) => {
      tellOutcome(
        lock === null
          ? t("screens.adminArea.libraryLockRow.unlockedForGood")
          : t("screens.adminArea.libraryLockRow.locked"),
        saved ? null : t("screens.adminArea.libraryLockRow.couldNotSave"),
      );

      if (saved) {
        setSecret("");
        setIsSetting(false);
        void cache.invalidateQueries({ queryKey: libraryQueries.key });
      }
    });
  };

  return (
    <>
      <ListRow
        title={t("screens.adminArea.libraryLockRow.lock")}
        info={
          <SettingInfo
            name={t("screens.adminArea.libraryLockRow.lock")}
            detail={t("screens.adminArea.libraryLockRow.lockDetail")}
          />
        }
      >
        <span className="flex items-center gap-3">
          {hasLock && !isSetting ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsSetting(true);
              }}
            >
              {t("common.change")}
            </Button>
          ) : null}
          <Switch
            label={t("screens.adminArea.libraryLockRow.lock")}
            hideLabel
            checked={hasLock || isSetting}
            onCheckedChange={(isOn) => {
              if (isOn) {
                setIsSetting(true);
              } else if (hasLock) {
                save(null);
              } else {
                setSecret("");
                setIsSetting(false);
              }
            }}
          />
        </span>
      </ListRow>

      {isSetting ? (
        <div className="flex flex-col gap-3 py-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field
              label={t("screens.adminArea.libraryLockRow.newSecret")}
              className="min-w-0 flex-1"
            >
              <Input
                type="password"
                size="sm"
                value={secret}
                autoComplete="new-password"
                autoFocus
                onValueChange={setSecret}
              />
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-text">
                {t("screens.adminArea.libraryLockRow.locksAgainAfter")}
              </span>
              <SettingChoice
                label={t("screens.adminArea.libraryLockRow.locksAgainAfter")}
                options={RELOCK_CHOICES}
                selectedId={minutes}
                onSelect={setMinutes}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSecret("");
                setIsSetting(false);
              }}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={secret.length < 4}
              onClick={() => {
                save(secret);
              }}
            >
              {t("screens.adminArea.libraryLockRow.lockIt")}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
};

LibraryLockRow.displayName = "LibraryLockRow";

export { LibraryLockRow };
