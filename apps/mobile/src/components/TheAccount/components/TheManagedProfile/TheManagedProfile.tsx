import { useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Bin, Crown, ImagePlus, Lock, ShieldCheck, Unlock } from "@keyline-icons/react-native";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { useManageProfiles } from "@ValenceClient/profiles/useManageProfiles";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { AFaceEditor } from "@ValenceMobile/components/AFaceEditor/AFaceEditor";
import type { AFaceChoice } from "@ValenceMobile/components/AFaceEditor/AFaceEditor.types";
import { AColourGroup } from "@ValenceMobile/components/AColourGroup/AColourGroup";
import { AGlassRing } from "@ValenceMobile/components/AGlassRing/AGlassRing";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { APinSheet } from "@ValenceMobile/components/APinSheet/APinSheet";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { Button } from "@ValenceMobile/components/Button/Button";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Words } from "@ValenceMobile/components/Words/Words";
import { sendAPhoto } from "@ValenceMobile/platform/sendAPhoto";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheManagedProfileProps } from "@ValenceMobile/components/TheAccount/components/TheManagedProfile/TheManagedProfile.types";
import { t } from "@ValenceI18n/t";
import { isColouredByItsPicture } from "@ValenceContracts/functions/isColouredByItsPicture";

const FACE = 120;

const styles = StyleSheet.create({
  head: { alignItems: "center", gap: 14 },
  row: { gap: 12, padding: 16 },
});

/**
 * One of the account's profiles, as its owner changes it: its picture, in the editor that changes
 * one's own, opened from the picture or the row under it, its photo sent first where it is one,
 * its name and its colour, each saved as it is changed; its PIN set, changed or taken off; and,
 * for any profile but the owner's, its parental controls, and making it the owner or removing it,
 * each asked about first, since neither is easily undone.
 *
 * @param profileId - The profile.
 * @param onGone - Told it was removed, to go back to the rest.
 * @param onOpen - Told to open one of its own parts, as its parental controls.
 */
