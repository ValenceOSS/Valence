type FakeProgramme = { title: string; description: string };

const SCHEDULES: Record<string, readonly FakeProgramme[]> = {
  News: [
    { title: 'The Briefing', description: 'The headlines, with weather and travel.' },
    { title: 'Business Hour', description: 'Markets, money and the day’s company news.' },
    { title: 'World Desk', description: 'Reports from correspondents around the world.' },
    { title: 'News in Depth', description: 'The day’s main stories, at length.' },
  ],
  Sport: [
    { title: 'Sports Desk', description: 'Results, reaction and what’s coming up.' },
    { title: 'Five-a-Side Weekly', description: 'Goals and highlights from the amateur leagues.' },
    { title: 'Racing Roundup', description: 'The week on the track, race by race.' },
  ],
  Entertainment: [
    { title: 'Kitchen Duel', description: 'Two home cooks, one hour, one winner.' },
    { title: 'Quiz Night', description: 'Four teams take on the general knowledge rounds.' },
    { title: 'Weekend Live', description: 'Guests, music and games from the studio.' },
  ],
  Kids: [
    { title: 'Paint Pals', description: 'Pip and Moss turn a rainy day into a gallery.' },
    { title: 'Robot Garden', description: 'Bolt learns why the tomatoes need the sun.' },
    { title: 'Story Time', description: 'A bedtime story, read aloud.' },
  ],
  Films: [
    { title: 'Afternoon Matinee', description: 'A classic from the archive.' },
    { title: 'The Late Film', description: 'A thriller to stay up for.' },
  ],
  Music: [
    { title: 'Chart Countdown', description: 'This week’s top forty, video by video.' },
    { title: 'Live Sessions', description: 'A set recorded in the studio.' },
  ],
  Documentaries: [
    { title: 'Rivers of the North', description: 'Following one river from the hills to the sea.' },
    { title: 'Clockwork Cities', description: 'How a city keeps running through the night.' },
    { title: 'Night Skies', description: 'What to look for above you this month.' },
  ],
  Adult: [
    { title: 'Late Lounge', description: 'After-hours programming.' },
    { title: 'After Dark', description: 'After-hours programming.' },
  ],
};

const ANYTHING: readonly FakeProgramme[] = [
  { title: 'Feature Presentation', description: 'Tonight’s main programme.' },
];

/**
 * What the stand-in provider says is on a channel in a given hour: a made-up programme from a
 * short schedule for the channel's kind, read from its name, such as "UK News 1", turning over
 * each hour. The guide and the archive both read it, so they agree on what was on.
 *
 * @param channelName - The channel's name.
 * @param hour - Which hour, counted from the start of 1970.
 * @returns The programme.
 */
const fakeProgrammeAt = (channelName: string, hour: number): FakeProgramme => {
  const kind = Object.keys(SCHEDULES).find((one) => channelName.includes(one));
  const schedule = kind === undefined ? ANYTHING : (SCHEDULES[kind] ?? ANYTHING);

  return schedule[hour % schedule.length] ?? { title: channelName, description: '' };
};

export type { FakeProgramme };

export { fakeProgrammeAt };
