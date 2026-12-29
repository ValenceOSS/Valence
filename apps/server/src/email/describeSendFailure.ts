import { z } from 'zod';
import { toMessage } from '@ValenceI18n/toMessage';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import type { Message } from '@ValenceI18n/MessageSchema';

const MailErrorSchema = z.object({
  code: z.string().optional(),
  message: z.string().optional(),
  response: z.string().optional(),
});

const UNREACHABLE = new Set(['ECONNECTION', 'ESOCKET', 'ETIMEDOUT', 'EDNS', 'ECONNREFUSED']);

/**
 * Says why an email could not be sent, from what nodemailer threw: the mail server unreachable, a
 * sign-in it refused, or whatever else it answered, in its own words.
 *
 * @param thrown - What the send threw, as an error.
 * @param host - The mail server it was sent through.
 * @returns The reason, to record and to show an administrator.
 */
const describeSendFailure = (thrown: Error, host: string): Message => {
  const error = MailErrorSchema.safeParse(thrown);
  const code = error.success ? error.data.code : undefined;
  const answer = error.success ? (error.data.response ?? thrown.message) : thrown.message;

  if (code !== undefined && UNREACHABLE.has(code)) {
    return toMessage('server.email.describeSendFailure.couldNotReachTheMailServer', { host });
  }

  if (code === 'EAUTH') {
    return toMessage('server.email.describeSendFailure.theMailServerRefusedTheSignIn', { host });
  }

  if (answer === '') {
    return toMessage('server.email.describeSendFailure.theEmailCouldNotBeSent');
  }

  return toMessage('server.email.describeSendFailure.theMailServerAnswered', {
    answer: verbatimMessage(answer),
  });
};

export { describeSendFailure };
