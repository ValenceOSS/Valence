import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { describeArrival } from "@ValenceServer/webhooks/describeArrival";
import { describeSpan } from "@ValenceServer/webhooks/describeSpan";
import { appriseMessageFor } from "@ValenceServer/webhooks/appriseMessageFor";
import { discordEmbedFor } from "@ValenceServer/webhooks/discordEmbedFor";
import { discordMentionsOf } from "@ValenceServer/webhooks/discordMentionsOf";
import { gotifyMessageFor } from "@ValenceServer/webhooks/gotifyMessageFor";
import { pushoverMessageFor } from "@ValenceServer/webhooks/pushoverMessageFor";
import { slackMessageFor } from "@ValenceServer/webhooks/slackMessageFor";
import { telegramMessageFor } from "@ValenceServer/webhooks/telegramMessageFor";
import { webhookNoticeFor } from "@ValenceServer/webhooks/webhookNoticeFor";
import { VALENCE_BRAND } from "@ValenceServer/webhooks/VALENCE_BRAND";
import type { WebhookBrand } from "@ValenceServer/webhooks/WebhookBrand";
import type { PosterAttachment } from "@ValenceServer/webhooks/fetchPosterAttachment";
import { settingsInAddress } from "@ValenceContracts/functions/settingsInAddress";
import {
  CUSTOM_WEBHOOK_CONTENT_TYPES,
  WEBHOOK_ADDRESS_SETTINGS,
} from "@ValenceContracts/schemas/Webhook";
import { DEFAULT_CUSTOM_WEBHOOK } from "@ValenceContracts/constants/DEFAULT_CUSTOM_WEBHOOK";
import { renderWebhookTemplate } from "@ValenceContracts/functions/renderWebhookTemplate";
import { customValuesFor } from "@ValenceServer/webhooks/customValuesFor";
import { templateProblemKey } from "@ValenceServer/webhooks/templateProblemKey";
import { isListenedTo } from "@ValenceServer/webhooks/isListenedTo";
import { nameOfItem } from "@ValenceServer/webhooks/nameOfItem";
import { nameOfViewer } from "@ValenceServer/webhooks/nameOfViewer";
import { deviceInASentence } from "@ValenceServer/webhooks/deviceInASentence";
import type { PlaybackMode } from "@ValenceContracts/functions/describePlaybackMode";
import type {
  CustomWebhook,
  WebhookPayload,
  WebhookPreset,
} from "@ValenceContracts/schemas/Webhook";
import { t } from "@ValenceI18n/t";
import { nameOfAsker } from "@ValenceContracts/functions/nameOfAsker";

const HOW_PLAYED: Record<PlaybackMode, string> = {
  DirectPlay: t("server.webhooks.formatWebhookBody.sentAsItLies"),
  Remux: "repackaged but not re-encoded",
  DirectStream: t("server.webhooks.formatWebhookBody.withOnlyTheSoundConverted"),
  Transcode: "transcoded",
};

type WebhookRequestBody = {
  body: string;
  contentType: string;
  problem?: string;
};

type WebhookReceiver = {
  brand?: WebhookBrand;
  address?: string;
  poster?: PosterAttachment | null;
  custom?: CustomWebhook | null;
};

/**
 * Writes what happened as one sentence, for the chat services that show a line rather than render a
 * payload — a delivery nobody can read on a phone is a delivery that may as well not have been sent.
 *
 * @param payload - What happened.
 * @returns The sentence to send.
 */
