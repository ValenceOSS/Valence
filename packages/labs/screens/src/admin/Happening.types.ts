type Happening = {
  id: string;
  who: string;
  doing: 'watching' | 'watched' | 'requested' | 'listenedTo' | 'signedIn';
  title: string;
  device: string;
  when: string;
  state: 'directPlay' | 'transcoding' | 'waiting' | 'finished' | 'checkIt';
};

export type { Happening };
