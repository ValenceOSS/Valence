import type { ProfileControls } from '@ValenceContracts/schemas/ProfileControls';

const NO_PROFILE_CONTROLS = {
  isKids: false,
  mayRequest: true,
  hidesExplicitMusic: false,
  mayJoinParties: true,
  mayChangeSettings: true,
} as const satisfies ProfileControls;

export { NO_PROFILE_CONTROLS };
