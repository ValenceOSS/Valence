type BrowserPlayerNeeds = {
  isSecureContext: boolean;
  hasVideoDecoder: boolean;
  hasMediaSource: boolean;
  hasGpu: () => Promise<boolean>;
};

export type { BrowserPlayerNeeds };
