type SendRequest = {
  method: 'POST' | 'PUT';
  body: Blob;
  signal?: AbortSignal | undefined;
};

type SendBody = (
  address: string,
  request: SendRequest,
  onSent?: (bytes: number) => void,
) => Promise<Response>;

/**
 * Sends a file, or a slice of one, as the body of a request. `fetch` cannot say how much of a body
 * has left until all of it has, so this says it once, at the end; a host that can tell as it goes
 * hands its own way of sending to whatever uploads.
 *
 * @param address - Where to send it.
 * @param request - The method, the body, and a signal that cancels it.
 * @param onSent - Told how many bytes of the body have left, once they all have.
 * @returns What the server answered.
 */
const sendBody: SendBody = async (address, { method, body, signal }, onSent) => {
  const request: RequestInit = {
    method,
    headers: { 'content-type': 'application/octet-stream' },
    body,
    signal: signal ?? null,
  };
  const answer = await fetch(address, request);

  onSent?.(body.size);

  return answer;
};

export type { SendBody, SendRequest };
export { sendBody };
