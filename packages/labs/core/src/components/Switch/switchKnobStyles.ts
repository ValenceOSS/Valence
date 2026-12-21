import { cva } from 'class-variance-authority';

const switchKnobStyles = cva(
  [
    'v-switch-knob [corner-shape:round] block h-(--kh) w-(--kw) origin-left rounded-[999px] bg-(--knob-off) [box-shadow:var(--switch-knob-shadow)] [translate:0]',
    'transition-[translate,background-color] duration-[0.32s,0.2s] ease-[cubic-bezier(0.23,1,0.32,1),ease]',
    'data-checked:origin-right data-checked:bg-(--knob-on) data-checked:[translate:calc(var(--w)-var(--kw)-var(--pad)*2)_0]',
    'data-[moved=a]:animate-[v-switch-stretch-a_0.32s_cubic-bezier(0.23,1,0.32,1)] data-[moved=b]:animate-[v-switch-stretch-b_0.32s_cubic-bezier(0.23,1,0.32,1)]',
    'motion-reduce:transition-[background-color] motion-reduce:duration-200 motion-reduce:ease-[ease] motion-reduce:data-moved:animate-none',
  ].join(' '),
);

export { switchKnobStyles };