const sentenceFor = (payload: WebhookPayload, serverName: string): string => {
  switch (payload.event) {
    case "webhook.test": {
      return t("server.webhooks.testSentence", { server: serverName });
    }

    case "job.completed": {
      return payload.data.subjectName === null
        ? t("common.labelFinished", { label: payload.data.label })
        : t("server.webhooks.formatWebhookBody.labelForSubjectFinished", {
            label: payload.data.label,
            subject: payload.data.subjectName,
          });
    }

    case "job.failed": {
      return payload.data.subjectName === null
        ? t("server.webhooks.formatWebhookBody.labelFailed", {
            label: payload.data.label,
            reason: payload.data.reason,
          })
        : t("server.webhooks.formatWebhookBody.labelForSubjectFailed", {
            label: payload.data.label,
            subject: payload.data.subjectName,
            reason: payload.data.reason,
          });
    }

    case "library.scanned": {
      const said = payload.data.libraries.map((one) => {
        const counts = [
          t("server.jobs.phase.arrived", { count: one.added }),
          t("common.count.updated", { count: one.updated }),
          t("common.count.removed", { count: one.removed }),
          ...(one.failed === 0 ? [] : [t("common.count.unreadable", { count: one.failed })]),
        ];
        const named = one.arrived.map(describeArrival).join(", ");
        const listed =
          one.arrivedNotListed === 0
            ? named
            : t("server.webhooks.formatWebhookBody.namedAndMore", {
                named,
                count: one.arrivedNotListed.toString(),
              });
        const titles = one.arrived.length === 0 ? "" : `\n${listed}`;

        return `${one.libraryName}: ${counts.join(", ")}${titles}`;
      });

      return said.join("\n");
    }

    case "catalogue.unreachable": {
      return t("server.webhooks.formatWebhookBody.theCatalogueCouldNotBeReached");
    }

    case "catalogue.reachable": {
      return t("server.webhooks.formatWebhookBody.theCatalogueCanBeReachedAgain");
    }

    case "transcoder.unreachable": {
      return t("server.webhooks.formatWebhookBody.theTranscoderCouldNotBeReached", {
        reason: payload.data.reason,
      });
    }

    case "transcoder.reachable": {
      return t("server.webhooks.formatWebhookBody.theTranscoderIsAnsweringAgainNothing");
    }

    case "requests.unreachable": {
      return t("server.webhooks.formatWebhookBody.theRequestsServiceCouldNotBe", {
        reason: payload.data.reason,
      });
    }

    case "requests.reachable": {
      return t("server.webhooks.formatWebhookBody.theRequestsServiceIsAnsweringAgain");
    }

    case "requests.vpnDown": {
      return t("server.webhooks.formatWebhookBody.vpnDown", {
        reason: payload.data.reason,
      });
    }

    case "requests.indexerFailing": {
      return t("server.webhooks.formatWebhookBody.theIndexerNameKeepsFailingProblem", {
        name: payload.data.name,
        problem: payload.data.problem,
      });
    }

    case "requests.indexerWorking": {
      return t("server.webhooks.formatWebhookBody.theIndexerNameIsAnsweringAgain", {
        name: payload.data.name,
      });
    }

    case "requests.downloadStarted": {
      return t("server.webhooks.formatWebhookBody.titleWasSentToClient", {
        title: payload.data.title,
        client: payload.data.client,
      });
    }

    case "requests.downloadFailed": {
      return t("server.webhooks.formatWebhookBody.titleFailedInClientProblem", {
        title: payload.data.title,
        client: payload.data.client,
        problem: payload.data.problem,
      });
    }

    case "requests.made": {
      return t("server.webhooks.formatWebhookBody.requestedByAskedForTheKindTitle", {
        requestedBy: nameOfAsker({
          profileName: payload.data.profileName,
          household: payload.data.requestedBy,
        }),
        kind: payload.data.kind,
        title: payload.data.title,
      });
    }

    case "requests.approved": {
      return payload.data.approvedBy === null
        ? t("server.webhooks.formatWebhookBody.titleWasApprovedAsItWas", {
            title: payload.data.title,
          })
        : t("server.webhooks.formatWebhookBody.approvedByApprovedTitle", {
            approvedBy: payload.data.approvedBy,
            title: payload.data.title,
          });
    }

    case "requests.refused": {
      return payload.data.reason === null
        ? t("server.webhooks.formatWebhookBody.titleWasRefused", { title: payload.data.title })
        : t("server.webhooks.formatWebhookBody.titleWasRefusedReason", {
            title: payload.data.title,
            reason: payload.data.reason,
          });
    }

    case "requests.chosen": {
      return t("server.webhooks.formatWebhookBody.releaseWasChosenForTitle", {
        release: payload.data.release,
        title: payload.data.title,
      });
    }

    case "requests.filed": {
      return t("server.webhooks.formatWebhookBody.titleWasFiledIntoFolder", {
        title: payload.data.title,
        folder: payload.data.folder,
      });
    }

    case "requests.available": {
      const ready = {
        title: payload.data.title,
        requestedBy: nameOfAsker({
          profileName: payload.data.profileName,
          household: payload.data.requestedBy,
        }),
      };

      switch (payload.data.request?.kind) {
        case "artist":
        case "album":
        case "song":
          return t("server.webhooks.formatWebhookBody.titleIsReadyToListenToAsRequested", ready);
        case "book":
        case "bookSeries":
          return t("server.webhooks.formatWebhookBody.titleIsReadyToReadAsRequested", ready);
        case "film":
        case "series":
        case undefined:
          return t("server.webhooks.formatWebhookBody.titleIsReadyToWatchAs", ready);
      }
    }

    case "requests.vpnUp": {
      const where = [payload.data.publicAddress, payload.data.country].filter(
        (part) => part !== null,
      );

      return where.length === 0
        ? t("server.webhooks.formatWebhookBody.vpnUp")
        : t("server.webhooks.formatWebhookBody.vpnUpFrom", {
            address: where.join(", "),
          });
    }

    case "job.stalled": {
      return payload.data.everSucceeded
        ? `${payload.data.label} has failed every time it has run since it last worked — ${payload.data.failures.toString()} attempts, most recently: ${payload.data.reason}`
        : `${payload.data.label} has never once succeeded — ${payload.data.failures.toString()} attempts, most recently: ${payload.data.reason}`;
    }

    case "job.working": {
      return t("server.webhooks.formatWebhookBody.labelHasRunWithoutFailingNothing", {
        label: payload.data.label,
      });
    }

    case "audiobooks.seriesNews": {
      const { title, series, releaseDate, change } = payload.data;

      return releaseDate === null
        ? t("server.webhooks.formatWebhookBody.titleIsNewInSeries", { title, series })
        : change === "added"
          ? t("server.webhooks.formatWebhookBody.titleIsNewInSeriesOutOn", {
              title,
              series,
              date: releaseDate,
            })
          : t("server.webhooks.formatWebhookBody.titleInSeriesIsNowOutOn", {
              title,
              series,
              date: releaseDate,
            });
    }

    case "disk.low": {
      return t("server.webhooks.formatWebhookBody.mountPointIsRunningOutOfRoom", {
        mountPoint: payload.data.mountPoint,
        availableBytes: formatBytes(payload.data.availableBytes),
        totalBytes: formatBytes(payload.data.totalBytes),
      });
    }

    case "disk.recovered": {
      return t("server.webhooks.formatWebhookBody.mountPointHasRoomAgainAvailableBytesFree", {
        mountPoint: payload.data.mountPoint,
        availableBytes: formatBytes(payload.data.availableBytes),
      });
    }

    case "auth.succeeded": {
      const { name, address } = payload.data;
      const deviceLabel = deviceInASentence(payload.data);

      return address === null
        ? t("server.webhooks.formatWebhookBody.nameSignedInOnDevice", { name, deviceLabel })
        : t("server.webhooks.formatWebhookBody.nameSignedInOnDeviceFromAddress", {
            name,
            deviceLabel,
            address,
          });
    }

    case "profile.chosen": {
      const { address } = payload.data;
      const deviceLabel = deviceInASentence(payload.data);
      const name = nameOfAsker({
        profileName: payload.data.profileName,
        household: payload.data.accountName,
      });

      return address === null
        ? t("server.webhooks.formatWebhookBody.nameIsWatchingOnDevice", { name, deviceLabel })
        : t("server.webhooks.formatWebhookBody.nameIsWatchingOnDeviceFromAddress", {
            name,
            deviceLabel,
            address,
          });
    }

    case "auth.failed": {
      const { identifier, address, reason } = payload.data;
      const deviceLabel = deviceInASentence(payload.data);

      return address === null
        ? t("server.webhooks.formatWebhookBody.signInRefusedOnDevice", {
            identifier,
            deviceLabel,
            reason,
          })
        : t("server.webhooks.formatWebhookBody.signInRefusedOnDeviceFromAddress", {
            identifier,
            deviceLabel,
            address,
            reason,
          });
    }

    case "account.created": {
      return t("server.webhooks.formatWebhookBody.nameNowHasAnAccount", {
        name: payload.data.name,
      });
    }

    case "account.deleted": {
      return t("server.webhooks.formatWebhookBody.nameSAccountWasDeleted", {
        name: payload.data.name,
      });
    }

    case "account.roleChanged": {
      return payload.data.change === "given"
        ? t("server.webhooks.formatWebhookBody.nameWasGivenRole", {
            name: payload.data.name,
            role: payload.data.role,
          })
        : t("server.webhooks.formatWebhookBody.nameNoLongerHasRole", {
            name: payload.data.name,
            role: payload.data.role,
          });
    }

    case "media.added": {
      return t("server.webhooks.formatWebhookBody.itemArrived", {
        item: nameOfItem(payload.data),
        library: payload.data.libraryName,
      });
    }

    case "media.removed": {
      return t("server.webhooks.formatWebhookBody.itemGone", {
        item: nameOfItem(payload.data),
        library: payload.data.libraryName,
      });
    }

    case "playback.started": {
      const isListening = isListenedTo(payload.data.item.kind);
      const started = {
        viewer: nameOfViewer(payload.data),
        item: nameOfItem(payload.data.item),
        how: HOW_PLAYED[payload.data.mode],
      };

      if (payload.data.fromServer !== null) {
        return t(
          isListening
            ? "server.webhooks.formatWebhookBody.startedListeningFromAnotherServer"
            : "server.webhooks.formatWebhookBody.startedWatchingFromAnotherServer",
          started,
        );
      }

      return t(
        isListening
          ? "server.webhooks.formatWebhookBody.startedListening"
          : "server.webhooks.formatWebhookBody.startedWatching",
        { ...started, device: deviceInASentence(payload.data) },
      );
    }

    case "playback.stopped": {
      const { positionSeconds, durationSeconds } = payload.data;
      const watched = { viewer: nameOfViewer(payload.data), item: nameOfItem(payload.data.item) };
      const isListening = isListenedTo(payload.data.item.kind);

      if (positionSeconds === null || durationSeconds === null || durationSeconds === 0) {
        return t(
          isListening ? "server.webhooks.stoppedListening" : "server.webhooks.stoppedWatching",
          watched,
        );
      }

      return t(
        isListening
          ? "server.webhooks.stoppedListeningPartWay"
          : "server.webhooks.stoppedWatchingPartWay",
        { ...watched, percent: Math.round((positionSeconds / durationSeconds) * 100) },
      );
    }

    case "session.started": {
      const opened = {
        viewer: nameOfViewer(payload.data),
        server: serverName,
        device: deviceInASentence(payload.data),
      };

      return payload.data.address === null
        ? t("server.webhooks.openedServerOn", opened)
        : t("server.webhooks.openedServerOnFrom", { ...opened, address: payload.data.address });
    }

    case "session.ended": {
      const span = describeSpan(payload.data.lastedSeconds);
      const closed = {
        viewer: nameOfViewer(payload.data),
        server: serverName,
        device: deviceInASentence(payload.data),
      };

      return span === null
        ? t("server.webhooks.closedServerOn", closed)
        : t("server.webhooks.closedServerOnAfter", { ...closed, span });
    }

    case "plugin.event": {
      return `${payload.data.pluginName}: ${payload.data.title}`;
    }
  }
};

