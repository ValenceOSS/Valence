type TabsChannel = {
  post: (said: string) => void;
  hear: (listener: (said: string) => void) => () => void;
};

export type { TabsChannel };
