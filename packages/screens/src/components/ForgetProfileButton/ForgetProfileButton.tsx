import { useState } from "react";
import { Bin as BinIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { removeProfile } from "@ValenceClient/profiles/fetchProfiles";
import { t } from "@ValenceI18n/t";
import type { ForgetProfileButtonProps } from "@ValenceScreens/components/ForgetProfileButton/ForgetProfileButton.types";

/**
 * Takes somebody back off the account while it is being set up, from the end of their row, so a
 * name added by mistake can go again at once. The owner's own profile is never offered.
 *
 * @param profile - Whose row it ends.
 * @param onForgotten - Told once they are gone, so the list can be read again.
 */
const ForgetProfileButton = ({ profile, onForgotten }: ForgetProfileButtonProps) => {
  const [isForgetting, setIsForgetting] = useState(false);

  if (profile.isOwner) {
    return null;
  }

  return (
    <Button
      variant="ghost"
      size="xs"
      shape="pill"
      icon={BinIcon}
      loading={isForgetting}
      label={t("common.forgetName", { name: profile.name })}
      onClick={() => {
        setIsForgetting(true);
        void removeProfile(profile.id).then((isGone) => {
          setIsForgetting(false);

          if (!isGone) {
            failed(t("common.thoseChangesWereNotSaved"));

            return;
          }

          onForgotten();
        });
      }}
    />
  );
};

ForgetProfileButton.displayName = "ForgetProfileButton";

export { ForgetProfileButton };
