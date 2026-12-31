import { t } from "@ValenceI18n/t";
import type { EmailContent } from "@ValenceServer/email/EmailContent";

/**
 * Words the email an administrator sends from Settings to check email works.
 *
 * @param server - Which server sent it.
 * @returns What the email says.
 */
const composeTestEmail = (server: string): EmailContent => ({
  subject: t("server.email.composeTestEmail.emailFromValenceWorks"),
  heading: t("server.email.composeTestEmail.emailFromValenceWorks"),
  paragraphs: [t("server.email.composeTestEmail.thisIsTheTest", { server })],
  action: null,
  afterAction: [],
});

export { composeTestEmail };
