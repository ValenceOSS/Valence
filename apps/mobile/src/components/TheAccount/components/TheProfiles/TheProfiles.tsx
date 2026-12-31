import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Plus, UserPlus } from "@keyline-icons/react-native";
import { MOST_PROFILES } from "@ValenceContracts/constants/MOST_PROFILES";
import { colourOfTheNextProfile } from "@ValenceContracts/functions/colourOfTheNextProfile";
import { addProfile } from "@ValenceClient/profiles/addProfile";
import { useManageProfiles } from "@ValenceClient/profiles/useManageProfiles";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { ABottomSheet } from "@ValenceMobile/components/ABottomSheet/ABottomSheet";
import { whenNoSheetIsLeaving } from "@ValenceMobile/components/ABottomSheet/whenNoSheetIsLeaving";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { Button } from "@ValenceMobile/components/Button/Button";
import { SegmentedRow } from "@ValenceMobile/components/SegmentedRow/SegmentedRow";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Words } from "@ValenceMobile/components/Words/Words";
import { AProfileRow } from "@ValenceMobile/components/TheAccount/components/TheProfiles/components/AProfileRow/AProfileRow";
import { useOwnersPinFirst } from "@ValenceMobile/components/TheAccount/useOwnersPinFirst";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheProfilesProps } from "@ValenceMobile/components/TheAccount/components/TheProfiles/TheProfiles.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  adding: { gap: 12, paddingBottom: 12 },
  full: { paddingHorizontal: 16, paddingVertical: 14 },
});

/**
 * The account's profiles, for its owner: each one, opened to change it, and a way to add another
 * until the account is full. A child's profile is added only once the owner's own profile has a
 * PIN, asking the owner to choose one first where it has none, since a limit a child can undo by
 * choosing the owner's profile is no limit, and putting the PIN sheet away adds nobody.
 *
 * @param onOpen - Told which profile to open.
 */
const TheProfiles = ({ onOpen }: TheProfilesProps) => {
  const colours = useTheColours();
  const list = useQuery(profileQueries.list());
  const manage = useManageProfiles();
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [isKids, setIsKids] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { first, sheet } = useOwnersPinFirst();

  if (list.data === undefined) {
    return list.isError ? (
      <Words tone="danger">{t("screens.householdProfiles.theProfilesCouldNotBeRead")}</Words>
    ) : (
      <ASpinner colour={colours.textMuted} />
    );
  }

  const { profiles } = list.data;

  const close = () => {
    setIsAdding(false);
    setName("");
    setIsKids(false);
    setProblem(null);
  };

  /**
   * Adds the profile, making it a child's where it is to be one, and says why where either was
   * refused: in the sheet, brought back where it was put away for the PIN, where nothing was added,
   * and in a note where the profile was added but could not be made a child's.
   *
   * @param wanted - What to call it.
   * @param isAChild - Whether it is a child's.
   */
  const create = async (wanted: string, isAChild: boolean) => {
    setIsSending(true);
    setProblem(null);

    const made = await addProfile({
      name: wanted,
      colour: colourOfTheNextProfile(profiles.length),
    });

    if ("refused" in made) {
      setIsSending(false);
      setProblem(made.refused);
      void whenNoSheetIsLeaving().then(() => {
        setIsAdding(true);
      });

      return;
    }

    const refused = isAChild
      ? await manage({
          path: `/${made.added.id}/controls`,
          method: "PATCH",
          body: { isKids: true },
        })
      : null;

    setIsSending(false);
    close();
    await list.refetch();

    if (refused !== null) {
      void whenNoSheetIsLeaving().then(() => {
        Alert.alert(refused);
      });
    }
  };

  const add = () => {
    const wanted = name.trim();

    if (wanted === "" || isSending) {
      return;
    }

    if (!isKids) {
      void create(wanted, false);

      return;
    }

    first(
      () => create(wanted, true),
      () => {
        setIsAdding(false);
      },
    );
  };

  return (
    <>
      <AGroup title={t("common.profiles")}>
        {profiles.map((profile) => (
          <AProfileRow
            key={profile.id}
            profile={profile}
            onPress={() => {
              onOpen(profile.id);
            }}
          />
        ))}
      </AGroup>

      <AGroup>
        {profiles.length >= MOST_PROFILES ? (
          <View style={styles.full}>
            <Words tone="muted">{t("screens.householdProfiles.anAccountHoldsSixProfiles")}</Words>
          </View>
        ) : (
          <AnAccountRow
            icon={UserPlus}
            says={t("screens.setupWizard.householdStep.addSomebody")}
            onPress={() => {
              setIsAdding(true);
            }}
          />
        )}
      </AGroup>

      <ABottomSheet
        isOpen={isAdding}
        label={t("screens.setupWizard.householdStep.addSomebody")}
        title={t("screens.setupWizard.householdStep.addSomebody")}
        onClose={close}
      >
        <View style={styles.adding}>
          <TextField
            label={t("common.name")}
            value={name}
            onValueChange={setName}
            placeholder={t("common.name")}
            onSubmit={add}
            hasFocusOnMount
            isLabelHidden
          />

          <SegmentedRow
            label={t("screens.householdProfiles.ageGroup")}
            items={[
              { id: "adult", label: t("screens.householdProfiles.adult") },
              { id: "child", label: t("screens.householdProfiles.child") },
            ]}
            value={isKids ? "child" : "adult"}
            onSelect={(id) => {
              setIsKids(id === "child");
            }}
            fills
          />

          {problem === null ? null : <Words tone="danger">{problem}</Words>}

          <Button
            tone="bold"
            icon={Plus}
            isBusy={isSending}
            isDisabled={name.trim() === ""}
            onPress={add}
          >
            {t("common.add")}
          </Button>
        </View>
      </ABottomSheet>

      {sheet}
    </>
  );
};

TheProfiles.displayName = "TheProfiles";

export { TheProfiles };
