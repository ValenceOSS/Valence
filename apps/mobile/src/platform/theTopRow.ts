import { requireOptionalNativeModule } from 'expo';

type AFrame = { x: number; y: number; width: number; height: number };

type ATopRow = { hasAHinge: boolean; cameras: AFrame[] };

type NativeTopRow = {
  theTopRow?: () => Promise<ATopRow>;
};

/**
 * What the phone keeps along the top of its screen: whether it folds, which a folding phone says
 * through its hinge whichever way it is held, and where in the window its cameras sit, even
 * while they are off.
 *
 * @returns Whether it folds and its cameras' frames, or that it does not and has none where this
 *   phone cannot say.
 */
const theTopRow = async (): Promise<ATopRow> => {
  const reading = requireOptionalNativeModule<NativeTopRow>('ValenceSideStrip')?.theTopRow;

  return reading === undefined ? { hasAHinge: false, cameras: [] } : reading();
};

export { theTopRow };
