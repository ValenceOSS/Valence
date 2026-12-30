import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { t } from '@ValenceI18n/t';
import { toMessage } from '@ValenceI18n/toMessage';
import { load } from 'cheerio';
import { applyFilters } from '@ValenceRequests/cardigann/applyFilters';
import { buildMagnet } from '@ValenceRequests/cardigann/buildMagnet';
import { buildSearchRequests } from '@ValenceRequests/cardigann/buildSearchRequests';
import { configVariables } from '@ValenceRequests/cardigann/configVariables';
import { isNextPage } from '@ValenceRequests/cardigann/isNextPage';
import { isSingleMagnetLink } from '@ValenceRequests/indexers/isSingleMagnetLink';
import { createCategoryMap } from '@ValenceRequests/cardigann/createCategoryMap';
import { createSiteHostCheck } from '@ValenceRequests/cardigann/createSiteHostCheck';
import { encodeForm } from '@ValenceRequests/cardigann/encodeForm';
import { findInHtml } from '@ValenceRequests/cardigann/findInHtml';
import { queryVariables } from '@ValenceRequests/cardigann/queryVariables';
import { readCookieHeader } from '@ValenceRequests/cardigann/readCookieHeader';
import { readHtmlSelector } from '@ValenceRequests/cardigann/readHtmlSelector';
import { readSearchResults } from '@ValenceRequests/cardigann/readSearchResults';
import type { SearchResultsReader } from '@ValenceRequests/cardigann/SearchResultsReader';
import { renderTemplate } from '@ValenceRequests/cardigann/renderTemplate';
import { IndexerFailure } from '@ValenceRequests/indexers/IndexerFailure';
import { pauseAskedFor } from '@ValenceRequests/indexers/pauseAskedFor';
import type { Release, ReleaseSearch } from '@ValenceContracts/schemas/Indexer';
import type {
  CardigannDefinition,
  CardigannErrorBlock,
  CardigannSelectorField,
} from '@ValenceRequests/cardigann/CardigannDefinitionSchema';
import type { FormPair } from '@ValenceRequests/cardigann/encodeForm';
import type { IndexerSettings } from '@ValenceRequests/cardigann/IndexerSettings';
import type { SiteClient, SiteResponse } from '@ValenceRequests/cardigann/createSiteClient';
import type { SiteRequest } from '@ValenceRequests/cardigann/SiteRequest';
import type { SiteSession } from '@ValenceRequests/cardigann/SiteSession';
import type { TemplateValue } from '@ValenceRequests/cardigann/TemplateVariables';
import type { ReleaseFile } from '@ValenceRequests/indexers/ReleaseFile';

type CreateCardigannIndexerOptions = {
  definition: CardigannDefinition;
  settings: IndexerSettings;
  siteLink: string;
  session: SiteSession;
  client: SiteClient;
  indexer: { id: string; name: string };
  timeoutSeconds: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  onAsked?: (address: string, found: number) => void;
  wait?: () => Promise<void>;
  readResults?: SearchResultsReader;
};

/**
 * Waits the given time.
 *
 * @param ms - How long.
 */
const pause = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Whether bytes are a torrent file, which is a bencoded dictionary and so starts with `d`.
 *
 * @param bytes - What came back.
 * @returns Whether it is a torrent.
 */
const isTorrent = (bytes: Uint8Array): boolean => bytes[0] === 0x64;

/**
 * Runs one Cardigann definition against its site: logging in the way the definition says, searching,
 * and fetching a release, all within the session given — whose cookies the caller keeps between runs,
 * so that a site is not logged in to for every search.
 *
 * A search stops walking a definition's pages once one comes back empty, since the pages after an
 * empty one are empty too and each costs the site's gap between requests.
 *
 * A search logs in first where the session has nothing to go on, and again where the site answers as
 * if logged out — by redirecting where the definition did not ask to follow, by refusing, or by a
 * page without the definition's logged-in marker. A redirect the definition asked to follow is how
 * that site answers a search, as Prowlarr reads it, and counting it as logged out logged in again
 * and then said logging in had not helped. Where logging in does not help, it says the settings are
 * wrong rather than retrying. A download whose session has run out logs in again and tries once
 * more, as a search does, rather than failing on the login page it was handed.
 *
 * @param options - The definition, what the indexer was given, the address in use, the session, how
 *   to reach the site, which indexer this is, how long to wait, the clock, what to tell of each
 *   address a search asked and how many releases it found there, and how to wait a turn before
 *   each request — shared between every engine for the same indexer, so searches made together
 *   keep the definition's gap between requests rather than each keeping it alone — and what reads
 *   a page of results off the main thread, where one is given, the page being read here otherwise.
 * @returns The indexer.
 */
