import { cva } from 'class-variance-authority';

const tooltipArrowStyles = cva(
  "absolute h-1.5 w-3 text-text transition-[left,top] duration-[0.2s,0.2s] ease-[var(--ease-out),var(--ease-out)] before:absolute before:inset-0 before:bg-current before:[clip-path:path('M0_0_Q3_0_4.6_2.4_L5.2_3.3_Q6_4.4_6.8_3.3_L7.4_2.4_Q9_0_12_0_Z')] before:content-[''] data-[side=top]:-bottom-1.5 data-[side=bottom]:-top-1.5 data-[side=bottom]:[rotate:180deg] data-[side=left]:[right:-9px] data-[side=left]:[rotate:-90deg] data-[side=inline-start]:[right:-9px] data-[side=inline-start]:[rotate:-90deg] data-[side=right]:[left:-9px] data-[side=right]:[rotate:90deg] data-[side=inline-end]:[left:-9px] data-[side=inline-end]:[rotate:90deg] rtl:data-[side=inline-start]:[right:auto] rtl:data-[side=inline-start]:[left:-9px] rtl:data-[side=inline-start]:[rotate:90deg] rtl:data-[side=inline-end]:[left:auto] rtl:data-[side=inline-end]:[right:-9px] rtl:data-[side=inline-end]:[rotate:-90deg]",
);

export { tooltipArrowStyles };
