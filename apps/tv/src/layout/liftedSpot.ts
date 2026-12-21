import type { Spot } from '@ValenceTv/components/Flight/Flight.types';

/**
 * Where a view will be drawn once something around it is grown from its own middle, as focus lifts
 * a whole column and with it a face in that column.
 *
 * @param spot - Where the view is drawn now.
 * @param around - Where what grows is drawn now.
 * @param by - How much it grows.
 * @returns Where the view will be drawn once grown.
 */
const liftedSpot = (spot: Spot, around: Spot, by: number): Spot => {
  const middleX = around.x + around.width / 2;
  const middleY = around.y + around.height / 2;

  return {
    x: middleX + (spot.x - middleX) * by,
    y: middleY + (spot.y - middleY) * by,
    width: spot.width * by,
    height: spot.height * by,
  };
};

export { liftedSpot };
