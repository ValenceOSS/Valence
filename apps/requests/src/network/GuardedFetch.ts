type GuardedInit = {
  method?: string | undefined;
  headers?: Record<string, string> | undefined;
  body?: string | undefined;
  redirect?: 'manual' | 'follow' | undefined;
  signal?: AbortSignal | undefined;
  onRedirect?: ((to: URL) => void) | undefined;
};

type GuardedFetch = (url: string, init: GuardedInit) => Promise<Response>;

export type { GuardedFetch, GuardedInit };
