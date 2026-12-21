import { cva } from 'class-variance-authority';

const dialogFootStyles = cva(
  'v-dialog-foot flex shrink-0 items-center justify-end gap-2 min-h-(--band) [padding:14px_24px] [border-block-start:1px_solid_var(--color-border)] bg-(--color-panel-card) [&>.v-btn]:min-w-24 [@media(max-width:639px)]:flex-col-reverse [@media(max-width:639px)]:items-stretch [.v-dialog[data-size=cover]_&]:flex-col-reverse [.v-dialog[data-size=cover]_&]:items-stretch [.v-dialog[data-size=cover]_&]:gap-2 [.v-dialog[data-size=cover]_&]:min-h-0 [.v-dialog[data-size=cover]_&]:[padding:24px_28px_28px] [.v-dialog[data-size=cover]_&]:[border:0] [.v-dialog[data-size=cover]_&]:[background:none] [.v-dialog[data-size=cover]_&_.v-btn]:w-full [.v-dialog[data-size=cover]_&_.v-btn]:h-11',
);

export { dialogFootStyles };
