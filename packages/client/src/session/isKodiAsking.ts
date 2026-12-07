import type { DeviceRequest } from '@ValenceClient/session/auth';

/**
 * Whether the device asking to be signed in with a code is Kodi, through Valence's add-on, rather
 * than one of Valence's own TV apps, so the page approving it can say so.
 *
 * @param asking - The device asking, where the server remembers it.
 */
const isKodiAsking = (asking: DeviceRequest['asking']): boolean => asking?.identity?.app === 'kodi';

export { isKodiAsking };
