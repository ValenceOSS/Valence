import { BROWSER_USER_AGENT } from "@ValenceRequests/cardigann/BROWSER_USER_AGENT";
import { randomUUID } from "node:crypto";
import iconv from "iconv-lite";
import { IndexerFailure } from "@ValenceRequests/indexers/IndexerFailure";
import { readBodyOrFail } from "@ValenceRequests/network/readBodyOrFail";
import { isCloudflareChallenge } from "@ValenceRequests/cardigann/isCloudflareChallenge";
import type { SiteRequest } from "@ValenceRequests/cardigann/SiteRequest";
import type { SiteSession } from "@ValenceRequests/cardigann/SiteSession";
import type { GuardFor } from "@ValenceRequests/network/GuardFor";
import type { Solver } from "@ValenceRequests/solver/createSolver";
import { toMessage } from "@ValenceI18n/toMessage";

type SiteFetch = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body?: string;
    redirect: "manual";
    signal: AbortSignal;
  },
) => Promise<Response>;

type SiteResponse = {
  status: number;
  url: string;
  redirectedTo: string | null;
  contentType: string | null;
  retryAfter: string | null;
  body: string;
  bytes: Uint8Array;
};

type SendOptions = {
  session: SiteSession;
  encoding: string;
  timeoutSeconds: number;
  followRedirects: boolean;
  referer?: string | null;
  trustedHosts?: readonly string[];
  isTheSite?: (hostname: string) => boolean;
};

type CreateSiteClientOptions = {
  fetch: SiteFetch;
  solver?: Pick<Solver, "fetch"> | null;
  guard?: GuardFor;
};

const MOST_REDIRECTS = 10;

const MOST_BYTES = 10 * 1024 * 1024;

/**
 * Reads a page's bytes in the character set it declares, or else the one its definition names, or
 * else UTF-8.
 *
 * @param bytes - The page.
 * @param contentType - Its `Content-Type` header.
 * @param encoding - The character set its definition names.
 * @returns The page as text.
 */
const readText = (bytes: Uint8Array, contentType: string | null, encoding: string): string => {
  const charset = /charset=([\w-]+)/i.exec(contentType ?? "")?.[1];
  const chosen =
    [charset, encoding].find((one) => one !== undefined && iconv.encodingExists(one)) ?? "utf8";

  return iconv.decode(Buffer.from(bytes), chosen);
};

/**
 * Takes the cookies a response set into the session, and drops any it expired.
 *
 * @param session - The session, which this changes.
 * @param response - The response.
 */
const keepCookies = (session: SiteSession, response: Response): void => {
  for (const line of response.headers.getSetCookie()) {
    const [pair = "", ...attributes] = line.split(";");
    const at = pair.indexOf("=");
    const name = pair.slice(0, at).trim();
    const value = pair.slice(at + 1).trim();
    const isExpired = attributes.some((attribute) => {
      const [key = "", text = ""] = attribute.split("=").map((part) => part.trim().toLowerCase());

      return (
        (key === "max-age" && Number(text) <= 0) ||
        (key === "expires" && Date.parse(text) < Date.now())
      );
    });

    if (name === "") {
      continue;
    }

    if (isExpired || value === "deleted") {
      delete session.cookies[name];
    } else {
      session.cookies[name] = value;
    }
  }
};

/**
 * Speaks to the sites definitions describe, the way a browser would: with the session's cookies,
 * following redirects itself so that no cookie set along the way is lost, and reading pages in the
 * site's own character set.
 *
 * Cookies and headers go to the site's own hosts, as the caller says which they are, and to no
 * other host a redirect leads to. Where the caller does not say, the site is the host first asked.
 *
 * A site behind Cloudflare's browser check is asked again through the service's own browser, and
 * the cookies and browser it got past the check with are kept for the requests after. From then on
 * that site's requests go straight to the browser, which the site now trusts, where a request from
 * here would only be checked again — all but those that must not follow a redirect, which a
 * browser's page cannot read, and which are asked as before.
 *
 * @param fetch - How to ask.
 * @param solver - The browser that gets past the check, or nothing where there is none.
 * @param guard - What holds every host but the site's own to the public internet, where there is one.
 * @returns The client.
 */
