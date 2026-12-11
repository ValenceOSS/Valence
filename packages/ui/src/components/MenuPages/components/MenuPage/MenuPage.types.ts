import type { ComponentProps, ReactNode } from 'react';
import type { motion } from 'motion/react';

type MenuPageProps = {
  direction: 1 | -1;
  children: ReactNode;
  ref?: ComponentProps<typeof motion.div>['ref'];
};

export type { MenuPageProps };
