const STEP = 5;

const MINUTES = Array.from({ length: 60 / STEP }, (_, at) => at * STEP);

/**
 * What two wheels choosing a length of time hold, hours and minutes in fives, as the phone's own
 * timer chooses one, and how to keep any length within what they allow. It never comes to less than
 * five minutes or more than the most hours, so the minutes offer no 0 min beside 0 h, and nothing
 * past 0 min beside the most hours.
 *
 * @param minutes - The length now, in minutes.
 * @param mostHours - The longest it may be, in hours.
 * @returns The hours and the minutes past them now, the choices on each wheel, how far one step
 *   goes, and what to call to bring a length within bounds.
 */
const durationWheels = (minutes: number, mostHours: number) => {
  const hours = Math.floor(minutes / 60);

  return {
    hours,
    over: minutes % 60,
    step: STEP,
    hourChoices: Array.from({ length: mostHours + 1 }, (_, at) => at),
    minuteChoices:
      hours === 0
        ? MINUTES.filter((each) => each >= STEP)
        : hours === mostHours
          ? MINUTES.filter((each) => each === 0)
          : MINUTES,
    kept: (next: number) => Math.min(mostHours * 60, Math.max(STEP, next)),
  };
};

export { durationWheels };
