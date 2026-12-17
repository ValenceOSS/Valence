const THE_WEB = /^https?:$/u;

/** Whether an address leads to another website, which a link opens in a new tab. */
const isElsewhere = (href: string): boolean => {
  try {
    const to = new URL(href, window.location.href);
    return THE_WEB.test(to.protocol) && to.origin !== window.location.origin;
  } catch {
    return false;
  }
};

export { isElsewhere };
