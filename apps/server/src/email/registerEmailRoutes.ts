import { SETTINGS_FOLD_WITHIN_MS } from "@ValenceServer/audit/SETTINGS_FOLD_WITHIN_MS";
import type { RecordAudit } from "@ValenceServer/audit/RecordAudit";
import {
  readEmailRoute,
  saveEmailRoute,
  sendTestEmailRoute,
} from "@ValenceServer/routes/EmailRoute";
import { refuse } from "@ValenceI18n/refuse";
import { toMessage } from "@ValenceI18n/toMessage";
import type { OpenAPIHono } from "@hono/zod-openapi";
import type { Permission } from "@ValenceContracts/schemas/Permission";
import type { EmailService } from "@ValenceServer/email/EmailService";

const MAY_NOT = refuse("common.thatIsForAdministrators");

type EmailRouteOptions = {
  recordAudit?: RecordAudit;
  email: EmailService;
  requires: (headers: Headers, permission: Permission) => Promise<boolean>;
};

/**
 * Puts the email settings on the API for administrators who may change the server's settings:
 * reading them, saving them, and sending a test.
 *
 * @param app - The application to register on.
 * @param options - The email service and how to check a permission.
 */
const registerEmailRoutes = (
  app: OpenAPIHono,
  { email, requires, recordAudit }: EmailRouteOptions,
): void => {
  app.openapi(readEmailRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "server.settings"))) {
      return context.json(MAY_NOT, 403);
    }

    return context.json(await email.setup(), 200);
  });

  app.openapi(saveEmailRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "server.settings"))) {
      return context.json(MAY_NOT, 403);
    }

    const saved = await email.change(context.req.valid("json"));

    await recordAudit?.(
      context,
      "settings.changed",
      null,
      { settings: "email" },
      {
        foldWithinMs: SETTINGS_FOLD_WITHIN_MS,
      },
    );

    return context.json(saved, 200);
  });

  app.openapi(sendTestEmailRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "server.settings"))) {
      return context.json(MAY_NOT, 403);
    }

    const outcome = await email.sendTest(context.req.valid("json").to);

    if (outcome.kind === "sent") {
      return context.json({ sent: true, problem: null }, 200);
    }

    return context.json(
      {
        sent: false,
        problem:
          outcome.kind === "failed"
            ? outcome.problem
            : toMessage("server.email.createEmailService.thereIsNoMailServer"),
      },
      200,
    );
  });
};

export type { EmailRouteOptions };

export { registerEmailRoutes };
