import { say } from '@ValenceI18n/say';

/** A runtime written as a clock, such as `2:49:03`, said in hours and minutes, or as written where it is not a clock. */
const runtimeText = (runtime: string): string => {
  const read = /^(\d+):(\d{2}):\d{2}$/u.exec(runtime);
  if (read === null) return runtime;
  const [, hours = '0', minutes = '0'] = read;
  return say('common.hoursHMinutesM', { hours: Number(hours), minutes: Number(minutes) });
};

export { runtimeText };
