import { answerShowcase } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/answerShowcase';
import { SHOWCASE_TUNING } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_TUNING';

const TUNING = /^\/api\/live\/channels\/[^/]+\/watch$/u;

/**
 * Has the page's requests to the app's server answered by the landing's still server, passing every
 * other request on as before. A film's preview is never
 * answered, so its still picture shows, and neither is a channel being tuned to, which the page is
 * told of instead so that it can hold up a still of its own.
 */
const answerShowcaseFetches = (): void => {
  const passOn = window.fetch.bind(window);

  window.fetch = (input, init) => {
    const asked = new URL(
      input instanceof Request ? input.url : input.toString(),
      window.location.href,
    );

    if (!asked.pathname.startsWith('/api/')) {
      return passOn(input, init);
    }

    const isTuning = TUNING.test(asked.pathname);

    if (isTuning) {
      window.dispatchEvent(new Event(SHOWCASE_TUNING));
    }

    if (isTuning || asked.pathname.endsWith('/preview')) {
      return new Promise<Response>(() => {});
    }

    const body = answerShowcase(asked.pathname, asked.searchParams);

    return Promise.resolve(
      body === null ? new Response(null, { status: 404 }) : Response.json(body),
    );
  };
};

export { answerShowcaseFetches };
