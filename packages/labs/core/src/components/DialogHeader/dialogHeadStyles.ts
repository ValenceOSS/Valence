import { cva } from 'class-variance-authority';

const dialogHeadStyles = cva(
  'v-dialog-head flex shrink-0 flex-col justify-center gap-4 min-h-(--band) [padding:14px_24px] [border-block-end:1px_solid_var(--color-border)] bg-(--color-panel-card) data-compact:gap-1 data-compact:[padding:10px_20px] has-[>.v-tab-list[data-look=underline]]:[padding-block-end:0] [&>.v-tab-list[data-look=underline]]:[box-shadow:none]! [.v-dialog[data-size=cover]_&]:items-center [.v-dialog[data-size=cover]_&]:min-h-0 [.v-dialog[data-size=cover]_&]:[margin-block-start:-28px] [.v-dialog[data-size=cover]_&]:relative [.v-dialog[data-size=cover]_&]:z-1 [.v-dialog[data-size=cover]_&]:[padding:0_28px_4px] [.v-dialog[data-size=cover]_&]:[border:0] [.v-dialog[data-size=cover]_&]:[background:none] [.v-dialog[data-size=cover]_&]:text-center [.v-drawer_&&]:pt-[22px]',
);

export { dialogHeadStyles };
