import type { ComponentProps, ReactNode } from 'react';
import type { motion } from 'motion/react';

type EasedSwapFaceProps = {
  children: ReactNode;
  ref?: ComponentProps<typeof motion.div>['ref'];
};

export type { EasedSwapFaceProps };
