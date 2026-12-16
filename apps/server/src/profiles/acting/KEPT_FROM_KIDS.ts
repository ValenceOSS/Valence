const KEPT_FROM_KIDS: readonly { method: string; path: RegExp }[] = [
  { method: '*', path: /^\/api\/podcasts(\/.*)?$/u },
  { method: '*', path: /^\/api\/live(\/.*)?$/u },
];

export { KEPT_FROM_KIDS };
