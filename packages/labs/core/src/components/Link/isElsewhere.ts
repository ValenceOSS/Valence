const THE_WEB = /^https?:$/u;

const A_WHOLE_WEB_ADDRESS = /^https?:\/\//iu;

/** Whether an address leads to another website, which a link opens in a new tab. */
const isElsewhere = (href: string): boolean => {
  if (typeof window === "undefined") {
    return A_WHOLE_WEB_ADDRESS.test(href);
  }

  try {
    const to = new URL(href, window.location.href);
    return THE_WEB.test(to.protocol) && to.origin !== window.location.origin;
  } catch {
    return false;
  }
};

export { isElsewhere };
