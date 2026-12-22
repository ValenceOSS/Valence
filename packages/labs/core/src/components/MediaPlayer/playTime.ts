/**
 * A position in something playing, as a clock reads it: minutes and seconds, with hours in front
 * once it passes an hour.
 *
 * @param seconds - The position, in seconds.
 * @returns The time, such as 4:05 or 1:02:03.
 */
const playTime = (seconds: number): string => {
  const whole = Math.max(Math.floor(Number.isFinite(seconds) ? seconds : 0), 0);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = (whole % 60).toString().padStart(2, '0');

  return hours > 0
    ? `${hours.toString()}:${minutes.toString().padStart(2, '0')}:${rest}`
    : `${minutes.toString()}:${rest}`;
};

export { playTime };
