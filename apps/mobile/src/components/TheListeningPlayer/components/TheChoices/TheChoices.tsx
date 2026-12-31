import { StyleSheet, View } from "react-native";
import { chooseListening } from "@ValenceClient/books/chooseListening";
import { listeningChoices } from "@ValenceClient/books/listeningChoices";
import { ASheet } from "@ValenceMobile/components/ASheet/ASheet";
import { ASheetChoice } from "@ValenceMobile/components/ASheetChoice/ASheetChoice";
import { useTheBook } from "@ValenceMobile/hooks/useTheBook";
import { TheChapterLines } from "@ValenceMobile/components/TheListeningPlayer/components/TheChapterLines/TheChapterLines";
import type { ListeningPanel } from "@ValenceClient/books/listeningChoices";
import type { TheChoicesProps } from "@ValenceMobile/components/TheListeningPlayer/components/TheChoices/TheChoices.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  choices: { gap: 4 },
});

const TITLES: Record<ListeningPanel, string> = {
  speed: t("common.speed"),
  sleep: t("common.sleepTimer"),
  chapters: t("common.chapters"),
};

/**
 * One of the audiobook player's lists, in a sheet — how fast it plays or when a sleep timer stops
 * it, the one chosen now lit and ticked, as every sheet of choices draws them, or every chapter,
 * drawn as the list beside a player held wide draws them. Choosing one does it and puts the sheet
 * away.
 *
 * @param panel - Which list is out, or nothing while none is.
 * @param onClose - Told to put it away.
 */
const TheChoices = ({ panel, onClose }: TheChoicesProps) => {
  const { player, state } = useTheBook();

  return (
    <ASheet isOpen={panel !== null} title={panel === null ? "" : TITLES[panel]} onClose={onClose}>
      {panel === null ? null : (
        <View style={panel === "chapters" ? null : styles.choices}>
          {panel === "chapters" ? (
            <TheChapterLines onChosen={onClose} />
          ) : (
            listeningChoices(panel, state).map((choice) => (
              <ASheetChoice
                key={choice.id}
                label={choice.label}
                detail={choice.detail}
                isChosen={choice.isCurrent}
                onPress={() => {
                  chooseListening(player, panel, choice.id);
                  onClose();
                }}
              />
            ))
          )}
        </View>
      )}
    </ASheet>
  );
};

TheChoices.displayName = "TheChoices";

export { TheChoices };
