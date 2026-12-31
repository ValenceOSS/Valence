import type { LiveGuideOffsetScope } from "@ValenceContracts/schemas/LiveGuideOffset";
import type {
  LiveGuide,
  LiveHealth,
  LiveSource,
  NewLiveSource,
  LiveRecording,
  LiveSourceChange,
  XtreamAccount,
  XtreamCategories,
  XtreamLogin,
} from "@ValenceContracts/schemas/LiveTv";
import type { Message } from "@ValenceI18n/MessageSchema";
import type { StoredLiveChannel } from "@ValenceServer/live/LiveTvStore";

type LiveTvService = {
  sources: () => Promise<LiveSource[]>;
  add: (source: NewLiveSource) => Promise<LiveSource>;
  remove: (id: string) => Promise<boolean>;
  refresh: (id: string) => Promise<LiveSource | null>;
  xtreamCategories: (login: XtreamLogin) => Promise<XtreamCategories | Message>;
  recordingsOf: (channelId: string) => Promise<LiveRecording[] | Message | null>;
  recordingAddressOf: (
    channelId: string,
    startsAt: Date,
    endsAt: Date,
  ) => Promise<string | Message | null>;
  accountOf: (sourceId: string) => Promise<XtreamAccount | Message | null>;
  roomFor: (channel: StoredLiveChannel) => Promise<number | null>;
  isXtream: (channel: StoredLiveChannel) => Promise<boolean>;
  xtreamCategoriesOf: (id: string) => Promise<XtreamCategories | Message | null>;
  changeGuide: (id: string, guideUrl: string | null) => Promise<LiveSource | null>;
  change: (id: string, change: LiveSourceChange) => Promise<LiveSource | Message | null>;
  changeLogo: (id: string, logoUrl: string | null) => Promise<LiveSource | null>;
  isEmbedded: (channel: StoredLiveChannel) => Promise<boolean>;
  isFromThePublicInternet: (channel: StoredLiveChannel) => Promise<boolean>;
  refreshAll: () => Promise<number>;
  checkAll: () => Promise<Record<LiveHealth, number>>;
  guide: (
    profileId: string | null,
    from: Date,
    until: Date,
    showsAdult?: boolean,
  ) => Promise<LiveGuide>;
  channel: (id: string) => Promise<StoredLiveChannel | null>;
  keep: (profileId: string, channelId: string) => Promise<boolean>;
  drop: (profileId: string, channelId: string) => Promise<void>;
  offsetGuide: (
    channelId: string,
    scope: LiveGuideOffsetScope,
    minutes: number,
  ) => Promise<number | null>;
};

export type { LiveTvService };