const TheManagedProfile = ({ profileId, onGone, onOpen }: TheManagedProfileProps) => {
  const colours = useTheColours();
  const list = useQuery(profileQueries.list());
  const manage = useManageProfiles();
  const hasParentalControls = useServerHas("profiles.parentalControls") === true;
  const [colour, setColour] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [isLocking, setIsLocking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const naming = useRef<string | null>(null);
  const profile = list.data?.profiles.find((one) => one.id === profileId) ?? null;

  if (profile === null) {
    return list.isError ? (
      <Words tone="danger">{t("screens.householdProfiles.theProfilesCouldNotBeRead")}</Words>
    ) : (
      <ASpinner colour={colours.textMuted} />
    );
  }

  const act = async (change: Parameters<typeof manage>[0]): Promise<boolean> => {
    setProblem(null);

    const refused = await manage(change);

    if (refused !== null) {
      setProblem(refused);
    }

    return refused === null;
  };

  /**
   * Keeps the name typed, once somebody is done typing it, unless it is empty or unchanged.
   */
  const keepName = () => {
    const trimmed = (name ?? "").trim();

    if (name === null || trimmed === "" || trimmed === profile.name) {
      setName(null);

      return;
    }

    if (naming.current === trimmed) {
      return;
    }

    naming.current = trimmed;
    void act({
      path: `/${profile.id}`,
      method: "PATCH",
      body: { name: trimmed, colour: profile.colour },
    }).then(() => {
      naming.current = null;
      setName(null);
    });
  };

  /**
   * Keeps a picture and colour chosen in the editor, sending its photo first where it is one.
   *
   * @param choice - What was chosen in the editor.
   */
  const keepFace = async (choice: AFaceChoice) => {
    setProblem(null);

    if (choice.file !== null) {
      setPicked(choice.file);
      setIsSending(true);

      const turnedDown = await sendAPhoto(`/api/profiles/${profile.id}/photo`, choice.file);

      if (turnedDown !== null) {
        setIsSending(false);
        setPicked(null);
        setProblem(turnedDown);

        return;
      }
    }

    await act({
      path: `/${profile.id}`,
      method: "PATCH",
      body: { name: profile.name, colour: choice.colour, avatar: choice.avatar },
    });
    setIsSending(false);
    setPicked(null);
  };

  const unpin = () => {
    Alert.alert(
      t("screens.householdProfiles.removeNamesPin", { name: profile.name }),
      t(
        profile.isOwner
          ? "screens.householdProfiles.anybodyCanThenChooseTheOwner"
          : "screens.householdProfiles.anybodyCanThenChooseName",
        { name: profile.name },
      ),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("screens.householdProfiles.removeThePin"),
          style: "destructive",
          onPress: () => {
            void act({ path: `/${profile.id}/pin`, method: "PUT", body: { pin: null } });
          },
        },
      ],
    );
  };

  const handOver = () => {
    Alert.alert(
      t("screens.householdProfiles.makeNameTheOwner", { name: profile.name }),
      t(
        profile.hasPin
          ? "screens.householdProfiles.theOwnerCanChangeTheAccount"
          : "screens.householdProfiles.nameBecomesTheOwnerWithoutAPin",
        { name: profile.name },
      ),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("screens.householdProfiles.makeOwner"),
          onPress: () => {
            void act({ path: `/${profile.id}/owner`, method: "POST" });
          },
        },
      ],
    );
  };

  const remove = () => {
    Alert.alert(
      t("common.removeName", { name: profile.name }),
      t("screens.householdProfiles.everythingNameWatchedGoes", { name: profile.name }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.forget"),
          style: "destructive",
          onPress: () => {
            void act({ path: `/${profile.id}`, method: "DELETE" }).then((isGone) => {
              if (isGone) {
                onGone();
              }
            });
          },
        },
      ],
    );
  };

  return (
    <>
      <View style={styles.head}>
        <Button
          tone="bare"
          label={t("common.changePicture")}
          onPress={() => {
            setIsEditing(true);
          }}
        >
          <AGlassRing side={FACE}>
            <AFace profile={profile} picked={picked} side={FACE} isUnmarked isBare />
          </AGlassRing>
        </Button>
      </View>

      <AGroup>
        <AnAccountRow
          icon={ImagePlus}
          says={t("common.changePicture")}
          isBusy={isSending}
          onPress={() => {
            setIsEditing(true);
          }}
        />
      </AGroup>

      <AGroup title={t("common.name")}>
        <View style={styles.row}>
          <TextField
            label={t("common.name")}
            value={name ?? profile.name}
            onValueChange={setName}
            onSubmit={keepName}
            onLeave={keepName}
            placeholder={t("common.name")}
            isLabelHidden
          />
        </View>
      </AGroup>

      {isColouredByItsPicture(profile.avatar) ? null : (
        <AColourGroup
          value={colour ?? profile.colour}
          onChoose={(chosen) => {
            setColour(chosen);
            void act({
              path: `/${profile.id}`,
              method: "PATCH",
              body: { name: profile.name, colour: chosen },
            }).then(() => {
              setColour(null);
            });
          }}
        />
      )}

      <AGroup title={t("common.access")}>
        {profile.isOwner || !hasParentalControls ? null : (
          <AnAccountRow
            icon={ShieldCheck}
            says={t("screens.householdProfiles.parentalControls")}
            onPress={() => {
              onOpen("controls");
            }}
          />
        )}
        <AnAccountRow
          icon={Lock}
          says={
            profile.hasPin
              ? t("screens.householdProfiles.changeThePin")
              : t("screens.householdProfiles.setAPin")
          }
          onPress={() => {
            setIsLocking(true);
          }}
        />
        {profile.hasPin ? (
          <AnAccountRow
            icon={Unlock}
            says={t("screens.householdProfiles.removeThePin")}
            onPress={unpin}
          />
        ) : null}
      </AGroup>

      {profile.isOwner ? null : (
        <AGroup>
          {profile.isKids ? null : (
            <AnAccountRow
              icon={Crown}
              says={t("screens.householdProfiles.makeOwner")}
              onPress={handOver}
            />
          )}
          <AnAccountRow
            icon={Bin}
            says={t("common.forgetName", { name: profile.name })}
            isDestructive
            onPress={remove}
          />
        </AGroup>
      )}

      {problem === null ? null : <Words tone="danger">{problem}</Words>}

      <AFaceEditor
        key={isEditing ? "open" : "shut"}
        isOpen={isEditing}
        profile={profile}
        onClose={() => {
          setIsEditing(false);
        }}
        onUse={(choice) => {
          setIsEditing(false);
          void keepFace(choice);
        }}
      />

      <APinSheet
        isOpen={isLocking}
        title={t("screens.householdProfiles.pinForName", { name: profile.name })}
        onClose={() => {
          setIsLocking(false);
        }}
        onSet={(pin) => manage({ path: `/${profile.id}/pin`, method: "PUT", body: { pin } })}
      />
    </>
  );
};

TheManagedProfile.displayName = "TheManagedProfile";

export { TheManagedProfile };
