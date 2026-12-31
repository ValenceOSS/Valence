import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useChoosingAPin } from "@ValenceClient/profiles/useChoosingAPin";
import { ABottomSheet } from "@ValenceMobile/components/ABottomSheet/ABottomSheet";
import { APinEntry } from "@ValenceMobile/components/APinEntry/APinEntry";
import { Words } from "@ValenceMobile/components/Words/Words";
import type { APinSheetProps } from "@ValenceMobile/components/APinSheet/APinSheet.types";
import { t } from "@ValenceI18n/t";

const KEPT_FOR = 420;

const styles = StyleSheet.create({
  whole: { gap: 12, paddingBottom: 12 },
});

/**
 * A sheet that asks for a new PIN twice on the pad, as choosing one on the faces does, and keeps it
 * once both match, saying why it was refused where it was. A PIN kept swells its dots a moment
 * before the sheet goes. Each time it opens it starts afresh, and an answer that comes after it was
 * put away is ignored.
 *
 * @param isOpen - Whether it is showing.
 * @param title - What the PIN is for.
 * @param why - Why a PIN is being asked for, where it is not plain.
 * @param onClose - Told to put it away.
 * @param onSet - Keeps the PIN, saying why it was refused, or null where it was kept.
 */
const APinSheet = ({ isOpen, title, why, onClose, onSet }: APinSheetProps) => {
  const choosing = useChoosingAPin();
  const { reset: startChoosingAgain } = choosing;
  const [problem, setProblem] = useState<string | null>(null);
  const [isSetting, setIsSetting] = useState(false);
  const [isKept, setIsKept] = useState(false);
  const [refusals, setRefusals] = useState(0);
  const answering = useRef(0);
  const keeping = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isOpen) {
      return;
    }

    answering.current += 1;
    startChoosingAgain();
    setProblem(null);
    setIsSetting(false);
    setIsKept(false);
    setRefusals(0);
  }, [isOpen, startChoosingAgain]);

  useEffect(
    () => () => {
      if (keeping.current !== null) {
        clearTimeout(keeping.current);
      }
    },
    [],
  );

  const close = () => {
    if (keeping.current !== null) {
      clearTimeout(keeping.current);
      keeping.current = null;
    }

    choosing.reset();
    setProblem(null);
    setIsKept(false);
    onClose();
  };

  const set = (typed: string) => {
    const pin = choosing.full(typed);

    if (pin === null) {
      return;
    }

    setIsSetting(true);
    setProblem(null);

    const asked = answering.current;

    void onSet(pin).then((refused) => {
      if (asked !== answering.current) {
        return;
      }

      setIsSetting(false);

      if (refused !== null) {
        choosing.reset();
        setProblem(refused);
        setRefusals((made) => made + 1);

        return;
      }

      setIsKept(true);
      keeping.current = setTimeout(() => {
        keeping.current = null;
        close();
      }, KEPT_FOR);
    });
  };

  return (
    <ABottomSheet isOpen={isOpen} label={title} title={title} onClose={close}>
      <View style={styles.whole}>
        {why === undefined ? null : <Words tone="muted">{why}</Words>}

        <APinEntry
          label={
            choosing.isAgain
              ? t("screens.whoIsWatching.typeThePinAgain")
              : t("screens.whoIsWatching.newPin")
          }
          value={choosing.typed}
          onValueChange={(typed) => {
            setProblem(null);
            choosing.type(typed);
          }}
          onFull={set}
          error={
            problem ??
            (choosing.isMismatched ? t("screens.whoIsWatching.thosePinsDoNotMatch") : null)
          }
          wrongs={refusals + choosing.misses}
          isAccepted={isKept}
          isBusy={isSetting}
        />
      </View>
    </ABottomSheet>
  );
};

APinSheet.displayName = "APinSheet";

export { APinSheet };
