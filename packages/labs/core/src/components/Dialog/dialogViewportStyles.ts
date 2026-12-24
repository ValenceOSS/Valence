import { cva } from 'class-variance-authority';

const dialogViewportStyles = cva(
  'fixed inset-0 z-50 grid place-items-center [overflow:clip] p-4 data-[size=full]:p-0 data-[size=sheet]:[place-items:end_stretch] data-[size=sheet]:[grid-template-rows:minmax(0,1fr)] data-[size=sheet]:px-2 data-[size=sheet]:pt-3 data-[size=sheet]:pb-0 sm:data-[size=sheet]:px-6 sm:data-[size=sheet]:pt-[clamp(2.5rem,7vh,5rem)] data-instant:[place-items:start_center] data-instant:pt-[12vh] [@media(max-width:639px)]:[place-items:end_stretch] [@media(max-width:639px)]:p-0 [@media(max-width:639px)]:data-instant:pt-0 [&&[data-contained]]:absolute [&&[data-contained]]:z-40 [&&[data-contained]]:flex [&&[data-contained]]:items-center [&&[data-contained]]:justify-center [&&[data-contained]]:p-6',
);

export { dialogViewportStyles };