const createCardigannIndexer = ({
  definition,
  settings,
  siteLink,
  session,
  client,
  indexer,
  timeoutSeconds,
  now = Date.now,
  sleep = pause,
  onAsked,
  wait,
  readResults,
}: CreateCardigannIndexerOptions) => {
  const categories = createCategoryMap(definition.caps);
  const delayMs = (definition.requestDelay ?? 0) * 1000;
  let lastAskedAt = 0;
  const config = (): Record<string, TemplateValue> =>
    configVariables(definition, settings, siteLink, now());
  const isTheSite = createSiteHostCheck(siteLink, definition.links);
  const at = (path: string, base = siteLink) => new URL(path, base).toString();

  /**
   * Starts the session again with only the cookies given, and forgets the browser it was using, so
   * that a site behind Cloudflare's check is next asked from a browser holding none of the old
   * session's cookies either.
   *
   * @param cookies - What the new session starts with.
   */
  const startOver = (cookies: Record<string, string>): void => {
    session.cookies = cookies;
    delete session.browserId;
  };

  const send = async (
    request: SiteRequest,
    followRedirects: boolean,
    referer: string | null = siteLink,
  ): Promise<SiteResponse> => {
    if (wait === undefined) {
      const left = lastAskedAt + delayMs - now();

      if (delayMs > 0 && left > 0) {
        await sleep(left);
      }

      lastAskedAt = now();
    } else {
      await wait();
    }

    const response = await client.send(request, {
      session,
      encoding: definition.encoding,
      timeoutSeconds,
      followRedirects,
      referer,
      trustedHosts: [new URL(siteLink).host],
      isTheSite,
    });

    if (response.status === 429) {
      throw new IndexerFailure(
        toMessage('requests.cardigann.cardigannIndexer.theSiteAnsweredStatus', {
          status: response.status.toString(),
        }),
        null,
        pauseAskedFor(response.retryAfter, now()),
      );
    }

    return response;
  };

  const headersFor = (variables: Record<string, TemplateValue>, block: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(block).map(([name, value]) => [name, renderTemplate(value, variables)]),
    );

  const checkForErrors = (
    response: SiteResponse,
    blocks: readonly CardigannErrorBlock[] | undefined,
  ) => {
    if (response.status === 401) {
      throw new IndexerFailure(
        toMessage('requests.cardigann.cardigannIndexer.theSiteRefusedTheLoginCheck'),
      );
    }

    const $ = load(response.body);

    for (const block of blocks ?? []) {
      const found = findInHtml($, $.root(), block.selector);

      if (found.length > 0) {
        const message =
          block.message === undefined
            ? found.text()
            : readHtmlSelector(
                $,
                $.root(),
                block.message,
                { variables: config(), encoding: definition.encoding, nowMs: now() },
                false,
              );

        throw new IndexerFailure(
          toMessage('requests.cardigann.cardigannIndexer.siteRefusedLoginSaying', {
            reason:
              (message ?? '').trim() === ''
                ? toMessage('common.noReasonGiven')
                : verbatimMessage((message ?? '').trim()),
          }),
        );
      }
    }
  };

  const needsLogin = (response: SiteResponse, wasFollowed = false): boolean => {
    const { login } = definition;

    if (login === undefined) {
      return false;
    }

    if ((response.redirectedTo !== null && !wasFollowed) || response.status >= 400) {
      return true;
    }

    const marker = login.test?.selector;
    const isHtml = response.contentType === null || response.contentType.includes('html');

    return (
      marker !== undefined &&
      isHtml &&
      findInHtml(load(response.body), load(response.body).root(), marker).length === 0
    );
  };

  const landing = async () => {
    const { login } = definition;
    const variables = config();
    const url = at(renderTemplate(login?.path ?? '', variables));

    startOver(login?.cookies === undefined ? {} : readCookieHeader(login.cookies.join('; ')));

    const response = await send(
      {
        url,
        method: 'GET',
        body: null,
        headers: headersFor(
          variables,
          login !== undefined && Object.keys(login.headers).length > 0
            ? login.headers
            : definition.search.headers,
        ),
      },
      true,
    );

    return { url, response, $: load(response.body) };
  };

  const login = async (): Promise<void> => {
    const { login: block } = definition;

    if (block === undefined) {
      return;
    }

    const variables = config();
    const headers = headersFor(
      variables,
      Object.keys(block.headers).length > 0 ? block.headers : definition.search.headers,
    );
    const inputs = Object.entries(block.inputs).map(([key, value]) => ({
      key,
      value: renderTemplate(value, variables),
      isEncoded: false,
    }));
    let response: SiteResponse;

    switch (block.method) {
      case 'cookie': {
        const cookie =
          typeof settings['cookie'] === 'string'
            ? settings['cookie']
            : renderTemplate(block.inputs['cookie'] ?? '', variables);

        session.cookies = readCookieHeader(cookie);

        return;
      }
      case 'post':
      case 'get':
      case 'oneurl': {
        startOver(block.cookies === undefined ? {} : readCookieHeader(block.cookies.join('; ')));

        const path = renderTemplate(block.path, variables);
        const isPost = block.method === 'post';
        const form = encodeForm(inputs, definition.encoding);
        const url =
          block.method === 'oneurl'
            ? at(path + renderTemplate(block.inputs['oneurl'] ?? '', variables))
            : at(isPost || form === '' ? path : `${path}${path.includes('?') ? '&' : '?'}${form}`);

        response = await send(
          { url, method: isPost ? 'POST' : 'GET', body: isPost ? form : null, headers },
          true,
        );
        break;
      }
      case 'form': {
        const page = await landing();
        const form = findInHtml(page.$, page.$.root(), block.form ?? 'form');

        if (form.length === 0) {
          throw new IndexerFailure(
            toMessage('requests.cardigann.loginPageHasNoForm', { form: block.form ?? 'form' }),
          );
        }

        const pairs = new Map<string, string>();

        form.find('input').each((_, element) => {
          const input = page.$(element);
          const name = input.attr('name');
          const type = (input.attr('type') ?? '').toLowerCase();

          if (
            name !== undefined &&
            input.attr('disabled') === undefined &&
            !((type === 'checkbox' || type === 'radio') && input.attr('checked') === undefined)
          ) {
            pairs.set(name, input.attr('value') ?? '');
          }
        });

        for (const { key, value } of inputs) {
          const name = block.selectors ? findInHtml(page.$, page.$.root(), key).attr('name') : key;

          if (name === undefined) {
            throw new IndexerFailure(
              toMessage('requests.cardigann.cardigannIndexer.theSitesLoginFormHasNo', { key }),
            );
          }

          pairs.set(name, value);
        }

        const context = { variables, encoding: definition.encoding, nowMs: now() };

        for (const [name, selector] of Object.entries(block.selectorinputs ?? {})) {
          const value = readHtmlSelector(
            page.$,
            page.$.root(),
            selector,
            context,
            !selector.optional,
          );

          if (value !== null) {
            pairs.set(name, value);
          }
        }

        const query: FormPair[] = [];

        for (const [name, selector] of Object.entries(block.getselectorinputs ?? {})) {
          const value = readHtmlSelector(
            page.$,
            page.$.root(),
            selector,
            context,
            !selector.optional,
          );

          if (value !== null) {
            query.push({ key: name, value, isEncoded: false });
          }
        }

        const answer = typeof settings['CAPTCHA'] === 'string' ? settings['CAPTCHA'].trim() : '';

        if (block.captcha !== undefined && answer !== '') {
          const name = block.selectors
            ? findInHtml(page.$, page.$.root(), block.captcha.input ?? '').attr('name')
            : block.captcha.input;

          pairs.set(name ?? 'captcha', answer);
        }

        const action = block.submitpath ?? form.attr('action') ?? page.url;
        const target = at(action, page.url);
        const queried =
          query.length === 0
            ? target
            : `${target}${target.includes('?') ? '&' : '?'}${encodeForm(query, definition.encoding)}`;
        const fields = [...pairs].map(([key, value]) => ({ key, value, isEncoded: false }));
        const isMultipart = form.attr('enctype') === 'multipart/form-data';
        const boundary = `----valence${now().toString()}`;

        response = await send(
          {
            url: queried,
            method: 'POST',
            body: isMultipart
              ? `${fields.map(({ key, value }) => `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}`).join('\r\n')}\r\n--${boundary}--`
              : encodeForm(fields, definition.encoding),
            headers: isMultipart
              ? { ...headers, 'content-type': `multipart/form-data; boundary=${boundary}` }
              : headers,
          },
          true,
          page.url,
        );
        break;
      }
      default:
        throw new IndexerFailure(
          toMessage('requests.cardigann.cardigannIndexer.theDefinitionLogsInWithMethod', {
            method: block.method,
          }),
        );
    }

    checkForErrors(response, block.error);

    if (block.test?.path !== undefined) {
      const tested = await send(
        { url: at(renderTemplate(block.test.path, variables)), method: 'GET', body: null, headers },
        false,
      );

      if (needsLogin(tested)) {
        throw new IndexerFailure(
          toMessage('requests.cardigann.cardigannIndexer.loggingInToTheSiteDid'),
        );
      }
    }
  };

  const hasSession = () => Object.keys(session.cookies).length > 0;

  const search = async (
    asked: ReleaseSearch,
    askedCategories: readonly number[],
  ): Promise<Release[]> => {
    if (definition.login !== undefined && (definition.login.method === 'cookie' || !hasSession())) {
      await login();
    }

    const requests = buildSearchRequests({
      definition,
      variables: { ...config(), ...queryVariables(asked) },
      categories,
      asked: askedCategories,
      siteLink,
      nowMs: now(),
    });
    const releases = new Map<string, Release>();
    let last: { asked: string; found: number } | null = null;

    for (const request of requests) {
      const asked = `${request.url} ${request.body ?? ''}`;

      if (last !== null && last.found === 0 && isNextPage(last.asked, asked)) {
        last = { asked, found: 0 };

        continue;
      }

      const follows = request.path.followredirect || definition.followredirect;
      let response = await send(request, follows);

      if (needsLogin(response, follows)) {
        await login();
        response = await send(request, follows);

        if (needsLogin(response, follows)) {
          throw new IndexerFailure(
            toMessage('requests.cardigann.cardigannIndexer.theSiteStillAsksToLog'),
          );
        }
      }

      if (response.redirectedTo !== null && !follows) {
        throw new IndexerFailure(
          toMessage('requests.cardigann.cardigannIndexer.theSiteSentTheSearchSomewhere', {
            redirectedTo: response.redirectedTo,
          }),
        );
      }

      if (response.status >= 400) {
        throw new IndexerFailure(
          toMessage('requests.cardigann.cardigannIndexer.theSiteAnsweredStatus', {
            status: response.status.toString(),
          }),
        );
      }

      const page = { definition, request, body: response.body, indexer, nowMs: now() };
      const found = (await readResults?.(page)) ?? readSearchResults({ ...page, categories });

      onAsked?.(
        request.method === 'POST' && request.body !== null && request.body !== ''
          ? `${request.url}${request.url.includes('?') ? '&' : '?'}${request.body}`
          : request.url,
        found.length,
      );

      last = { asked, found: found.length };

      for (const release of found) {
        releases.set(release.id, release);
      }
    }

    return [...releases.values()];
  };

  const captcha = async (): Promise<{ image: string } | null> => {
    const block = definition.login;

    if (block?.method !== 'form' || block.captcha?.selector === undefined) {
      return null;
    }

    const page = await landing();
    const source = findInHtml(page.$, page.$.root(), block.captcha.selector).attr('src');

    if (source === undefined) {
      return null;
    }

    const image = await send(
      { url: at(source, page.url), method: 'GET', body: null, headers: {} },
      true,
      page.url,
    );

    return {
      image: `data:${image.contentType ?? 'image/png'};base64,${Buffer.from(image.bytes).toString('base64')}`,
    };
  };

  const pick = (
    response: SiteResponse,
    field: CardigannSelectorField,
    variables: Record<string, TemplateValue>,
  ): string | null => {
    const $ = load(response.body);
    const found = findInHtml($, $.root(), renderTemplate(field.selector, variables));
    const value = field.attribute === undefined ? found.text() : found.attr(field.attribute);

    return found.length === 0 || value === undefined
      ? null
      : applyFilters(value.trim(), field.filters, {
          variables,
          encoding: definition.encoding,
          nowMs: now(),
        });
  };

  /**
   * Hands a magnet link on as a release, once it is found to be one link and nothing besides.
   *
   * @param url - What the site gave as a magnet link.
   * @returns The release.
   */
  const magnetFile = (url: string): ReleaseFile => {
    if (!isSingleMagnetLink(url)) {
      throw new IndexerFailure(
        toMessage('requests.cardigann.cardigannIndexer.theSiteAnsweredTheDownloadWith'),
      );
    }

    return { kind: 'magnet', url };
  };

  const download = async (link: string): Promise<ReleaseFile> => {
    if (link.startsWith('magnet:')) {
      return magnetFile(link);
    }

    if (definition.login !== undefined && !hasSession()) {
      await login();
    }

    try {
      return await fetchRelease(link);
    } catch (error) {
      if (definition.login === undefined || !(error instanceof IndexerFailure)) {
        throw error;
      }

      await login();

      return fetchRelease(link);
    }
  };

  const fetchRelease = async (link: string): Promise<ReleaseFile> => {
    const variables: Record<string, TemplateValue> = { ...config() };
    const address = new URL(link);

    Object.assign(variables, {
      '.DownloadUri.AbsoluteUri': address.toString(),
      '.DownloadUri.AbsolutePath': address.pathname,
      '.DownloadUri.Scheme': address.protocol.replace(':', ''),
      '.DownloadUri.Host': address.hostname,
      '.DownloadUri.Port': address.port,
      '.DownloadUri.PathAndQuery': address.pathname + address.search,
      '.DownloadUri.Query': address.search,
      ...Object.fromEntries(
        [...address.searchParams].map(([key, value]) => [
          t('requests.cardigann.cardigannIndexer.downloadUriQueryKey', { key }),
          value,
        ]),
      ),
    });

    const block = definition.download;
    const headers = headersFor(variables, block?.headers ?? definition.search.headers);
    const page = () => send({ url: link, method: 'GET', body: null, headers }, true, null);
    let before: SiteResponse | null = null;

    if (block?.before !== undefined) {
      const path =
        block.before.pathselector === undefined
          ? block.before.path
          : (pick(await page(), block.before.pathselector, variables) ?? '');
      const pairs = Object.entries(block.before.inputs).map(([key, value]) => ({
        key,
        value: renderTemplate(value, variables),
        isEncoded: false,
      }));
      const isPost = block.before.method === 'post';
      const form = encodeForm(pairs, definition.encoding).replaceAll(
        '&',
        block.before.queryseparator,
      );
      const target = at(
        block.before.pathselector === undefined ? renderTemplate(path, variables) : path,
        link,
      );

      before = await send(
        {
          url:
            isPost || form === ''
              ? target
              : `${target}${target.includes('?') ? block.before.queryseparator : '?'}${form}`,
          method: isPost ? 'POST' : 'GET',
          body: isPost ? form : null,
          headers,
        },
        true,
        link,
      );
    }

    if (block?.infohash !== undefined) {
      const source = block.infohash.usebeforeresponse && before !== null ? before : await page();
      const hash = pick(source, block.infohash.hash, variables);
      const title = pick(source, block.infohash.title, variables);

      if (hash === null || title === null) {
        throw new IndexerFailure(
          toMessage('requests.cardigann.cardigannIndexer.theReleasesPageDidNotGive'),
        );
      }

      return magnetFile(buildMagnet(hash, title));
    }

    const method = block?.method === 'post' ? 'POST' : 'GET';

    for (const selector of block?.selectors ?? []) {
      const source = selector.usebeforeresponse && before !== null ? before : await page();
      const href = pick(source, selector, variables);

      if (href === null) {
        continue;
      }

      if (href.startsWith('magnet:')) {
        return magnetFile(href);
      }

      const fetched = await send({ url: at(href, link), method, body: null, headers }, true, link);

      if (!definition.testlinktorrent || isTorrent(fetched.bytes)) {
        return { kind: 'torrent', bytes: fetched.bytes };
      }
    }

    if ((block?.selectors ?? []).length > 0) {
      throw new IndexerFailure(
        toMessage('requests.cardigann.cardigannIndexer.noneOfTheDefinitionsDownloadLinks'),
      );
    }

    const fetched = await send({ url: link, method, body: null, headers }, false, null);

    if (fetched.redirectedTo?.startsWith('magnet:') === true) {
      return magnetFile(fetched.redirectedTo);
    }

    const final =
      fetched.redirectedTo === null
        ? fetched
        : await send({ url: fetched.redirectedTo, method: 'GET', body: null, headers }, true, null);

    if (!isTorrent(final.bytes)) {
      throw new IndexerFailure(
        toMessage('requests.cardigann.cardigannIndexer.theSiteAnsweredTheDownloadWith'),
      );
    }

    return { kind: 'torrent', bytes: final.bytes };
  };

  return { search, login, captcha, download, categories };
};

export { createCardigannIndexer };
