import { createHash } from 'node:crypto';
import { createMiddleware } from 'hono/factory';

const JSON_TYPE = /^application\/(?:[\w.-]+\+)?json(?:[;\s]|$)/i;

const ASKED_AGAIN = 'private, no-cache';

const WEAKNESS = /^W\//;

/**
 * Says "nothing has changed" in place of an answer in JSON a client already holds, so a page that
 * asks for the same list every few seconds only has it sent again when it has changed.
 *
 * Each answer carries a fingerprint of what it says, and a client that sends the fingerprint back
 * is told the answer is unchanged rather than sent it whole; a browser does this by itself, and
 * hands the page the answer it held. The fingerprint is a weak one, since the same answer may be
 * sent compressed or not, and an answer the API already says how to keep is left as it said. Only
 * an answer in JSON is fingerprinted, since anything streamed would have to be read to its end.
 *
 * @returns The middleware.
 */
const answerOnlyWhatChanged = () =>
  createMiddleware(async (context, next) => {
    await next();

    const answer = context.res;

    if (
      context.req.method !== 'GET' ||
      answer.status !== 200 ||
      answer.headers.has('ETag') ||
      !JSON_TYPE.test(answer.headers.get('content-type') ?? '')
    ) {
      return;
    }

    const body = await answer.text();
    const tag = `W/"${createHash('sha1').update(body).digest('base64url')}"`;
    const held = (context.req.header('if-none-match') ?? '')
      .split(',')
      .map((one) => one.trim().replace(WEAKNESS, ''));
    const headers = new Headers(answer.headers);

    headers.set('ETag', tag);

    if (!headers.has('Cache-Control')) {
      headers.set('Cache-Control', ASKED_AGAIN);
    }

    if (held.includes(tag.replace(WEAKNESS, ''))) {
      headers.delete('content-type');
      headers.delete('content-length');
      context.res = new Response(null, { status: 304, headers });

      return;
    }

    context.res = new Response(body, { status: answer.status, headers });
  });

export { answerOnlyWhatChanged };
