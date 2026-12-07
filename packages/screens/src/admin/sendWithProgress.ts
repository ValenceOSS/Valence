import { say } from '@ValenceI18n/say';
import type { SendBody } from '@ValenceClient/library/sendBody';

const BODILESS_STATUSES = new Set([204, 205, 304]);

/**
 * Sends a file, or a slice of one, as the body of a request, telling how many of its bytes have
 * left as they go. `fetch` can only say a body has gone once the whole of it has, which leaves a
 * large piece sitting at nothing and then jumping; this says it a little at a time.
 *
 * What the server answered comes back as a `Response`, the same as `fetch` would give, so whatever
 * reads the answer need not know how it was sent.
 *
 * @param address - Where to send it.
 * @param request - The method, the body, and a signal that cancels it.
 * @param onSent - Told how many bytes of the body have left so far.
 * @returns What the server answered.
 * @throws Where the connection failed before any answer, or the signal cancelled it.
 */
const sendWithProgress: SendBody = (address, { method, body, signal }, onSent) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted === true) {
      reject(
        new DOMException(say('screens.admin.sendWithProgress.theUploadWasStopped'), 'AbortError'),
      );

      return;
    }

    const sending = new XMLHttpRequest();
    const cancel = () => {
      sending.abort();
    };

    sending.open(method, address);
    sending.setRequestHeader('content-type', 'application/octet-stream');
    sending.responseType = 'text';
    sending.upload.addEventListener('progress', (event) => {
      onSent?.(event.loaded);
    });
    sending.addEventListener('load', () => {
      signal?.removeEventListener('abort', cancel);
      resolve(
        new Response(BODILESS_STATUSES.has(sending.status) ? null : sending.responseText, {
          status: sending.status,
        }),
      );
    });
    sending.addEventListener('error', () => {
      signal?.removeEventListener('abort', cancel);
      reject(new TypeError(say('screens.admin.sendWithProgress.theConnectionDropped')));
    });
    sending.addEventListener('abort', () => {
      reject(
        new DOMException(say('screens.admin.sendWithProgress.theUploadWasStopped'), 'AbortError'),
      );
    });
    signal?.addEventListener('abort', cancel, { once: true });
    sending.send(body);
  });

export { sendWithProgress };
