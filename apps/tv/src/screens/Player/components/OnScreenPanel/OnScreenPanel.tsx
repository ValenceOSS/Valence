import { useState } from "react";
import { MusicNote } from "@keyline-icons/react-native";
import { ActionRow } from "@ValenceTv/components/ActionRow/ActionRow";
import { CastPortrait } from "@ValenceTv/components/CastRow/components/CastPortrait/CastPortrait";
import { SidePanel } from "@ValenceTv/components/SidePanel/SidePanel";
import type { OnScreenPanelProps } from "@ValenceTv/screens/Player/components/OnScreenPanel/OnScreenPanel.types";
import { t } from "@ValenceI18n/t";

const FACE = { width: 64, height: 96 };

/**
 * Who was in the scene and which song was playing as the panel opened, down the right of the
 * picture. It stays as it was while the film plays on, so the remote is never left on a row that
 * has gone. A song the music library does not have closes the panel, since there is nowhere to go.
 *
 * @param now - Who and what is on as it opens.
 * @param onOpenPerson - Told whose page to open.
 * @param onOpenAlbum - Told which album to open.
 * @param onClose - Told to close it.
 */
const OnScreenPanel = ({ now, onOpenPerson, onOpenAlbum, onClose }: OnScreenPanelProps) => {
  const [{ people, song }] = useState(now);

  return (
    <SidePanel title={t("common.whosOnScreen")}>
      {song === null ? null : (
        <ActionRow
          label={song.title}
          note={song.artist}
          icon={MusicNote}
          hasPreferredFocus={people.length === 0}
          onPress={() => {
            if (song.track === null) {
              onClose();
            } else {
              onOpenAlbum(song.track.album.id);
            }
          }}
        />
      )}

      {people.map((person, at) => (
        <ActionRow
          key={person.personId}
          label={person.name}
          {...(person.role === "" ? {} : { note: person.role })}
          face={<CastPortrait imageUrl={person.imageUrl} size={FACE} />}
          hasPreferredFocus={at === 0}
          onPress={() => {
            onOpenPerson(person.personId);
          }}
        />
      ))}

      {people.length === 0 && song === null ? (
        <ActionRow
          label={t("common.close")}
          note={t("common.whosOnScreen.nobodyInThisScene")}
          hasPreferredFocus
          onPress={onClose}
        />
      ) : null}
    </SidePanel>
  );
};

OnScreenPanel.displayName = "OnScreenPanel";

export { OnScreenPanel };
