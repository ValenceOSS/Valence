const SURFACE_LIMITS = {
  blocks: 400,
  depth: 6,
  textLength: 2000,
  labelLength: 120,
  payloadBytes: 4096,
  bytes: 256_000,
  soonestRedrawSeconds: 5,
  latestRedrawSeconds: 300,
} as const;

export { SURFACE_LIMITS };
