import { Bin, LogOut } from '@keyline-icons/react';
import { useState } from 'react';
import { Demo, Row, Section } from '../lab/Demo';
import { AlertDialog } from '../ui/AlertDialog/AlertDialog';
import { Button } from '../ui/Button/Button';
import { Checkbox } from '../ui/Checkbox/Checkbox';

const DeleteDemo = () => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirm = () => {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setOpen(false);
    }, 1400);
  };
  return (
    <>
      <Button variant="error" icon={Bin} onClick={() => setOpen(true)}>Delete playlist</Button>
      <AlertDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete Late night drives?"
        detail="The playlist and its order go for good. The 42 songs in it stay in your library."
        confirmLabel="Delete playlist"
        destructive
        busy={busy}
        onConfirm={confirm}
      />
    </>
  );
};

const SignOutDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" icon={LogOut} onClick={() => setOpen(true)}>Sign out everywhere</Button>
      <AlertDialog
        open={open}
        onOpenChange={setOpen}
        title="Sign out of every device?"
        detail="The TV, both phones and the Mac will need your password again. This device stays signed in."
        confirmLabel="Sign out others"
        dismissLabel="Not now"
        onConfirm={() => setOpen(false)}
      >
        <Checkbox label="Also forget saved downloads" />
      </AlertDialog>
    </>
  );
};

const AlertDialogPage = () => (
  <>
    <Section title="AlertDialog" note="AlertDialog replaces ConfirmDialog on Base UI's AlertDialog, in the same double frame as Dialog but narrower. It asks before something that can't be undone and says plainly what will happen, rather than asking whether you're sure; the confirming button names the action. A destructive answer is red, so the button that can't be taken back never looks like the ones that can. Clicking outside never dismisses it, focus starts on the way out, and while the work runs it stays open and busy so nothing is confirmed twice. On a phone it sits at the bottom as a card rather than filling the screen.">
      <Demo title="Destructive, with busy"><Row><DeleteDemo /></Row></Demo>
      <Demo title="Not destructive, with something extra"><Row><SignOutDemo /></Row></Demo>
    </Section>
  </>
);
AlertDialogPage.displayName = 'AlertDialogPage';

export { AlertDialogPage };
