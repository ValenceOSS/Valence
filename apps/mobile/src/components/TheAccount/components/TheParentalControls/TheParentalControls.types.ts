type TheParentalControlsProps = {
  profileId: string;
  onOpen: (part: 'blocked' | 'allowed' | 'screenTime') => void;
};

export type { TheParentalControlsProps };