const createSiteClient = ({ fetch, solver = null, guard }: CreateSiteClientOptions) => {
  const throughTheBrowser = new Set<string>();

  const browserIdOf = (session: SiteSession): string => {
    session.browserId ??= randomUUID();

    return session.browserId;
  };

  const solve = async (
    request: SiteRequest,
    options: SendOptions,
    from: string,
  ): Promise<SiteResponse> => {
    if (solver === null) {
      throw new IndexerFailure(
        toMessage("requests.cardigann.siteClient.theSiteIsBehindCloudflaresBrowser"),
        "CloudflareCheckFailed",
      );
    }

    const { host } = new URL(request.url);
    const isTheSite =
      options.isTheSite ?? ((hostname: string) => hostname === new URL(from).hostname);
    let solution: Awaited<ReturnType<Solver["fetch"]>>;

    try {
      solution = await solver.fetch(
        request,
        isTheSite(new URL(request.url).hostname) ? { ...options.session.cookies } : {},
        browserIdOf(options.session),
      );
    } catch (error) {
      throughTheBrowser.delete(host);
      throw error instanceof IndexerFailure
        ? error
        : new IndexerFailure(
            toMessage("requests.cardigann.siteClient.theBrowserThatGetsPastCloudflares"),
            "CloudflareCheckFailed",
          );
    }

    Object.assign(options.session.cookies, solution.cookies);
    options.session.userAgent = solution.userAgent;
    throughTheBrowser.add(host);

    const contentType = solution.headers["content-type"] ?? null;

    return {
      status: solution.status,
      url: solution.url,
      redirectedTo: solution.url === from ? null : solution.url,
      contentType,
      retryAfter: solution.headers["retry-after"] ?? null,
      body: readText(solution.bytes, contentType, options.encoding),
      bytes: solution.bytes,
    };
  };

  const send = async (request: SiteRequest, options: SendOptions): Promise<SiteResponse> => {
    let current = request;
    const reach = guard === undefined ? fetch : guard(options.trustedHosts ?? []);
    const isTheSite =
      options.isTheSite ?? ((hostname: string) => hostname === new URL(request.url).hostname);

    for (let hops = 0; hops <= MOST_REDIRECTS; hops += 1) {
      if (options.followRedirects && throughTheBrowser.has(new URL(current.url).host)) {
        return solve(current, options, request.url);
      }

      const isOurs = isTheSite(new URL(current.url).hostname);
      const cookie = Object.entries(isOurs ? options.session.cookies : {})
        .map(([name, value]) => `${name}=${value}`)
        .join("; ");
      let response: Response;

      try {
        response = await reach(current.url, {
          method: current.method,
          headers: {
            "user-agent": options.session.userAgent ?? BROWSER_USER_AGENT,
            accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7",
            ...(options.referer === undefined || options.referer === null || !isOurs
              ? {}
              : { referer: options.referer }),
            ...(cookie === "" ? {} : { cookie }),
            ...(current.body === null
              ? {}
              : { "content-type": "application/x-www-form-urlencoded" }),
            ...(isOurs ? current.headers : {}),
          },
          ...(current.body === null ? {} : { body: current.body }),
          redirect: "manual",
          signal: AbortSignal.timeout(options.timeoutSeconds * 1000),
        });
      } catch (error) {
        throw new IndexerFailure(
          error instanceof Error && error.name === "TimeoutError"
            ? toMessage("requests.cardigann.siteClient.theSiteDidNotAnswerWithin", {
                timeoutSeconds: options.timeoutSeconds.toString(),
              })
            : toMessage("requests.cardigann.siteClient.theSiteCouldNotBeReached"),
        );
      }

      if (isOurs) {
        keepCookies(options.session, response);
      }

      const location = response.headers.get("location");

      if (response.status >= 300 && response.status < 400 && location !== null) {
        const next = new URL(location, current.url).toString();

        if (!options.followRedirects) {
          return {
            status: response.status,
            url: current.url,
            redirectedTo: next,
            contentType: response.headers.get("content-type"),
            retryAfter: response.headers.get("retry-after"),
            body: "",
            bytes: new Uint8Array(),
          };
        }

        const keepsMethod =
          (response.status === 307 || response.status === 308) &&
          isOurs &&
          isTheSite(new URL(next).hostname);

        current = keepsMethod
          ? { ...current, url: next }
          : {
              url: next,
              method: "GET",
              body: null,
              headers: isOurs && isTheSite(new URL(next).hostname) ? current.headers : {},
            };
        continue;
      }

      const bytes = await readBodyOrFail(response, MOST_BYTES);
      const body = readText(bytes, response.headers.get("content-type"), options.encoding);

      if (isCloudflareChallenge(response.status, response.headers.get("server"), body)) {
        return solve(current, options, request.url);
      }

      return {
        status: response.status,
        url: current.url,
        redirectedTo: current.url === request.url ? null : current.url,
        contentType: response.headers.get("content-type"),
        retryAfter: response.headers.get("retry-after"),
        body,
        bytes,
      };
    }

    throw new IndexerFailure(
      toMessage("requests.cardigann.siteClient.theSiteRedirectedTooManyTimes"),
    );
  };

  return { send };
};

type SiteClient = ReturnType<typeof createSiteClient>;

export type { SendOptions, SiteClient, SiteFetch, SiteResponse };

export { createSiteClient };
