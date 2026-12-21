import { LinearTransition } from 'react-native-reanimated';
import { SWEEPING } from '@ValenceMobile/carrying/SWEEPING';

const STEP_MOVES = LinearTransition.springify()
  .stiffness(SWEEPING.stiffness)
  .damping(SWEEPING.damping)
  .mass(SWEEPING.mass);

export { STEP_MOVES };
