import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { FaceEditor } from "@ValenceScreens/components/FaceEditor/FaceEditor";
import { useKeepFace } from "@ValenceScreens/profiles/useKeepFace";
import type { KeptFaceEditorProps } from "@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor.types";

/**
 * The picture editor for the profile watching, keeping the face the moment it is used and saying so
 * where it could not be kept.
 *
 * @param profile - The profile watching.
 * @param isOpen - Whether the editor is open.
 * @param onClose - Told to close it.
 * @param onSending - Told the photograph being sent while it is, and nothing once it has been.
 * @param onKept - Told when the face was kept.
 */
const KeptFaceEditor = ({ profile, isOpen, onClose, onSending, onKept }: KeptFaceEditorProps) => {
  const keepFace = useKeepFace();

  return (
    <FaceEditor
      isOpen={isOpen}
      onClose={onClose}
      profile={profile}
      start={{
        avatar: profile.avatar,
        photo: null,
        colour: profile.colour,
      }}
      onUse={(choice) => {
        onClose();
        onSending(choice.photo);

        void keepFace(profile.id, choice).then((refused) => {
          onSending(null);

          if (refused === null) {
            onKept?.();
          } else {
            failed(refused);
          }
        });
      }}
    />
  );
};

KeptFaceEditor.displayName = "KeptFaceEditor";

export { KeptFaceEditor };
