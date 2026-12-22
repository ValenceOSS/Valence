import { answerShowcase } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/answerShowcase';

const TUNING = /^\/api\/live\/channels\/[^/]+\/watch$/u;

/**
 * Has the page's requests to the app's server answered by the landing's still server, passing every
 * other request on as before. A film's preview and a
 * channel being tuned to are never answered, so their still pictures show.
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

    if (asked.pathname.endsWith('/preview') || TUNING.test(asked.pathname)) {
      return new Promise<Response>(() => {});
    }

    const body = answerShowcase(asked.pathname, asked.searchParams);

    return Promise.resolve(
      body === null ? new Response(null, { status: 404 }) : Response.json(body),
    );
  };
};

export { answerShowcaseFetches };
