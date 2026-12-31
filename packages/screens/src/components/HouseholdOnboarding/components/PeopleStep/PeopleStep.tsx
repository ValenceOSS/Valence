import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { changeProfiles } from "@ValenceClient/profiles/changeProfiles";
import { ProfileRoster } from "@ValenceScreens/components/ProfileRoster/ProfileRoster";
import { ForgetProfileButton } from "@ValenceScreens/components/ForgetProfileButton/ForgetProfileButton";
import type { ProfileColour } from "@ValenceContracts/schemas/ViewerProfile";
import type { PeopleStepProps } from "@ValenceScreens/components/HouseholdOnboarding/components/PeopleStep/PeopleStep.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks who else watches on this account while it is being set up, so each of them gets a profile
 * of their own from the start, and anybody added by mistake can be taken off again.
 *
 * @param onDone - Told once the household has who it needs.
 */
const PeopleStep = ({ onDone }: PeopleStepProps) => {
  const cache = useQueryClient();
  const list = useQuery(profileQueries.list());
  const [problem, setProblem] = useState<string | null>(null);

  const profiles = list.data?.profiles ?? [];

  const add = async (name: string, colour: ProfileColour) => {
    const refused = await changeProfiles({ path: "", method: "POST", body: { name, colour } });

    setProblem(refused);

    if (refused !== null) {
      return false;
    }

    await cache.invalidateQueries({ queryKey: profileQueries.key });

    return true;
  };

  return (
    <div className="flex flex-col gap-5">
      <ProfileRoster
        profiles={profiles}
        menuFor={(profile) => (
          <ForgetProfileButton
            profile={profile}
            onForgotten={() => {
              void cache.invalidateQueries({ queryKey: profileQueries.key });
            }}
          />
        )}
        onAdd={add}
      />

      {problem === null ? null : (
        <p role="alert" className="text-sm font-medium text-error-ink">
          {problem}
        </p>
      )}

      <Button
        variant="primary"
        size="lg"
        shape="pill"
        morph={false}
        className="self-start"
        disabled={!list.isSuccess}
        onClick={onDone}
      >
        {profiles.length > 1 ? t("common.continue") : t("common.notNow")}
      </Button>
    </div>
  );
};

PeopleStep.displayName = "PeopleStep";

export { PeopleStep };
