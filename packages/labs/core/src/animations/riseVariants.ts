const riseVariants = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0 },
  gone: { opacity: 0, y: -18 },
} as const;

export { riseVariants };
