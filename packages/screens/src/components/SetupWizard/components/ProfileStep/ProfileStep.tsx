import { useQuery } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Drawer } from "@ValenceLabs/core/components/Drawer/Drawer";
import { List } from "@ValenceLabs/core/components/List/List";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { t } from "@ValenceI18n/t";
import { IdentityRows } from "@ValenceScreens/components/IdentityRows/IdentityRows";
import { LanguageRow } from "@ValenceScreens/components/LanguageRow/LanguageRow";
import { DeviceLookRows } from "@ValenceScreens/components/DeviceLookRows/DeviceLookRows";
import { ProfileStudio } from "@ValenceScreens/components/ProfileStudio/ProfileStudio";
import { useProfileStudio } from "@ValenceScreens/profiles/useProfileStudio";
import { SetupStepFrame } from "@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame";
import type { ProfileStepProps } from "@ValenceScreens/components/SetupWizard/components/ProfileStep/ProfileStep.types";

/**
 * The administrator's own profile, edited with the same rows their account offers: the name
 * everybody sees, their face and its colour, dressed up in the same profile editor the account opens
 * from the pencil on the face, the language they speak, and how Valence looks and
 * moves for them. Each is kept the moment it is changed, to the very profile the account section
 * edits later, so going on only moves to the next step.
 *
 * @param onContinue - Told to go on.
 */
const ProfileStep = ({ onContinue }: ProfileStepProps) => {
  const asked = useQuery(profileQueries.watching());
  const profile = asked.data ?? null;
  const studio = useProfileStudio(profile, () => {
    void asked.refetch();
  });

  return (
    <SetupStepFrame
      title={t("screens.setupWizard.profileStep.yourProfile")}
      lead={t("screens.setupWizard.profileStep.howYouAppearHere")}
      actions={
        <Button variant="primary" morph={false} disabled={asked.isPending} onClick={onContinue}>
          {t("common.continue")}
        </Button>
      }
    >
      {asked.isPending ? (
        <Spinner label={t("screens.setupWizard.profileStep.readingYourProfile")} />
      ) : (
        <Card padding="none">
          <List inset>
            <IdentityRows onCustomise={studio.customise} />
            <LanguageRow />
            <DeviceLookRows />
          </List>
        </Card>
      )}

      <Drawer
        open={studio.draft !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            studio.setDraft(null);
          }
        }}
        grabLabel={t("common.close")}
      >
        {studio.draft === null || profile === null ? null : (
          <ProfileStudio
            profile={profile}
            draft={studio.draft}
            onDraft={studio.setDraft}
            isChanged={studio.isChanged}
            isSaving={studio.isSaving}
            onSave={() => {
              void studio.save();
            }}
            onReset={studio.customise}
            onBack={() => {
              studio.setDraft(null);
            }}
          />
        )}
      </Drawer>
    </SetupStepFrame>
  );
};

ProfileStep.displayName = "ProfileStep";

export { ProfileStep };
