import type { RecentSearchChange } from "@ValenceClient/recentSearches/RecentSearchChangeSchema";

const ADDRESS = "/api/recent-searches";

const NEVER_ACCEPTED = 400;

/**
 * How the server is asked to make one change.
 *
 * @param change - What was done.
 * @returns Where to ask and how.
 */
const requestFor = (change: RecentSearchChange): [string, RequestInit] => {
  if (change.kind === "clear") {
    return [ADDRESS, { method: "DELETE" }];
  }

  if (change.kind === "forget") {
    return [`${ADDRESS}/entry?words=${encodeURIComponent(change.words)}`, { method: "DELETE" }];
  }

  return [
    ADDRESS,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ words: change.words, searchedAt: change.searchedAt }),
    },
  ];
};

/**
 * Tells the server about one change.
 *
 * @param change - What was done.
 * @returns Whether there is nothing left to say, because it was heard or could never be accepted.
 */
const sendRecentSearchChange = async (change: RecentSearchChange): Promise<boolean> => {
  const [address, init] = requestFor(change);

  try {
    const response = await fetch(address, { ...init, credentials: "same-origin" });

    return response.ok || response.status === NEVER_ACCEPTED;
  } catch {
    return false;
  }
};

export { sendRecentSearchChange };
