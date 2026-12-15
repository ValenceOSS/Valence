const COMPARE_GROUPS = [
  {
    id: 'cost',
    title: 'Cost and freedom',
    rows: [
      {
        feature: 'Free and open source',
        marks: 'ynyny',
        asides: ['MIT', '', 'GPLv2', '', 'AGPLv3'],
      },
      { feature: 'Hardware transcoding without paying', marks: 'ynyny' },
      {
        feature: 'Streaming away from home without paying',
        marks: 'ypyyy',
        note: 'Valence doesn’t run a relay: reaching your server from outside your home is yours to set up, through a domain, a reverse proxy or a VPN.',
      },
    ],
  },
  {
    id: 'libraries',
    title: 'What it plays',
    rows: [
      { feature: 'Films and shows', marks: 'yyyyy' },
      { feature: 'Music', marks: 'yyyyu' },
      { feature: 'Audiobooks', marks: 'ypypp' },
      { feature: 'Ebooks and comics', marks: 'ynypp' },
      { feature: 'Podcasts', marks: 'ynnpp' },
      { feature: 'Photos and home videos', marks: 'nyyyu' },
      { feature: 'Live TV', marks: 'ppypu' },
    ],
  },
  {
    id: 'extras',
    title: 'Watching and accounts',
    rows: [
      { feature: 'Requests built in', marks: 'ynnnu' },
      { feature: 'Watch together, with chat', marks: 'yppnu' },
      { feature: 'Intro and credits skipping', marks: 'ypppu' },
      { feature: 'Passkeys', marks: 'ynnnu' },
      { feature: 'Plugins', marks: 'ynyyy' },
    ],
  },
] as const;

export { COMPARE_GROUPS };
