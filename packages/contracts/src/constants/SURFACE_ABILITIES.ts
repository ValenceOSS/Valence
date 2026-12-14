const SURFACE_ABILITIES = ['toggleActions'] as const;

type SurfaceAbility = (typeof SURFACE_ABILITIES)[number];

export type { SurfaceAbility };

export { SURFACE_ABILITIES };
