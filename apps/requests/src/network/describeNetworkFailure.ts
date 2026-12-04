/**
 * Says what a failed request threw, by its name and words, with the cause where there is one: Node's
 * fetch throws a bare "fetch failed" and keeps what went wrong, such as `ECONNREFUSED` or a
 * certificate it couldn't check, in its cause.
 *
 * @param error - What was thrown.
 * @returns It, for a log or for the brackets after a reason.
 */
const describeNetworkFailure = (error: Error): string => {
  const said = `${error.name}: ${error.message}`;
  const { cause } = error;

  if (!(cause instanceof Error)) {
    return said;
  }

  const code = 'code' in cause && typeof cause.code === 'string' ? cause.code : null;
  const why = cause.message === '' ? code : cause.message;

  return why === null || why === '' || why === error.message ? said : `${said} (${why})`;
};

export { describeNetworkFailure };
