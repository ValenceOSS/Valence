import type { ProfileControls } from '@ValenceContracts/schemas/ProfileControls';

const KIDS_CONTROLS = {
  isKids: true,
  mayRequest: false,
  hidesExplicitMusic: true,
  mayJoinParties: false,
  mayChangeSettings: false,
} as const satisfies ProfileControls;

export { KIDS_CONTROLS };
