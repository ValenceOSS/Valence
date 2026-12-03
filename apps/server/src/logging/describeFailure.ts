import { say } from '@ValenceI18n/say';
import { codeOf } from '@ValenceServer/logging/codeOf';
import { failuresWithin } from '@ValenceServer/logging/failuresWithin';

/**
 * Says what went wrong in one line, following the causes underneath.
 *
 * Node reports every network fault as "fetch failed" and puts what actually happened — a timeout, a
 * refused connection, a socket closed underneath — in the cause beneath it. Reporting only the top
 * of that chain tells an operator that something failed and nothing about what, which is the
 * difference between a problem they can act on and one they can only pass on.
 *
 * Written for the scan and now used by anything that reports a fault to an operator, which is why
 * it lives beside the log rather than beside the scanner.
 *
 * @param error - What was thrown.
 * @returns What went wrong, with its causes, as one line.
 */
const describeFailure = (error: Error): string => {
  const said: string[] = [];

  for (const held of failuresWithin(error)) {
    const code = codeOf(held);
    const line = code === null ? held.message : `${held.message} (${code})`;

    if (line !== '' && !said.includes(line)) {
      said.push(line);
    }
  }

  return said.length === 0
    ? say('server.logging.describeFailure.itFailedAndSaidNothingAbout')
    : said.join(': ');
};

export { describeFailure };
