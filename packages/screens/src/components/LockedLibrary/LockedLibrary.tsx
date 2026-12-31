import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Lock as LockIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { unlockLibrary } from "@ValenceClient/library/unlockLibrary";
import type { LockedLibraryProps } from "@ValenceScreens/components/LockedLibrary/LockedLibrary.types";
import { t } from "@ValenceI18n/t";

/**
 * A library that is locked, with somewhere to type its password or PIN. Unlocking it shows its
 * titles everywhere on this device until the lock comes back on its own.
 *
 * @param library - The library.
 */
const LockedLibrary = ({ library }: LockedLibraryProps) => {
  const cache = useQueryClient();
  const [secret, setSecret] = useState("");
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <Card title={t("screens.lockedLibrary.nameIsLocked", { name: library.name })}>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setIsUnlocking(true);

          void unlockLibrary(library.id, secret).then((opened) => {
            setIsUnlocking(false);

            if (opened.kind === "unlocked") {
              setSecret("");
              setProblem(null);
              void cache.invalidateQueries({ queryKey: libraryQueries.key });

              return;
            }

            setProblem(
              opened.kind === "wrong"
                ? t("error.libraryLock.thatIsNotIt")
                : opened.kind === "tooMany"
                  ? t("error.libraryLock.tooManyTries")
                  : t("screens.lockedLibrary.couldNotUnlock"),
            );
          });
        }}
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-wash text-muted">
          <Icon of={LockIcon} size={18} />
        </span>
        <Field
          label={t("screens.lockedLibrary.passwordOrPin")}
          {...(problem === null ? {} : { error: problem })}
          className="min-w-0 flex-1"
        >
          <Input
            type="password"
            size="sm"
            value={secret}
            autoComplete="off"
            onValueChange={setSecret}
          />
        </Field>
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          disabled={secret === "" || isUnlocking}
          loading={isUnlocking}
        >
          {t("screens.adminArea.sourcedField.unlockTheField")}
        </Button>
      </form>
    </Card>
  );
};

LockedLibrary.displayName = "LockedLibrary";

export { LockedLibrary };
