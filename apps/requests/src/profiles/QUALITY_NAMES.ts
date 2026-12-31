import type {
  MusicQuality,
  ReleaseSource,
  Resolution,
} from "@ValenceContracts/schemas/ParsedRelease";
import { QUALITY_LABELS } from "@ValenceRequests/profiles/QUALITY_LABELS";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";

const QUALITY_NAMES: Readonly<Record<Resolution | ReleaseSource | MusicQuality, Message>> = {
  ...QUALITY_LABELS,
  remux: toMessage("requests.profiles.qualityNames.aRemux"),
  webdl: toMessage("requests.profiles.qualityNames.aWebDownload"),
  webrip: toMessage("requests.profiles.qualityNames.aWebRip"),
  telesync: toMessage("requests.profiles.qualityNames.aTelesync"),
  cam: toMessage("requests.profiles.qualityNames.aCinemaRecording"),
};

export { QUALITY_NAMES };
