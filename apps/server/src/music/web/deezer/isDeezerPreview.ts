const PREVIEW_HOSTS = '.dzcdn.net';

/**
 * Whether an address is one of Deezer's short song previews, the only thing the server will fetch to
 * play a preview, so its preview route cannot be used to fetch anything else.
 *
 * @param address - The address.
 * @returns Whether it is a Deezer preview.
 */
const isDeezerPreview = (address: string): boolean => {
  const read = URL.parse(address);

  return (
    read !== null &&
    read.protocol === 'https:' &&
    read.hostname.endsWith(PREVIEW_HOSTS) &&
    read.port === '' &&
    read.username === '' &&
    read.password === ''
  );
};

export { isDeezerPreview };
