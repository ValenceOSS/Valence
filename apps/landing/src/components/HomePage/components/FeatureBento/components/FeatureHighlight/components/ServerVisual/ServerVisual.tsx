import { useEffect, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { MeterTile } from '@ValenceUI/MeterTile';

const TICK_MS = 1400;

/**
 * Moves a reading a little up or down, staying within its bounds.
 *
 * @param now - The reading now.
 * @param low - The lowest it may go.
 * @param high - The highest it may go.
 * @returns The next reading.
 */
const wander = (now: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, Math.round(now + (Math.random() - 0.5) * 8)));

/**
 * The server looking after itself, on the admin area's own tiles: how busy its processor is,
 * gently moving, and how full its disks are.
 */
const ServerVisual = () => {
  const isStill = useReducedMotionConfig() === true;
  const [cpu, setCpu] = useState(19);

  useEffect(() => {
    if (isStill) {
      return undefined;
    }

    const ticking = window.setInterval(() => {
      setCpu((now) => wander(now, 8, 42));
    }, TICK_MS);

    return () => {
      window.clearInterval(ticking);
    };
  }, [isStill]);

  return (
    <div className="flex w-72 flex-col gap-2">
      <MeterTile label="Processor" value={`${cpu.toString()}%`} fraction={cpu / 100} />
      <MeterTile label="Storage" value="6.8 TB" detail="of 15 TB" fraction={0.45} />
    </div>
  );
};

ServerVisual.displayName = 'ServerVisual';

export { ServerVisual };
