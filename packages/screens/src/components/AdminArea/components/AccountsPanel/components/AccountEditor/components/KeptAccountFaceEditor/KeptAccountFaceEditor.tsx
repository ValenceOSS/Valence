import { notify } from "@ValenceUI/notify";
import { setAccountAvatar, setAccountPhoto } from "@ValenceClient/admin/fetchAccounts";
import { FaceEditor } from "@ValenceScreens/components/FaceEditor/FaceEditor";
import { accountAvatarUrl } from "@ValenceContracts/schemas/Household";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import type { FaceChoice } from "@ValenceScreens/components/FaceEditor/FaceEditor.types";
import type { KeptAccountFaceEditorProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/KeptAccountFaceEditor/KeptAccountFaceEditor.types";

/**
 * The picture editor somebody uses for their own profile, opened by an administrator on another
 * account's face and keeping it the moment it is used, saying while it is on its way and where it
 * could not be kept.
 *
 * @param account - The account.
 * @param isOpen - Whether the editor is open.
 * @param onClose - Told to close it.
 * @param onSending - Told when a face starts on its way and when it has arrived or been refused.
 * @param onKept - Told when the face was kept.
 */
const KeptAccountFaceEditor = ({
  account,
  isOpen,
  onClose,
  onSending,
  onKept,
}: KeptAccountFaceEditorProps) => {
  const { face } = account;
  const avatar = face?.avatar ?? { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED };
  const updatedAt = face?.updatedAt ?? account.createdAt;

  const keep = async (choice: FaceChoice) => {
    onSending(true);

    const refusedPhoto =
      choice.photo === null
        ? null
        : await setAccountPhoto(
            account.id,
            choice.photo,
            choice.avatar.kind === "photo" ? choice.avatar.frame : null,
          );
    const refused =
      refusedPhoto ??
      (await setAccountAvatar(account.id, { avatar: choice.avatar, colour: choice.colour }));

    onSending(false);

    if (refused === null) {
      onKept();
    } else {
      notify.failed(refused.message);
    }
  };

  return (
    <FaceEditor
      isOpen={isOpen}
      onClose={onClose}
      profile={{
        id: account.id,
        name: account.name,
        avatar,
        updatedAt,
        pictureUrl: accountAvatarUrl(account.id, { updatedAt }),
      }}
      start={{ avatar, photo: null, colour: face?.colour ?? PROFILE_COLOURS[0] }}
      onUse={(choice) => {
        onClose();
        void keep(choice);
      }}
    />
  );
};

KeptAccountFaceEditor.displayName = "KeptAccountFaceEditor";

export { KeptAccountFaceEditor };
