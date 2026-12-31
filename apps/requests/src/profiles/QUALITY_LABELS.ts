import type {
  MusicQuality,
  ReleaseSource,
  Resolution,
} from "@ValenceContracts/schemas/ParsedRelease";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";

const QUALITY_LABELS: Readonly<Record<Resolution | ReleaseSource | MusicQuality, Message>> = {
  "2160p": verbatimMessage("2160p"),
  "1080p": verbatimMessage("1080p"),
  "720p": verbatimMessage("720p"),
  "576p": verbatimMessage("576p"),
  "480p": verbatimMessage("480p"),
  remux: toMessage("requests.profiles.qualityLabels.aRemux"),
  bluray: verbatimMessage("Blu-ray"),
  webdl: toMessage("requests.profiles.qualityLabels.aWebDownload"),
  webrip: toMessage("requests.profiles.qualityLabels.aWebRip"),
  hdtv: verbatimMessage("HDTV"),
  dvd: verbatimMessage("DVD"),
  telesync: toMessage("requests.profiles.qualityLabels.aTelesync"),
  cam: toMessage("requests.profiles.qualityLabels.aCinemaRecording"),
  flac24: verbatimMessage("24-bit FLAC"),
  flac: verbatimMessage("FLAC"),
  alac: verbatimMessage("ALAC"),
  "mp3-320": verbatimMessage("MP3 at 320"),
  "mp3-v0": verbatimMessage("MP3 at V0"),
  aac: verbatimMessage("AAC"),
  opus: verbatimMessage("Opus"),
  "mp3-256": verbatimMessage("MP3 at 256"),
  "mp3-v2": verbatimMessage("MP3 at V2"),
  mp3: verbatimMessage("MP3"),
};

export { QUALITY_LABELS };
