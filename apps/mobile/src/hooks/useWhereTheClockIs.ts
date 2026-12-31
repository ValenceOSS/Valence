import { useEffect, useState } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsInTheForeground } from "@ValenceMobile/hooks/useIsInTheForeground";
import { theTopRow } from "@ValenceMobile/platform/theTopRow";

const CLOCK_TAKES = 140;

/**
 * How far in from the right the status reaches along the top of a folding phone, which keeps its
 * clock at the right of that row whichever way it is held and leaves the rest of it free, where
 * every other phone puts its clock at the left. The phone sets that corner aside, the whole height
 * of the row, with the camera inside it where there is one, and that corner is believed, since it
 * already leaves room around the clock; a camera set aside on its own, which shows nothing until it
 * is used, is not. Anything in the row that starts left of the middle, such as the island of a phone
 * that does not fold, means the clock is at the left, whatever the phone says of a hinge. Where
 * nothing is set aside, the clock is taken to reach as far as it usually does, and held so it shows
 * no status along the top, there is no row to share. The phone is asked again whenever the window
 * changes, as it does when the phone is folded or unfolded, and once the app is in front, since a
 * phone asked while the app is still opening cannot always say.
 *
 * @returns How far in from the right the status reaches, or nothing on a phone that keeps its
 *   clock at the left, that sets aside something in the left half of the row, or that shows no
 *   status.
 */
const useWhereTheClockIs = (): number | null => {
  const { width, height } = useWindowDimensions();
  const room = useSafeAreaInsets();
  const isInFront = useIsInTheForeground();
  const [row, setRow] = useState<Awaited<ReturnType<typeof theTopRow>> | null>(null);

  useEffect(() => {
    if (!isInFront) {
      return undefined;
    }

    let isStill = true;

    void theTopRow().then((read) => {
      if (isStill) {
        setRow(read);
      }
    });

    return () => {
      isStill = false;
    };
  }, [width, height, isInFront, room.top]);

  if (row === null || !row.hasAHinge || room.top === 0) {
    return null;
  }

  const inTheRow = row.cameras.filter(
    (setAside) => setAside.y <= 0 && setAside.y + setAside.height >= room.top,
  );

  if (inTheRow.some((setAside) => setAside.x < width / 2)) {
    return null;
  }

  return inTheRow.length === 0
    ? CLOCK_TAKES
    : Math.max(...inTheRow.map((setAside) => width - setAside.x));
};

export { useWhereTheClockIs };
