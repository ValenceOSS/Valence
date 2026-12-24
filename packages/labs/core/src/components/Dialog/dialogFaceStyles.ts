import { cva } from 'class-variance-authority';

const dialogFaceStyles = cva(
  '[--band:80px] relative isolate flex min-h-0 flex-1 flex-col overflow-hidden rounded-(--r) bg-(--color-raised) after:pointer-events-none after:absolute after:inset-0 after:z-2 after:rounded-[inherit] after:[box-shadow:inset_0_0_0_1px_var(--color-border)] [@media(max-width:639px)]:rounded-none [.v-dialog[data-size=sheet]>&]:rounded-t-(--r) [.v-dialog[data-size=sheet]>&]:rounded-b-none [.v-dialog[data-size=full]>&]:rounded-none [.v-dialog[data-size=full]>&]:bg-transparent [.v-dialog[data-size=full]>&]:after:hidden',
);

export { dialogFaceStyles };