/**
 * A sentence, followed by where to read how to put its problem right where there is somewhere.
 *
 * @param sentence - What happened.
 * @param docs - The docs section about the problem, or nothing.
 * @returns The sentence, with the link where there is one.
 */
const withHowToFix = (sentence: string, docs: string | null): string =>
  docs === null
    ? sentence
    : t("server.webhooks.withHowToFix", {
        sentence: sentence.endsWith(".") ? sentence : `${sentence}.`,
        docs,
      });

/**
 * Writes a delivery in the shape its subscriber expects — the event itself for anything generic, and
 * the message each chat or notification service requires for the rest. The same event, said in
 * whichever way the receiver understands. A Discord message saying a request is ready or refused
 * mentions everybody who asked, where their account carries their Discord ID, and lets nobody else
 * be pinged by it. Settings a service reads from its body, such as a Telegram chat, are taken from
 * the subscription's address. A Custom webhook's body is its own template, filled for the event; a
 * template that cannot be filled is said as the problem rather than sent.
 *
 * @param preset The shape this subscriber expects.
 * @param payload The event being delivered.
 * @param receiver Where the delivery goes, where the receiver can fetch Valence's mark to show beside
 *   the message, if anywhere, the poster to attach for a receiver that cannot fetch it itself, and
 *   a Custom webhook's setup.
 */
