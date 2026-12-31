import { t } from "@ValenceI18n/t";
import { formatEmailDate } from "@ValenceServer/email/formatEmailDate";
import type { EmailContent } from "@ValenceServer/email/EmailContent";

type LinkEmailKind = "setupLink" | "passwordReset";

/**
 * Words an email carrying a link — an account's setup link, or a password reset — saying who it is
 * from, what the link does and when it stops working.
 *
 * @param kind - Which link it carries.
 * @param link - Who it is for, the link, when it expires and which server sent it.
 * @param timeZone - The zone to give the expiry in, the server's own when not given.
 * @returns What the email says.
 */
const composeLinkEmail = (
  kind: LinkEmailKind,
  link: { name: string; url: string; expiresAt: Date; server: string },
  timeZone?: string,
): EmailContent => {
  const { name, url, expiresAt, server } = link;
  const expires = t("server.email.composeLinkEmail.theLinkWorksOnceUntil", {
    expiresAt: formatEmailDate(expiresAt, timeZone),
  });

  if (kind === "setupLink") {
    return {
      subject: t("server.email.composeLinkEmail.yourAccountOn", { server }),
      heading: t("server.email.composeLinkEmail.welcomeName", { name }),
      paragraphs: [t("server.email.composeLinkEmail.serverMadeYouAnAccount", { server })],
      action: { label: t("server.email.composeLinkEmail.setUpYourAccount"), url },
      afterAction: [expires],
    };
  }

  return {
    subject: t("server.email.composeLinkEmail.resetYourPasswordOn", { server }),
    heading: t("server.email.composeLinkEmail.helloName", { name }),
    paragraphs: [t("server.email.composeLinkEmail.somebodyAskedToReset", { server })],
    action: { label: t("server.email.composeLinkEmail.chooseANewPassword"), url },
    afterAction: [expires, t("server.email.composeLinkEmail.ifYouDidNotAsk")],
  };
};

export { composeLinkEmail };
