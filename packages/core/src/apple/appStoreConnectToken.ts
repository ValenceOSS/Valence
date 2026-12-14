import { createPrivateKey, sign } from 'node:crypto';

const LIFETIME_SECONDS = 600;

/**
 * Signs a short-lived token for the App Store Connect API with one of the team's API keys.
 *
 * @param key - The key: its id, the issuer it belongs to, and the contents of its `.p8` file.
 * @param now - The time to sign it at, in milliseconds.
 * @returns The token, for an `Authorization: Bearer` header.
 */
const appStoreConnectToken = (
  key: { id: string; issuer: string; privateKey: string },
  now: number = Date.now(),
): string => {
  const issuedAt = Math.floor(now / 1000);
  const encode = (part: Record<string, string | number>) =>
    Buffer.from(JSON.stringify(part)).toString('base64url');
  const unsigned = `${encode({ alg: 'ES256', kid: key.id, typ: 'JWT' })}.${encode({
    iss: key.issuer,
    iat: issuedAt,
    exp: issuedAt + LIFETIME_SECONDS,
    aud: 'appstoreconnect-v1',
  })}`;
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: createPrivateKey(key.privateKey),
    dsaEncoding: 'ieee-p1363',
  });

  return `${unsigned}.${signature.toString('base64url')}`;
};

export { appStoreConnectToken };
