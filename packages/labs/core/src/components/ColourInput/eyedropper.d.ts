declare class EyeDropper {
  open(options?: { signal?: AbortSignal | undefined }): Promise<{ sRGBHex: string }>;
}

interface Window {
  EyeDropper?: typeof EyeDropper | undefined;
}
