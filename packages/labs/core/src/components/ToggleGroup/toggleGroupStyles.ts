import { cva } from 'class-variance-authority';

const toggleGroupStyles = cva(
  'v-toggle-group inline-flex w-fit max-w-full items-center self-start data-[look=tools]:gap-0.5 data-[look=segmented]:relative data-[look=segmented]:isolate data-[look=segmented]:gap-0.5 data-[look=segmented]:overflow-x-auto data-[look=segmented]:rounded-[calc((var(--h)+var(--pad)*2)*var(--round))] data-[look=segmented]:bg-wash data-[look=segmented]:p-(--pad) data-[look=segmented]:[box-shadow:inset_0_0_0_1px_color-mix(in_oklab,var(--color-text)_6%,transparent)] data-[look=segmented]:[scrollbar-width:none] data-[look=segmented]:[--h:36px] data-[look=segmented]:[--px:16px] data-[look=segmented]:[--fs:14px] data-[look=segmented]:[--pad:3px] data-[look=segmented]:data-[size=sm]:[--h:28px] data-[look=segmented]:data-[size=sm]:[--px:12px] data-[look=segmented]:data-[size=sm]:[--fs:13px] data-[look=segmented]:data-[size=xs]:[--h:22px] data-[look=segmented]:data-[size=xs]:[--px:10px] data-[look=segmented]:data-[size=xs]:[--fs:12px] data-[look=segmented]:data-[size=xs]:[--pad:2px] data-[tone=card]:bg-[color-mix(in_oklab,var(--color-surface)_30%,transparent)] data-[tone=card]:[box-shadow:none] data-[look=segmented]:data-[tone=card]:[--h:32px] data-fill:flex data-fill:w-full data-fill:self-stretch [&[data-fill]>.v-btn]:flex-1 [&[data-fill]>.v-btn]:justify-center',
);

export { toggleGroupStyles };
