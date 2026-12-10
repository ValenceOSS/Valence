const PREVIEW_HOST = 'audio-ssl.itunes.apple.com';

/**
 * Whether an address is one of Apple Music's short song previews, the only thing the server will
 * fetch to play a preview, so its preview route cannot be used to fetch anything else.
 *
 * @param address - The address.
 * @returns Whether it is an Apple preview.
 */
const isApplePreview = (address: string): boolean => {
  const read = URL.parse(address);

  return (
    read !== null &&
    read.protocol === 'https:' &&
    read.host === PREVIEW_HOST &&
    read.pathname.startsWith('/itunes-assets/') &&
    read.username === '' &&
    read.password === ''
  );
};

export { isApplePreview };