const formatWebhookBody = (
  preset: WebhookPreset,
  payload: WebhookPayload,
  { brand = VALENCE_BRAND, address = "", poster = null, custom = null }: WebhookReceiver = {},
): WebhookRequestBody => {
  const settings = settingsInAddress(address, [
    ...WEBHOOK_ADDRESS_SETTINGS[preset].required,
    ...WEBHOOK_ADDRESS_SETTINGS[preset].optional,
  ]);

  switch (preset) {
    case "generic": {
      return { body: JSON.stringify(payload), contentType: "application/json" };
    }

    case "discord": {
      const mentions = discordMentionsOf(payload);
      const embeds = [discordEmbedFor(payload, brand)];

      return {
        body: JSON.stringify(
          mentions.length === 0
            ? { embeds }
            : {
                content: mentions.map((id) => `<@${id}>`).join(" "),
                allowed_mentions: { users: mentions },
                embeds,
              },
        ),
        contentType: "application/json",
      };
    }

    case "slack": {
      const sentence = sentenceFor(payload, brand.name);

      return {
        body: JSON.stringify(slackMessageFor(webhookNoticeFor(payload, brand.name), sentence)),
        contentType: "application/json",
      };
    }

    case "telegram": {
      return {
        body: JSON.stringify(telegramMessageFor(webhookNoticeFor(payload, brand.name), settings)),
        contentType: "application/json",
      };
    }

    case "ntfy": {
      return {
        body: withHowToFix(
          sentenceFor(payload, brand.name),
          "docs" in payload.data ? payload.data.docs : null,
        ),
        contentType: "text/plain",
      };
    }

    case "gotify": {
      return {
        body: JSON.stringify(gotifyMessageFor(webhookNoticeFor(payload, brand.name))),
        contentType: "application/json",
      };
    }

    case "pushover": {
      return {
        body: JSON.stringify(
          pushoverMessageFor(
            webhookNoticeFor(payload, brand.name),
            settings,
            payload.occurredAt,
            poster,
          ),
        ),
        contentType: "application/json",
      };
    }

    case "apprise": {
      return {
        body: JSON.stringify(appriseMessageFor(webhookNoticeFor(payload, brand.name))),
        contentType: "application/json",
      };
    }

    case "custom": {
      const setup = custom ?? DEFAULT_CUSTOM_WEBHOOK;
      const rendered = renderWebhookTemplate(
        setup.template,
        setup.format,
        customValuesFor(payload, brand),
      );
      const contentType = CUSTOM_WEBHOOK_CONTENT_TYPES[setup.format];

      return rendered.problem === null
        ? { body: rendered.body, contentType }
        : { body: "", contentType, problem: t(templateProblemKey(rendered.problem)) };
    }
  }
};

export { formatWebhookBody };
