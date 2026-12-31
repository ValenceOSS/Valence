import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { createPlaylist, updatePlaylist } from "@ValenceClient/music/fetchPlaylists";
import { ASheet } from "@ValenceMobile/components/ASheet/ASheet";
import { Button } from "@ValenceMobile/components/Button/Button";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Toggle } from "@ValenceMobile/components/Toggle/Toggle";
import { Words } from "@ValenceMobile/components/Words/Words";
import type { APlaylistDetailsProps } from "@ValenceMobile/components/APlaylistDetails/APlaylistDetails.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  ordered: { alignItems: "center", flexDirection: "row", gap: 12 },
  orderedWords: { flex: 1, gap: 2 },
});

/**
 * What a playlist is called, what it is for, and whether its order matters, in the phone's own
 * sheet — asked when one is made and changed when it is edited, as the web's playlist dialog asks.
 *
 * @param isOpen - Whether the sheet is up.
 * @param editing - The playlist being changed, or nothing for a new one.
 * @param onClose - Told the sheet was put away without saving.
 * @param onDone - Told which playlist was made or saved.
 */
const APlaylistDetails = ({ isOpen, editing, onClose, onDone }: APlaylistDetailsProps) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isOrdered, setIsOrdered] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setName(editing?.name ?? "");
    setDescription(editing?.description ?? "");
    setIsOrdered(editing?.isOrdered ?? false);
    setProblem(null);
  }, [isOpen, editing]);

  const save = async () => {
    const called = name.trim();

    if (called === "") {
      setProblem(t("common.aPlaylistNeedsAName"));

      return;
    }

    setIsSaving(true);

    const said = description.trim();

    if (editing === null) {
      const made = await createPlaylist({
        name: called,
        ...(said === "" ? {} : { description: said }),
        isOrdered,
      });

      setIsSaving(false);

      if (made === null) {
        setProblem(t("common.thatPlaylistCouldNotBeMade"));

        return;
      }

      onDone(made.id);

      return;
    }

    const isSaved = await updatePlaylist(editing.id, {
      name: called,
      description: said === "" ? null : said,
      isOrdered,
    });

    setIsSaving(false);

    if (!isSaved) {
      setProblem(t("common.thatCouldNotBeSaved"));

      return;
    }

    onDone(editing.id);
  };

  return (
    <ASheet
      isOpen={isOpen}
      title={editing === null ? t("common.newPlaylist") : t("common.editPlaylist")}
      closeLabel={t("common.cancel")}
      onClose={onClose}
    >
      <TextField
        label={t("common.name")}
        value={name}
        onValueChange={setName}
        placeholder={t("common.name")}
      />
      <TextField
        label={t("common.description")}
        value={description}
        onValueChange={setDescription}
        placeholder={t("common.description")}
      />

      {editing?.isSmart === true ? null : (
        <View style={styles.ordered}>
          <View style={styles.orderedWords}>
            <Words>{t("common.theOrderMatters")}</Words>
            <Words size="small" tone="muted">
              {t("common.forChaptersASeriesInRelease")}
            </Words>
          </View>
          <Toggle label={t("common.theOrderMatters")} isOn={isOrdered} onToggle={setIsOrdered} />
        </View>
      )}

      {problem === null ? null : <Words tone="danger">{problem}</Words>}

      <Button
        isBusy={isSaving}
        onPress={() => {
          void save();
        }}
      >
        {editing === null ? t("common.create") : t("common.save")}
      </Button>
    </ASheet>
  );
};

APlaylistDetails.displayName = "APlaylistDetails";

export { APlaylistDetails };
