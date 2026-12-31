import { ACarried } from "@ValenceMobile/components/ACarried/ACarried";
import { TheMark } from "@ValenceMobile/components/TheMark/TheMark";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import type { ACarriedMarkProps } from "@ValenceMobile/components/ACarriedMark/ACarriedMark.types";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";

/**
 * The server's mark where a screen shows it, carried there from wherever the screen before had it,
 * so from opening the app to choosing a server, a face and a password and on into the library it
 * reads as one mark moving.
 *
 * @param high - How tall it is on a phone, a step taller on a tablet as the words around it are.
 * @param isWaiting - Whether it may not come here yet, for a screen still hidden behind something
 *   else, which keeps it where it was until then.
 */
const ACarriedMark = ({ high = 28, isWaiting = false }: ACarriedMarkProps) => {
  const larger = useHowLargeToDraw();

  return (
    <ACarried tag={MARK_TAG} isReady={!isWaiting} draws={() => <TheMark high={high * larger} />} />
  );
};

ACarriedMark.displayName = "ACarriedMark";

export { ACarriedMark };
