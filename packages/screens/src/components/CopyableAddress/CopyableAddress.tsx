import { useRef } from "react";
import { CircleCheck as CircleCheckIcon, Copy as CopyIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { useCopied } from "@ValenceLabs/core/functions/useCopied";
import { copyFrom } from "@ValenceScreens/components/CopyableAddress/copyFrom";
import type { CopyableAddressProps } from "@ValenceScreens/components/CopyableAddress/CopyableAddress.types";
import { t } from "@ValenceI18n/t";

/**
 * An address an administrator hands to an outside service, with what it is for and a way to copy
 * it exactly, which says it was copied for a moment and then reads as ready to copy again.
 *
 * @param title - What the address is.
 * @param detail - Where to give it.
 * @param address - The address.
 */
const CopyableAddress = ({ title, detail, address }: CopyableAddressProps) => {
  const { copied, markCopied } = useCopied();
  const field = useRef<HTMLInputElement>(null);

  return (
    <Field label={title} description={detail}>
      <Input
        ref={field}
        readOnly
        code
        value={address}
        end={
          <Button
            variant="ghost"
            size="xs"
            shape="pill"
            icon={copied ? CircleCheckIcon : CopyIcon}
            label={copied ? t("common.copied") : t("common.copy")}
            onClick={() => {
              if (field.current !== null) {
                void copyFrom(field.current).then((isCopied) => {
                  if (isCopied) {
                    markCopied();
                  }
                });
              }
            }}
          />
        }
      />
    </Field>
  );
};

CopyableAddress.displayName = "CopyableAddress";

export { CopyableAddress };
