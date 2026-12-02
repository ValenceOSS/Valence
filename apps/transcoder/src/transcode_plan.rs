use std::borrow::Cow;
use std::fmt::Write as _;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::devices::Vendor;
use crate::media::{ColourMetadata, VideoRange};

/// A hardware acceleration backend the host may offer.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum HardwareAccel {
    None,
    Vaapi,
    Qsv,
    Nvenc,
    Amf,
    VideoToolbox,
    Rkmpp,
    MediaFoundation,
}

/// Which side of the line a machine is on, as far as a hardware pipeline cares.
///
/// The backends split along this line and no other. On Windows, `QSV`, `AMF` and Media Foundation sit
/// on Direct3D 11, which every vendor's driver there provides; everywhere else `QSV` sits on `VAAPI`
/// and the other two have no pipeline at all. Passed in rather than read inside, so a test on a Mac can ask what a Windows
/// machine would run (VAL-338).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Platform {
    Unix,
    Windows,
}

impl Platform {
    /// The platform this binary was built for.
    pub const CURRENT: Self = if cfg!(windows) {
        Self::Windows
    } else {
        Self::Unix
    };
}

impl HardwareAccel {
    /// What an operator calls this backend, for a line somebody has to read.
    ///
    /// The debug spelling is not it: `Vaapi` and `Qsv` are how Rust writes a
    /// variant, and every one of these is an initialism its vendor writes in
    /// capitals.
    #[must_use]
    pub fn word(self) -> &'static str {
        match self {
            Self::None => "software",
            Self::Vaapi => "VAAPI",
            Self::Qsv => "QSV",
            Self::Nvenc => "NVENC",
            Self::Amf => "AMF",
            Self::VideoToolbox => "VideoToolbox",
            Self::Rkmpp => "RKMPP",
            Self::MediaFoundation => "Media Foundation",
        }
    }

    /// Whether this backend can run on a platform at all, so a machine is not
    /// asked to prove one that has no pipeline there. `AMF` runs on Windows
    /// only: on Linux AMD goes through `VAAPI`, and AMF there would need the
    /// closed `amdgpu-pro` driver. Media Foundation is Windows' own.
    #[must_use]
    pub fn runs_on(self, platform: Platform) -> bool {
        !(matches!(self, Self::Amf | Self::MediaFoundation) && platform == Platform::Unix)
    }

    /// The `-hwaccel` value `FFmpeg` expects, if any.
    #[must_use]
    pub fn ffmpeg_flag(self) -> Option<&'static str> {
        match self {
            Self::None => None,
            Self::Vaapi => Some("vaapi"),
            Self::Qsv => Some("qsv"),
            Self::Nvenc => Some("cuda"),
            Self::Amf | Self::MediaFoundation => Some("d3d11va"),
            Self::VideoToolbox => Some("videotoolbox"),
            Self::Rkmpp => Some("rkmpp"),
        }
    }
}

/// What a segment is wrapped in.
///
/// A property of the treatment rather than of Valence. Transport streams were the
/// one global answer for a while because a copied open-GOP HEVC film stopped
/// twenty-three seconds in as fragmented MP4 — but the container was never the
/// fault. Measured against that same film: HEVC Main 10 in fragmented MP4 plays
/// every frame when its segments open on an IDR, and stops when they open on a
/// CRA carrying pictures that reference the GOP before it. See
/// [`crate::keyframes::Cut::is_safe`], which is where those cuts are refused,
/// and VAL-124.
///
/// So fragmented MP4 is the default, and the reasons to want it are the ones
/// transport streams cannot give: AV1 has no practical mapping into TS at all,
/// nor do Opus and FLAC, and Apple's HLS authoring rules require fMP4 for HEVC,
/// which is the whole native path on iOS and tvOS.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum SegmentContainer {
    /// Fragmented MP4, described by an `EXT-X-MAP` and an initialisation
    /// segment every run rewrites.
    #[default]
    Fmp4,
    /// MPEG-TS, for a client that cannot take fragmented MP4.
    ///
    /// Kept reachable rather than kept as the default: a segment carries its
    /// own timing, so there is no initialisation segment to fetch first, and
    /// some devices accept nothing else. See VAL-115.
    MpegTs,
}

impl SegmentContainer {
    /// What a segment of this container is called on disk.
    #[must_use]
    pub fn extension(self) -> &'static str {
        match self {
            Self::Fmp4 => "m4s",
            Self::MpegTs => "ts",
        }
    }

    /// Whether the player has to fetch an initialisation segment first.
    #[must_use]
    pub fn needs_init_segment(self) -> bool {
        matches!(self, Self::Fmp4)
    }
}

/// The initialisation segment a fragmented MP4 playlist points at.
///
/// One per plan rather than one per run: every run of a plan encodes the same
/// treatment, so the parameter sets it describes are the same, and a player
/// that has fetched it once should not have to fetch it again when a seek
/// starts a new run.
pub const INIT_SEGMENT_NAME: &str = "init.mp4";

/// How HDR is converted to SDR.
///
/// Tone mapping needs a filter that can linearise a PQ or HLG transfer curve.
/// `tonemap` alone cannot: it expects linear light, and feeding it PQ-encoded
/// samples produces a washed out picture that looks broken rather than
/// obviously wrong.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ToneMapping {
    /// Jellyfin's `tonemapx`, carried by Valence's own build: BT.2390 in one filter, with SIMD on
    /// x86 and Arm. Preferred to `zscale` because `tonemap`'s Hable curve darkens midtones and
    /// `zscale` drops the HDR metadata on the way in. See VAL-344.
    Tonemapx,
    /// `zscale` plus `tonemap`. The fallback for a build without `tonemapx`, needs libzimg.
    Zscale,
    /// `libplacebo`, which does the whole conversion in one filter.
    Libplacebo,
    /// This build cannot tone map. Colours will be wrong, so callers must say
    /// so rather than pretending the conversion happened.
    ///
    /// The default, because it is what is true before anything has been asked.
    #[default]
    Unavailable,
}

/// The tone mappers a machine has proved, for work that chooses where to convert.
///
/// The software one is always there to fall back on; `tonemap_opencl` is there only where the
/// start-up probe ran it. Made from a bare [`ToneMapping`] it has not been proved, which
/// is what a caller with nothing else to go on should assume.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct ProvedToneMappers {
    pub software: ToneMapping,
    pub through_opencl: bool,
}

impl From<ToneMapping> for ProvedToneMappers {
    fn from(software: ToneMapping) -> Self {
        Self {
            software,
            through_opencl: false,
        }
    }
}

/// What should happen to the video stream.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum VideoAction {
    Copy,
    Encode {
        encoder: String,
        max_bitrate_kbps: u32,
        max_width: u32,
        max_height: u32,
        #[serde(default)]
        tone_map: Option<ToneMapping>,
        /// Whether the fields have to be woven back into frames first.
        ///
        /// A source shot as fields is two half pictures taken a fiftieth of a
        /// second apart and stored in one frame. Encoded as it stands, the
        /// two show at once and everything that moved between them comes out
        /// combed. The server decides this, since it is the one that knows the
        /// client cannot weave them itself.
        ///
        /// Absent means progressive, which is what almost everything is.
        #[serde(default)]
        deinterlace: bool,
        /// Whether the picture has to be stretched back to square pixels.
        ///
        /// Standard definition television was stored in frames whose pixels
        /// are not square, and the shape is carried beside the picture rather
        /// than in it. A client that cannot read that shape shows the film too
        /// narrow or too wide, and the encode is being done for that client, so
        /// it is done to the pixels rather than left as a note about them.
        ///
        /// Absent means the pixels are already square, which is 98% of a
        /// library.
        #[serde(default)]
        square_pixels: bool,
    },
}

/// What should happen to the audio stream.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum AudioAction {
    Copy,
    Encode {
        encoder: String,
        channels: u8,
        max_bitrate_kbps: u32,
    },
}

/// What happens to one audio track in a file being kept.
///
/// Per track rather than per file, which is the whole difference between this and
/// [`AudioAction`]. A session sends one track, so one decision covers it; a file somebody keeps
/// holds every track it had, and a 7.1 lossless track and a stereo commentary want opposite
/// answers. A single `-c:a` would give them the same one.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum AudioCarry {
    Copy {
        stream_index: u32,
    },
    Encode {
        stream_index: u32,
        encoder: String,
        channels: u8,
        max_bitrate_kbps: u32,
    },
}

impl AudioCarry {
    /// Which stream this decision is about, as ffprobe numbers it.
    #[must_use]
    pub fn stream_index(&self) -> u32 {
        match self {
            Self::Copy { stream_index } | Self::Encode { stream_index, .. } => *stream_index,
        }
    }
}

/// Everything a file being kept carries beyond its picture.
///
/// A remux holds more than video, and a naive re-encode drops all of it silently: every audio
/// track but one, every subtitle track, the chapters, and the colour metadata that is the
/// difference between a 4K film and a grey one. Each of those is a regression nobody notices until
/// later, so they are named here and carried deliberately rather than left to whatever ffmpeg does
/// unasked.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrackCarry {
    #[serde(default)]
    pub audio: Vec<AudioCarry>,
    #[serde(default)]
    pub subtitle_stream_indexes: Vec<u32>,
    #[serde(default)]
    pub colour: ColourMetadata,
    /// Whether to carry the chapters and the container-level tags across.
    ///
    /// On for anything replacing a library original, where losing the chapter marks would lose
    /// something segment detection already reads. Off is here for a sixty second sample, which has
    /// no chapters worth speaking of and whose tags would name the whole film.
    #[serde(default)]
    pub keeps_chapters: bool,
}

/// How a subtitle stream is delivered.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum SubtitleAction {
    /// Nothing to do: no subtitles, or the client renders them itself.
    None,
    /// Draw the subtitles onto the frames.
    ///
    /// Required when the client cannot render the format, and unavoidable for
    /// bitmap formats, which cannot be converted to text at all.
    BurnIn {
        /// Which subtitle stream, counting only the subtitle streams.
        ///
        /// Not the stream's index in the container: both the `subtitles`
        /// filter's `si=` and the `[0:s:N]` specifier count subtitles alone, so
        /// a file whose only subtitles sit at container index 2 wants nought
        /// here. Passing the container index produced a filtergraph that
        /// matched no streams and a film that would not play.
        subtitle_index: u32,
        is_image_based: bool,
        /// A text subtitle file kept beside the film, drawn instead of one of
        /// the film's own streams; `subtitle_index` then counts the file's.
        #[serde(
            default,
            skip_serializing_if = "Option::is_none",
            deserialize_with = "crate::path_map::deserialize_optional"
        )]
        subtitle_file: Option<String>,
    },
}

/// Which of a film's streams a session's segments carry.
///
/// A browser buffers audio and video that arrive together in one buffer, and
/// Chromium divides each new segment between them by what is already held: after
/// a quiet stretch it counts most of a large copied segment as audio, which has a
/// twelfth of the room video has, and refuses it. Sent apart, each gets its own
/// buffer and its own limit. See VAL-307.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Track {
    /// Picture and sound in the same segments.
    #[default]
    Both,
    /// The picture alone.
    Video,
    /// The sound alone.
    Audio,
}

/// Everything that decides what bytes come out, and therefore everything the
/// session cache is keyed on.
///
/// The output directory is deliberately absent: it is derived from this
/// specification's own hash, so two requests that would produce identical
/// output share a session rather than transcoding twice. Including the
/// directory would defeat that.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionSpec {
    #[serde(deserialize_with = "crate::path_map::deserialize_input")]
    pub input_path: String,
    pub start_seconds: u32,
    pub segment_seconds: u32,
    pub hardware_accel: HardwareAccel,
    pub video: VideoAction,
    pub audio: AudioAction,
    /// Which audio stream to take, as ffprobe numbers it.
    ///
    /// Absent means whichever the container marks as default, which is what a
    /// viewer who has expressed no preference should get. Part of the session
    /// key, so choosing a different language produces a different session
    /// rather than quietly reusing the first one.
    #[serde(default)]
    pub audio_stream_index: Option<u32>,
    #[serde(default = "SubtitleAction::none")]
    pub subtitles: SubtitleAction,
    /// The source picture's size, when the caller knows it.
    ///
    /// A hardware scaler is given the exact output size rather than an
    /// expression: `scale_vt` takes no `force_original_aspect_ratio`, and what
    /// the others accept in that field differs between them and between
    /// `FFmpeg` releases. Working the size out here keeps one answer for every
    /// backend and lets it be tested without a GPU.
    ///
    /// Absent means the size is unknown, and a chain that would need to resize
    /// stays on the software filter rather than guessing.
    #[serde(default)]
    pub source_size: Option<(u32, u32)>,
    /// What to wrap the segments in.
    ///
    /// Negotiated rather than fixed, because it is a fact about the client:
    /// what it will accept is the only thing that decides it. Absent means
    /// fragmented MP4, so a caller written before this existed keeps working
    /// and gets the container that carries the most.
    #[serde(default)]
    pub container: SegmentContainer,
    /// What the source video is, where the caller knows it.
    ///
    /// Read only when copying, and only to tag the output. A copied HEVC stream
    /// must be marked `hvc1` in fragmented MP4 and a copied H.264 one `avc1`:
    /// `hev1` and `avc3` are the other legal markings, they put the parameter
    /// sets where some players will not look, and a player given one shows a
    /// black picture and plays the sound. Absent means the tag is left alone,
    /// which is right for every codec that has only one.
    #[serde(default)]
    pub source_video_codec: Option<String>,
    /// How the source picture's samples are laid out, as ffprobe names it, where the media
    /// service has read it.
    ///
    /// Not sent by the server: the media service reads it itself for a session about to decode
    /// on a graphics chip, since a picture the chip cannot decode comes out as its garbage rather
    /// than as an error. See [`crate::device_decode::device_decodes`].
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_pixel_format: Option<String>,
    /// The graphics device the picture is decoded on, once the session has been given one.
    ///
    /// Not sent by the server: the media service settles it when it places the session, so the
    /// decoder asked about is that device's, and a refusal on another card is not held against it.
    /// Absent means any device this machine has, whichever refused.
    #[serde(skip)]
    pub decoded_on: Option<String>,
    /// The ceiling to encode under should a copy turn out to be impossible, where the server
    /// worked one out.
    ///
    /// A copy is asked for at the source's own bitrate, which suits copying and nothing else. When
    /// the keyframes rule a copy out, the picture is encoded as H.264 instead, and an H.264 encode
    /// of an HEVC film at the HEVC film's bitrate has about three fifths of the bits it needs. The
    /// server reckons encodes against the codecs on both sides; this is its figure for this one.
    /// Absent means a server that does not send it, and the source's own bitrate is used as before.
    #[serde(default)]
    pub fallback_bitrate_kbps: Option<u32>,
    /// Which streams the segments carry.
    ///
    /// Absent means both, which is what every caller outside the media service
    /// asks for: splitting a session into its picture and its sound is decided
    /// here, where the segments are made.
    #[serde(default)]
    pub track: Track,
    /// What kind of HDR the source is, where it is being converted to SDR.
    ///
    /// Asked because the device tone mappers do not all take every kind: Intel's VPP converts
    /// HDR10 alone, and a fixed peak switches off Dolby Vision's per-scene brightness. Absent
    /// means HDR10, which is what every session was taken to be before this was sent. See
    /// [`HardwareAccel::tone_map_for`].
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_range: Option<VideoRange>,
    /// The range beneath a Dolby Vision layer, which is what a decoder that ignores the layer
    /// sees: HDR10 for profile 8.1, nothing beneath it for profile 5. The same as
    /// [`Self::source_range`] for everything else.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_range_base: Option<VideoRange>,
    /// Whether the client starts a picture only from an IDR keyframe.
    ///
    /// Firefox's Media Source drops everything after a buffer reset until an
    /// IDR, so a copy whose keyframes are anything else plays its first segment
    /// and freezes. Asked for, a copy of such a source is encoded instead; see
    /// [`crate::idr_keyframes`]. Absent means false, which is every client that
    /// takes any keyframe.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub needs_idr_keyframes: bool,
}

impl SessionSpec {
    /// What this session is being asked to do, in one line for a log.
    ///
    /// A transcode that fails is read about after the fact, and "which file,
    /// to what, on what encoder" is the first question anybody asks.
    #[must_use]
    pub fn summary(&self) -> String {
        let video = match &self.video {
            VideoAction::Copy => "video=copy".to_owned(),
            VideoAction::Encode { encoder, .. } => format!("video={encoder}"),
        };

        let audio = match &self.audio {
            AudioAction::Copy => "audio=copy".to_owned(),
            AudioAction::Encode {
                encoder, channels, ..
            } => format!("audio={encoder}/{channels}ch"),
        };

        let subtitles = match &self.subtitles {
            SubtitleAction::None => "subs=none",
            SubtitleAction::BurnIn { .. } => "subs=burnIn",
        };

        let summary = format!(
            "{video} {audio} {subtitles} accel={:?} container={:?} from={}s",
            self.hardware_accel, self.container, self.start_seconds
        );

        match self.track {
            Track::Both => summary,
            Track::Video => format!("{summary} track=video"),
            Track::Audio => format!("{summary} track=audio"),
        }
    }

    /// The picture of this session, on its own.
    #[must_use]
    pub fn video_alone(&self) -> Self {
        Self {
            track: Track::Video,
            ..self.clone()
        }
    }

    /// The sound of this session, on its own and in segments of `segment_seconds`.
    ///
    /// Everything about the picture is set aside, so every quality of the same
    /// film shares one directory of sound rather than making it again for each.
    #[must_use]
    pub fn audio_alone(&self, segment_seconds: u32) -> Self {
        Self {
            segment_seconds,
            hardware_accel: HardwareAccel::None,
            video: VideoAction::Copy,
            subtitles: SubtitleAction::None,
            source_size: None,
            source_video_codec: None,
            fallback_bitrate_kbps: None,
            track: Track::Audio,
            needs_idr_keyframes: false,
            ..self.clone()
        }
    }

    /// Adds which streams the segments carry to an address being worked out.
    ///
    /// Left out for both, so a session that carries both keeps the address it had
    /// before sessions could be split, and the segments already made for it.
    fn hash_track(&self, hasher: &mut Sha256) {
        if self.track != Track::Both {
            hasher.update(format!("{:?}", self.track).as_bytes());
        }
    }

    /// Hashes the ceiling a copy would be encoded under, should it have to be.
    ///
    /// Two viewers asking to copy the same film share its segments, and a copy that turns out to be
    /// impossible is encoded once for both. Without this a client that stated a lower ceiling would
    /// join an encode made for one that stated none, and be sent more than it said it could take.
    /// Only a copy carries one, and a spec without it hashes as it always did.
    fn hash_fallback_bitrate(&self, hasher: &mut Sha256) {
        if let (VideoAction::Copy, Some(kbps)) = (&self.video, self.fallback_bitrate_kbps) {
            hasher.update(b"fallback-bitrate");
            hasher.update(kbps.to_be_bytes());
        }
    }

    /// Hashes how an Intel encode is made, for a session encoded with `VAAPI` or `QSV`; see
    /// [`INTEL_ENCODE_RECIPE`]. Every other session hashes nothing more, so its segments
    /// keep their address.
    fn hash_intel_encode(&self, hasher: &mut Sha256) {
        if let VideoAction::Encode { encoder, .. } = &self.video {
            if VAAPI_ENCODERS.contains(&encoder.as_str())
                || QSV_ENCODERS.contains(&encoder.as_str())
            {
                hasher.update(b"intel-encode");
                hasher.update(INTEL_ENCODE_RECIPE.to_be_bytes());
            }
        }
    }

    /// Adds a client's need for IDR keyframes to an address being worked out.
    ///
    /// Such a session may be encoded where any other would be copied, so it
    /// cannot share their segments. Left out when not asked for, and for every
    /// codec the need does not change, so those sessions keep sharing one
    /// address with every other client's.
    fn hash_idr_keyframes(&self, hasher: &mut Sha256) {
        if self.needs_idr_keyframes
            && self
                .source_video_codec
                .as_deref()
                .is_some_and(crate::idr_keyframes::applies_to)
        {
            hasher.update(b"idr-keyframes");
        }
    }

    /// Hashes how a session converts HDR, where it does.
    ///
    /// The filters a tone map runs, and the kind of HDR they are told the source
    /// is, both change the picture without changing anything else hashed here.
    /// Without this, segments made by an older recipe, or for a source taken to
    /// be another kind of HDR, would be handed back as these. A session that does
    /// not convert hashes nothing more, so its segments keep their address.
    fn hash_tone_mapping(&self, hasher: &mut Sha256) {
        if !matches!(
            self.video,
            VideoAction::Encode {
                tone_map: Some(_),
                ..
            }
        ) {
            return;
        }

        hasher.update(TONE_MAP_RECIPE.to_be_bytes());
        hasher.update(format!("{:?}", self.source_range).as_bytes());
        hasher.update(format!("{:?}", self.source_range_base).as_bytes());
    }
}

impl SubtitleAction {
    #[must_use]
    fn none() -> Self {
        Self::None
    }

    /// How this treatment of subtitles names a session's output.
    ///
    /// A subtitle file adds its path; without one this is the wording every
    /// session was named by before subtitles could come from a file, so the
    /// segments already made for them are still found.
    #[must_use]
    fn addressed(&self) -> String {
        match self {
            Self::None => "None".to_owned(),
            Self::BurnIn {
                subtitle_index,
                is_image_based,
                subtitle_file,
            } => {
                let drawn = format!(
                    "BurnIn {{ subtitle_index: {subtitle_index}, is_image_based: {is_image_based} }}"
                );

                subtitle_file
                    .as_ref()
                    .map_or(drawn.clone(), |file| format!("{drawn} {file}"))
            }
        }
    }

    /// The file a text subtitle is drawn from, and which of its subtitle
    /// streams: the film itself, or the file kept beside it.
    #[must_use]
    fn text_source<'a>(&'a self, input_path: &'a str) -> Option<(&'a str, u32)> {
        match self {
            Self::BurnIn {
                subtitle_index,
                is_image_based: false,
                subtitle_file,
            } => Some((
                subtitle_file.as_deref().unwrap_or(input_path),
                *subtitle_index,
            )),
            _ => None,
        }
    }

    /// Whether drawing these subtitles needs a filter graph rather than a
    /// simple filter chain.
    ///
    /// Bitmap subtitles are a second video stream that has to be composited,
    /// which `-vf` cannot express.
    #[must_use]
    pub fn needs_filter_graph(&self) -> bool {
        matches!(
            self,
            Self::BurnIn {
                is_image_based: true,
                ..
            }
        )
    }
}

/// Which recipe converted a session's HDR to SDR.
///
/// Part of a converting session's address, so a change to the tone mapping
/// filters gives every such session new segments rather than serving the ones
/// an older recipe made for ever.
///
/// **Raise this whenever the way HDR is converted changes.** Sessions that do
/// not convert are not addressed by it, so their segments are kept.
const TONE_MAP_RECIPE: u32 = 2;

impl SessionSpec {
    /// Whether a graphics chip can decode this session's source picture.
    ///
    /// A source whose pixel format was not read is taken to be decodable, as every source was.
    #[must_use]
    pub fn decodes_on_a_device(&self) -> bool {
        crate::device_decode::device_decodes(
            self.decoded_on.as_deref(),
            Some(self.hardware_accel),
            self.source_video_codec.as_deref(),
            self.source_pixel_format.as_deref(),
        )
    }

    /// Whether every graphics device this machine has can decode this session's source picture,
    /// which is what its address is reckoned from, so the address is the same before the session
    /// is placed on a device as after.
    fn decodes_on_every_device(&self) -> bool {
        crate::device_decode::device_decodes(
            None,
            Some(self.hardware_accel),
            self.source_video_codec.as_deref(),
            self.source_pixel_format.as_deref(),
        )
    }

    /// A stable identifier for the output this specification produces.
    ///
    /// Content addressed rather than random so that a client reconnecting, or
    /// a second client asking for the same thing, reuses the segments already
    /// on disk. Stable across restarts, which a random id would not be.
    #[must_use]
    pub fn session_id(&self) -> String {
        let mut hasher = Sha256::new();

        hasher.update(self.input_path.as_bytes());
        hasher.update(self.start_seconds.to_be_bytes());
        hasher.update(self.segment_seconds.to_be_bytes());
        hasher.update(format!("{:?}", self.hardware_accel).as_bytes());
        hasher.update(format!("{:?}", self.video).as_bytes());
        hasher.update(format!("{:?}", self.audio).as_bytes());
        hasher.update(format!("{:?}", self.audio_stream_index).as_bytes());
        hasher.update(self.subtitles.addressed().as_bytes());
        hasher.update(format!("{:?}", self.source_size).as_bytes());
        hasher.update(format!("{:?}", self.container).as_bytes());

        if !self.decodes_on_every_device() {
            hasher.update(b"decoded by the processor");
        }
        self.hash_track(&mut hasher);
        self.hash_tone_mapping(&mut hasher);
        self.hash_idr_keyframes(&mut hasher);
        self.hash_fallback_bitrate(&mut hasher);
        self.hash_intel_encode(&mut hasher);

        let digest = hasher.finalize();
        let mut id = String::with_capacity(32);

        for byte in digest.iter().take(16) {
            let _ = write!(id, "{byte:02x}");
        }

        id
    }

    /// Whether a run begins exactly where it is asked to, rather than on the
    /// keyframe before.
    ///
    /// An encode seeks to the frame it is asked for, and sound alone has no
    /// keyframes to land on, so both begin at the time asked. A copied picture
    /// can only begin on a keyframe the source already has. The two are also
    /// cut differently: what begins where it is asked is cut into segments of
    /// equal length, and a copy where its keyframes fall.
    #[must_use]
    pub fn starts_where_sought(&self) -> bool {
        matches!(self.video, VideoAction::Encode { .. }) || self.track == Track::Audio
    }

    /// A stable identifier for the treatment, wherever playback begins.
    ///
    /// Everything [`session_id`](Self::session_id) hashes except where the
    /// viewer joined, which is the whole difference. Two people watching the
    /// same film at the same quality get the same plan even if one started at
    /// the beginning and the other forty minutes in, so the segments one of
    /// them causes to be produced are the segments the other finds waiting.
    ///
    /// This is the address the segments are keyed on. Keying the work on where playback
    /// started is what makes a seek a new transcode of the remainder rather
    /// than a request for a segment.
    #[must_use]
    pub fn plan_id(&self) -> String {
        let mut hasher = Sha256::new();

        hasher.update(self.input_path.as_bytes());
        hasher.update(self.segment_seconds.to_be_bytes());
        hasher.update(format!("{:?}", self.hardware_accel).as_bytes());
        hasher.update(format!("{:?}", self.video).as_bytes());
        hasher.update(format!("{:?}", self.audio).as_bytes());
        hasher.update(format!("{:?}", self.audio_stream_index).as_bytes());
        hasher.update(self.subtitles.addressed().as_bytes());
        hasher.update(format!("{:?}", self.source_size).as_bytes());
        hasher.update(format!("{:?}", self.container).as_bytes());

        if !self.decodes_on_every_device() {
            hasher.update(b"decoded by the processor");
        }
        self.hash_track(&mut hasher);
        self.hash_tone_mapping(&mut hasher);
        self.hash_idr_keyframes(&mut hasher);
        self.hash_fallback_bitrate(&mut hasher);
        self.hash_intel_encode(&mut hasher);

        let digest = hasher.finalize();
        let mut id = String::with_capacity(32);

        for byte in digest.iter().take(16) {
            let _ = write!(id, "{byte:02x}");
        }

        id
    }

    /// Whether this specification asks for hardware acceleration.
    #[must_use]
    pub fn uses_hardware(&self) -> bool {
        self.hardware_accel != HardwareAccel::None
    }

    /// The same specification with hardware acceleration removed.
    ///
    /// Used for the single automatic retry when a hardware encoder fails.
    /// A machine whose GPU is busy, or whose driver has fallen over, should
    /// still play the film.
    #[must_use]
    pub fn without_hardware(&self) -> Self {
        let video = match &self.video {
            VideoAction::Copy => VideoAction::Copy,
            VideoAction::Encode {
                encoder,
                max_bitrate_kbps,
                max_width,
                max_height,
                tone_map,
                deinterlace,
                square_pixels,
            } => VideoAction::Encode {
                encoder: software_equivalent(encoder).to_owned(),
                max_bitrate_kbps: *max_bitrate_kbps,
                max_width: *max_width,
                max_height: *max_height,
                tone_map: *tone_map,
                deinterlace: *deinterlace,
                square_pixels: *square_pixels,
            },
        };

        Self {
            hardware_accel: HardwareAccel::None,
            video,
            ..self.clone()
        }
    }
}

/// The filter chain that converts HDR to SDR.
///
/// The `zscale` route linearises the transfer curve, converts primaries to
/// BT.709, tone maps in linear light, then re-encodes the BT.709 curve. Each
/// step matters: skipping the linearisation is what produces the washed out
/// picture people recognise as "HDR played wrong". It linearises against 203 nits, the SDR
/// white every other mapper here and the browser's own player use, so it is no darker than they
/// are; only its curve differs, since the stock `tonemap` has no BT.2390.
///
/// `tonemapx` and `libplacebo` are both told BT.2390 with the spec's knee of 0.5 rather than
/// the 1.0 both default to, which starts the highlights rolling off at about 88 nits rather than
/// 36. `tonemapx` is also given a fixed 1000-nit peak, as Jellyfin gives it, so a file's own
/// `MaxCLL` cannot darken it. Measured against the shipped build, that puts 20, 50 and 100 nits
/// where BT.2408 says they belong and diffuse white at 0.79 of SDR white, where Hable left it at
/// 0.51. See VAL-344.
#[must_use]
pub fn tone_map_filter(method: ToneMapping) -> Option<&'static str> {
    match method {
        ToneMapping::Tonemapx => Some(
            "tonemapx=tonemap=bt2390:param=0.5:peak=100:desat=0:t=bt709:m=bt709:p=bt709:format=yuv420p",
        ),
        ToneMapping::Zscale => Some(
            "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,\
tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv",
        ),
        ToneMapping::Libplacebo => Some(
            "libplacebo=tonemapping=bt.2390:tonemapping_param=0.5:peak_detect=1:colorspace=bt709:color_primaries=bt709:color_trc=bt709",
        ),
        ToneMapping::Unavailable => None,
    }
}

/// Escapes a path for use inside the `subtitles` filter.
///
/// The filter's own parser treats colons and backslashes as syntax, so a file
/// under a path containing either would otherwise be read as a malformed
/// filter rather than a filename.
#[must_use]
pub fn escape_filter_path(path: &str) -> String {
    escape_filter_path_on(Platform::CURRENT, path)
}

/// Escapes a path for use inside the `subtitles` filter, on a platform.
///
/// On Windows every path has a colon after its drive letter and a backslash between its folders,
/// and both would have to survive two rounds of escaping. Windows takes forward slashes as readily
/// as backslashes, so they are turned round first and only the drive's colon is left to escape,
/// which is what Jellyfin does with the same filter.
#[must_use]
pub fn escape_filter_path_on(platform: Platform, path: &str) -> String {
    let path = match platform {
        Platform::Windows => path.replace('\\', "/"),
        Platform::Unix => path.to_owned(),
    };

    path.replace('\\', "\\\\")
        .replace(':', "\\:")
        .replace('\'', "'\\\\\\''")
}

/// Builds a scale filter that shrinks but never enlarges.
///
/// `force_original_aspect_ratio=decrease` alone still scales *up* when the
/// client's limit is larger than the source, so a 640x480 file played on a
/// 1080p client would be upscaled to 1440x1080: more CPU, more bandwidth, and
/// not one pixel of extra detail. Clamping each axis to the input size first
/// makes the limit a ceiling rather than a target.
///
/// Both sides are rounded to even, because a 2.40:1 film shrunk to fit 720p is
/// 1280x533 and libx264 and libx265 refuse an odd height outright, as they do a
/// source that was odd to begin with. The hardware path rounds its own sizes.
#[must_use]
pub fn scale_filter(max_width: u32, max_height: u32) -> String {
    format!(
        "scale=w='min(iw,{max_width})':h='min(ih,{max_height})':force_original_aspect_ratio=decrease:force_divisible_by=2"
    )
}

/// Whether an encoder can be handed ten-bit frames at all.
///
/// H.264 has a High 10 profile and no Intel part implements it for encoding, on
/// `QSV` or on `VAAPI`; HEVC and AV1 carry ten bits as a matter of course. The
/// question is asked of the codec rather than of the machine because it is a
/// fact about the format, and the machine has already been asked everything
/// else.
///
/// Media Foundation's are the exception: `FFmpeg` hands them eight bit frames and nothing wider,
/// whatever the codec.
#[must_use]
pub fn takes_ten_bit(encoder: &str) -> bool {
    !MEDIA_FOUNDATION_ENCODERS.contains(&encoder)
        && (encoder.starts_with("hevc") || encoder.starts_with("av1") || encoder.starts_with("vp9"))
}

/// The software encoder that replaces a hardware one on fallback.
#[must_use]
pub fn software_equivalent(encoder: &str) -> &'static str {
    if encoder.starts_with("hevc") {
        return "libx265";
    }

    if encoder.starts_with("av1") {
        return "libsvtav1";
    }

    "libx264"
}

/// What turns a software frame into one `VAAPI` can encode.
///
/// `h264_vaapi` and its siblings take nothing but frames already on the device,
/// so a chain that works in system memory has to finish by uploading. The
/// startup probe proves each encoder exactly this way.
pub const SOFTWARE_UPLOAD: &str = "format=nv12,hwupload";

/// How frames travel from the decoder to the encoder.
///
/// This began as one gate answering yes or no for the whole session, on the
/// reasoning that a chain entirely one thing or entirely the other can be read
/// and tested. That held while the only alternative was a fully software
/// chain, and it cost far too much: a single burned-in subtitle sent the
/// decode, the scale and every frame back through system memory, when only the
/// one filter needed to be there.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FrameRoute {
    /// Decoded, scaled and encoded without ever leaving the device.
    OnDevice,
    /// On the device, down for the one filter that needs system memory, back up
    /// for the encoder.
    ///
    /// The scale happens before the descent, so what crosses the bus is the
    /// output picture rather than the source — and a subtitle is drawn at the
    /// size it will be watched at rather than shrunk afterwards.
    DownAndBack,
    /// The video never leaves the device; the subtitle is uploaded to meet it.
    ///
    /// Better than `DownAndBack` at the same job, because what crosses the bus
    /// is the overlay rather than the film. A bitmap subtitle is a small
    /// picture that changes a few times a minute, and text is drawn onto a
    /// transparent canvas of the same size — either way the video stays put.
    Composited,
    /// System memory throughout, which is what Valence did everywhere.
    InSoftware,
}

impl FrameRoute {
    /// Whether the decoder should hand back device frames.
    ///
    /// True for every hardware route. `DownAndBack` still decodes on the
    /// device — it comes down later and by choice, which is the whole
    /// difference between it and `InSoftware`.
    #[must_use]
    pub fn decodes_on_the_device(self) -> bool {
        !matches!(self, Self::InSoftware)
    }
}

/// How often the transparent canvas carrying text subtitles is redrawn.
///
/// Text has no framerate of its own, so the canvas needs one chosen for it.
/// Jellyfin drops plain subtitles to ten a second and follows the video for
/// `ASS`, which can animate; Valence does not currently carry the subtitle codec
/// or the source framerate this far, so it uses the figure Jellyfin falls back
/// to when it does not know either. Raising it costs software rendering of the
/// overlay and nothing on the device.
const TEXT_OVERLAY_FPS: u32 = 25;

/// Brings a bitmap subtitle to the size of the picture it is drawn onto.
///
/// A subtitle stream carries its own canvas, and that canvas is the size the
/// disc was authored at rather than the size of the video beside it. Overlaid
/// untouched it is placed at the origin, so a canvas taller than the picture
/// puts the text — which sits near the bottom of it — below the frame, where it
/// is never seen. Measured on the reference library: 161 of the 566 files whose
/// bitmap subtitles declare a canvas declare one larger than their own picture,
/// and any session that scales down makes the rest of them larger too.
///
/// Padded rather than stretched, and centred, because the canvas and the
/// picture need not share an aspect ratio. This is the general form, which is
/// also what Jellyfin uses whenever it cannot compare the two.
///
/// Ends without a sink so that a caller can add its own: the device route
/// converts and uploads the result, and the software route takes it as it is.
fn bitmap_subtitle_branch(subtitle_index: u32, width: u32, height: u32) -> String {
    format!(
        "[0:s:{subtitle_index}]scale,scale=-1:{height}:fast_bilinear,crop,\
         pad=max({width}\\,iw):max({height}\\,ih):(ow-iw)/2:(oh-ih)/2:black@0,\
         crop={width}:{height}"
    )
}

/// The filter graph that draws subtitles on without bringing the video down.
///
/// Both kinds end the same way — a picture in the compositor's format, uploaded
/// to the device, drawn onto frames that never left it. They differ only in
/// where that picture comes from: a bitmap subtitle is already one, and text is
/// rendered onto a transparent canvas by the same `subtitles` filter that used
/// to be pointed at the video itself. `sub2video=1` is what makes it draw onto
/// the canvas rather than expecting frames to write over.
///
/// The text canvas starts where the run does. The picture keeps the film's
/// own clock, so a canvas counting from nought had every frame up to the seek
/// drawn and thrown away before the first one the overlay could use: measured
/// at 3.3 seconds for a seek ten minutes in and 13.6 at forty.
///
/// The bitmap branch pads to the output size rather than trusting the subtitle
/// to share the video's aspect ratio. `SubtitleAction` does not carry the
/// subtitle's own dimensions, so this takes the general form, which is also
/// what Jellyfin uses whenever it cannot compare the two.
fn composited_graph(
    scale: &str,
    pipeline: HardwarePipeline,
    subtitles: &SubtitleAction,
    input_path: &str,
    (width, height): (u32, u32),
    start_seconds: f64,
) -> Option<String> {
    let SubtitleAction::BurnIn {
        subtitle_index,
        is_image_based,
        ..
    } = subtitles
    else {
        return None;
    };

    let overlay = format!("{}=eof_action=pass:repeatlast=0", pipeline.overlay?);
    let format = pipeline.overlay_format;
    let upload = pipeline.overlay_upload;

    let subtitle_branch = if *is_image_based {
        format!(
            "{},format={format},{upload}[sub]",
            bitmap_subtitle_branch(*subtitle_index, width, height)
        )
    } else {
        let (path, index) = subtitles.text_source(input_path)?;

        let start = if start_seconds > 0.0 {
            format!(":start={start_seconds:.6}")
        } else {
            String::new()
        };

        format!(
            "alphasrc=s={width}x{height}:r={TEXT_OVERLAY_FPS}{start},format={format},\
             subtitles='{}':si={index}:alpha=1:sub2video=1,{upload}[sub]",
            escape_filter_path(path)
        )
    };

    Some(format!(
        "[0:v]{scale}[base];{subtitle_branch};[base][sub]{overlay}[v]"
    ))
}

/// Which of the filters Valence needs this build actually has.
///
/// Both are properties of how `FFmpeg` was compiled rather than of the
/// hardware, and having one does not imply the other: a stock macOS build has
/// `scale_vt` and no `overlay_videotoolbox`, because that filter is a patch
/// flux-ffmpeg carries. Asking separately keeps such a build on the route it
/// can actually run.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct DeviceFilters {
    pub scaler: bool,
    pub overlay: bool,
    pub tone_maps: DeviceToneMaps,
    /// Whether this machine proved `h264_vaapi` at low power; see [`low_power_arguments`].
    pub h264_at_low_power: bool,
}

/// Which tone mappers a machine has proved for a backend's frames.
///
/// Its own is the backend's mapper, run on its surfaces; through `OpenCL` is `tonemap_opencl`, lent
/// the surfaces and handing them back. A machine can have either without the other.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct DeviceToneMaps {
    pub own: bool,
    pub through_opencl: bool,
}

/// The name of a filter, given the expression that configures it.
///
/// A build either has a filter or it does not, and what it has is the name —
/// so a probe compares names while a chain carries options. An expression is
/// `name=options`, so the name is everything before the first `=`.
///
/// A short chain is named for its last filter, which is the one doing the work: Intel's tone
/// mapper is `procamp_vaapi` lifting the signal and then `tonemap_vaapi`, and it is
/// `tonemap_vaapi` an operator looks for on the admin page.
#[must_use]
pub fn filter_name(expression: &str) -> &str {
    filter_names(expression).last().unwrap_or(expression)
}

/// Every filter an expression names, in order.
///
/// A build has to have all of them for the chain to run, so presence is asked of each.
pub fn filter_names(expression: &str) -> impl Iterator<Item = &str> {
    expression
        .split(',')
        .map(|filter| filter.split('=').next().unwrap_or(filter))
}

/// The pixel format a tone map expression leaves its frames in.
///
/// Every tone mapper on a device is told what to convert to, and they do not
/// all agree: the `VAAPI` and `VideoToolbox` ones are given `format=nv12`,
/// where `tonemap_cuda` is given `format=yuv420p`. A frames context holds one
/// format and `hwdownload` can only produce that one, so a download placed
/// after a tone mapper has to name what the mapper left rather than what the
/// decoder produced — asking a `yuv420p` context for the source's `p010le` is
/// refused outright and the graph does not configure.
///
/// This is [`HardwarePipeline::wide_download_format`]'s problem from the other
/// end: that field is what the *decoder* hands over, and it stops being the
/// answer the moment a filter converts. Read from the expression rather than
/// stored beside it, so the two cannot drift apart.
///
/// `None` where the expression names no format, which no device mapper here
/// does but every software one does.
///
/// Read from the filter doing the conversion rather than from the first `format=` in the
/// expression: the `OpenCL` chain ends in `format=vaapi`, which names the kind of surface rather
/// than what is in it, and what it leaves is `tonemap_opencl`'s own `nv12`.
///
/// Measured on an RTX 5080 against a ten-bit HDR source: `tonemap_cuda`, then
/// `hwdownload,format=p010le`, gives "Invalid output format p010le for hwframe
/// download".
#[must_use]
pub fn tone_map_format(expression: &str) -> Option<&str> {
    expression
        .split(',')
        .filter_map(|filter| filter.split_once('='))
        .filter(|(name, _)| !matches!(*name, "format" | "hwmap"))
        .filter_map(|(_, options)| {
            options
                .split(':')
                .find_map(|option| option.strip_prefix("format="))
        })
        .next_back()
}

/// The tone mapper this session would use without leaving the device.
///
/// Two things have to hold: the backend has one at all, and this build was
/// compiled with it. Neither implies the other — `Amf` has none whatever the
/// build, and a package without `tonemap_vaapi` leaves a card that would
/// otherwise manage it perfectly well.
///
/// `QSV` has no tone mapper of its own, yet it has one here: `VAAPI`'s, whose
/// filter runs before the frames are mapped onto the `QSV` device. What is
/// asked is what the pipeline names, not what the backend is called.
///
/// Where the backend can lend its frames to `tonemap_opencl` and the machine has proved the trip,
/// that is the mapper, whatever kind of HDR the source is; see [`opencl_tone_map`]. The backend's
/// own mapper is what is left where it has not, and it converts less: Intel's VPP takes HDR10
/// alone.
#[must_use]
pub fn on_device_tone_map_filter(
    spec: &SessionSpec,
    filters: DeviceFilters,
) -> Option<Cow<'static, str>> {
    let range = spec.source_range.unwrap_or(VideoRange::Hdr10);
    let base = spec.source_range_base.unwrap_or(range);

    if filters.tone_maps.through_opencl && spec.hardware_accel.lends_frames_to_opencl() {
        return Some(Cow::Owned(opencl_tone_map(range)));
    }

    if filters.tone_maps.own {
        return spec.hardware_accel.tone_map_for(range, base);
    }

    None
}

/// Whether HDR can be converted without the frames coming down.
#[must_use]
fn on_device_tone_map(spec: &SessionSpec, filters: DeviceFilters) -> bool {
    on_device_tone_map_filter(spec, filters).is_some()
}

/// The chain that brings frames to the size and colour they leave in.
///
/// Tone mapping precedes the scale for the same reason it does in software:
/// converting the already-resampled picture loses highlight detail. On the
/// device the full-size conversion costs a fraction of what it does in system
/// memory, so the order stays and the price does not.
///
/// `OpenCL` is the exception: it converts by the pixel rather than in fixed-function hardware, so
/// the picture is brought to its size first, at ten bits, and the scaler after it passes the frames
/// on at the size they already are. See [`sized_for_the_tone_map`].
///
/// It also precedes the mapping onto the backend's own frames, which matters on
/// `QSV`: the converter there is `VAAPI`'s, the decoder hands over `VAAPI`
/// surfaces, and converting before mapping means the frames are the kind the
/// converter takes at the moment it runs. Jellyfin reaches the same filter from
/// the other direction — it decodes on `QSV` and maps to `VAAPI` and back — and
/// arrives at `tonemap_vaapi` either way.
#[must_use]
fn device_chain(
    pipeline: HardwarePipeline,
    tone_map: Option<&str>,
    width: u32,
    height: u32,
    narrow: bool,
) -> String {
    let narrowing = match (narrow, pipeline.narrows_to_eight_bit) {
        (true, Some(option)) => format!(":{option}"),
        _ => String::new(),
    };
    let scale = format!("{}=w={width}:h={height}{narrowing}", pipeline.scaler);
    let onto = match pipeline.maps_onto_device {
        Some(mapping) => format!("{mapping},{scale}"),
        None => scale,
    };

    match tone_map {
        Some(mapper) => format!("{},{onto}", sized_for_the_tone_map(mapper, width, height)),
        None => onto,
    }
}

/// Which route this session can take.
///
/// `InSoftware` when:
///
/// - this build has no scaler for the backend's frames;
/// - the backend has no end-to-end pipeline, which is `Amf` and no
///   acceleration at all;
/// - nothing is being encoded, so there is no chain to place;
/// - HDR is being converted and neither this backend's own tone mapper nor
///   `tonemap_opencl` will take it on the device, or the build and
///   the machine have not proved either — the conversion has to happen before the
///   picture is resampled, so a round trip around it would drag the scale down
///   with it and there would be nothing left on the device to save;
/// - the picture has to be resized and nobody said how big it is, because the
///   hardware scalers need a number rather than an expression.
///
/// With subtitles to burn in, `Composited` when the build has the backend's
/// compositor, and `DownAndBack` when it does not but the subtitles are text —
/// the one software filter that fits in a linear chain. A bitmap subtitle
/// cannot be drawn that way at all: it is a second stream, so without a
/// compositor there is nowhere for it to go but software.
///
/// Saying `InSoftware` wrongly costs only speed, since software always works.
/// Saying anything else wrongly costs a session that will not start, so each
/// answer is a fact about the spec rather than a guess about the machine.
///
/// Weaving fields and squaring pixels are done in software, deliberately.
///
/// Both have hardware filters — `deinterlace_vaapi`, `deinterlace_qsv` — and
/// neither is asked for here. A filter that is listed is not a filter that
/// runs, which is the whole of VAL-85 and VAL-111, and nobody has put a file
/// through those two on a card this project has seen. `yadif` and `setsar` ship
/// with every build of `FFmpeg` there has ever been.
///
/// What it costs is bounded by what carries these faults. Fields and
/// non-square pixels are both standard definition television, which encodes in
/// software faster than it plays. A library of interlaced high definition
/// broadcast would make this the wrong trade, and the answer then is to measure
/// the hardware filters rather than to assume them.
#[must_use]
pub fn frame_route(spec: &SessionSpec, filters: DeviceFilters) -> FrameRoute {
    if !filters.scaler || spec.hardware_accel.pipeline().is_none() {
        return FrameRoute::InSoftware;
    }

    if !spec.decodes_on_a_device() {
        return FrameRoute::InSoftware;
    }

    let VideoAction::Encode {
        tone_map,
        deinterlace,
        square_pixels,
        ..
    } = &spec.video
    else {
        return FrameRoute::InSoftware;
    };

    if spec.source_size.is_none() {
        return FrameRoute::InSoftware;
    }

    if *deinterlace || *square_pixels {
        return FrameRoute::InSoftware;
    }

    if tone_map.is_some() && !on_device_tone_map(spec, filters) {
        return FrameRoute::InSoftware;
    }

    let lends_to_opencl = tone_map.is_some()
        && on_device_tone_map_filter(spec, filters).is_some_and(|mapper| lends_to_opencl(&mapper));

    match spec.subtitles {
        SubtitleAction::None => FrameRoute::OnDevice,
        SubtitleAction::BurnIn { .. } if filters.overlay => FrameRoute::Composited,
        SubtitleAction::BurnIn {
            is_image_based: false,
            ..
        } if !lends_to_opencl => FrameRoute::DownAndBack,
        SubtitleAction::BurnIn { .. } => FrameRoute::InSoftware,
    }
}

/// Whether this session can run without ever bringing frames back.
///
/// The narrow question, kept because it is the one worth asking about a plain
/// rescale: `DownAndBack` is faster than software and slower than never
/// leaving at all.
#[must_use]
pub fn keeps_frames_on_the_gpu(spec: &SessionSpec, filters: DeviceFilters) -> bool {
    matches!(frame_route(spec, filters), FrameRoute::OnDevice)
}

/// Weaves the fields of an interlaced source back into frames.
///
/// The options are Jellyfin's and mean: one frame out for each frame in, work
/// the field order out from the file, and weave every frame rather than only
/// the ones marked. The first of those is the one that matters — the filter
/// will happily emit a frame per *field* instead, which doubles the frame rate
/// and the cost of the encode for a picture nobody asked to be smoother.
const DEINTERLACE: &str = "yadif=0:-1:0";

/// Stretches a picture whose pixels are not square until they are.
///
/// Two steps rather than one, and the order is the whole of it. This squares
/// the picture at its own size and says so; the ordinary scale that follows
/// then fits the result into the ceiling knowing the pixels are already square.
///
/// Folding the two together is the obvious simplification and it is wrong. A
/// ceiling applied to width and height separately does not preserve the shape:
/// measured on a 720x576 source with 64:45 pixels — sixteen by nine — held to
/// 640x480, one step gives 640x480 and a picture squashed to four by three,
/// where two steps give 640x360 and the shape it was shot in.
///
/// Widths are rounded down to even because an encoder will not take anything
/// else. That is where the last fraction of a percent of the shape goes.
const SQUARE_PIXELS: &str = "scale=w='trunc(iw*sar/2)*2':h=ih,setsar=1";

/// The complete video filter chain.
///
/// Weaving comes first. Fields are half pictures taken at different moments,
/// and everything after this treats a frame as one moment — scaling an
/// interlaced frame smears the two together past recovering.
///
/// Tone mapping runs before scaling: converting a smaller picture is cheaper,
/// but tone mapping the already-resampled result loses highlight detail that
/// the mapping curve needs. Squaring the pixels is a resample too, so it waits
/// for the same reason.
#[must_use]
pub fn video_filter_chain(
    max_width: u32,
    max_height: u32,
    tone_map: Option<ToneMapping>,
    text_subtitles: Option<(&str, u32)>,
    deinterlace: bool,
    square_pixels: bool,
) -> String {
    let mut steps: Vec<String> = Vec::new();

    if deinterlace {
        steps.push(DEINTERLACE.to_owned());
    }

    if let Some(filter) = tone_map.and_then(tone_map_filter) {
        steps.push(filter.to_owned());
    }

    if square_pixels {
        steps.push(SQUARE_PIXELS.to_owned());
    }

    steps.push(scale_filter(max_width, max_height));

    if let Some((path, index)) = text_subtitles {
        steps.push(format!(
            "subtitles='{}':si={index}",
            escape_filter_path(path)
        ));
    }

    steps.push("format=yuv420p".to_owned());

    steps.join(",")
}

/// What a backend needs to keep frames on the GPU from decode to encode.
///
/// Named per backend rather than derived, because the three parts do not
/// follow from each other: `NVENC` decodes as `cuda` and scales with
/// `scale_cuda`, `QSV` scales with `vpp_qsv` and is set up through a `VAAPI`
/// device on Linux, and `VideoToolbox` needs no device at all.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HardwarePipeline {
    /// What `-hwaccel_output_format` must be for frames to stay put.
    pub output_format: &'static str,
    /// The scaler that works on this backend's frames.
    pub scaler: &'static str,
    /// What a frame becomes on its way down to system memory.
    ///
    /// Named rather than left to ffmpeg. Asked to negotiate one it picks
    /// `gray`, which `hwdownload` then refuses — the download has to be told a
    /// format the frames context actually holds, and that is a property of the
    /// backend. Measured: a Vulkan context rejects `nv12` and wants `yuv420p`,
    /// where every backend here is the other way round.
    pub download_format: &'static str,
    /// What a ten-bit frame becomes on its way down to system memory.
    ///
    /// A frames context holds one format, and `hwdownload` can only produce
    /// that one. A ten-bit source decodes to `p010` surfaces, so asking for
    /// `nv12` is refused outright — "Invalid output format nv12 for hwframe
    /// download" — and the graph does not configure. Measured on an Intel iGPU
    /// against a ten-bit source.
    pub wide_download_format: &'static str,
    /// The compositor that draws a second picture onto this backend's frames.
    ///
    /// Burning subtitles in does not have to bring the video down. The overlay
    /// is built as its own small stream, uploaded, and drawn on the device,
    /// which is what these filters are for. Only `overlay_videotoolbox` is not
    /// upstream — it comes from a patch flux-ffmpeg carries, so a stock build
    /// will not have it and the probe will say so.
    ///
    /// `None` where the backend has no compositor at all, which is `AMF`: Direct3D 11 frames have
    /// no overlay filter, so a subtitle comes down to be drawn and goes back up.
    pub overlay: Option<&'static str>,
    /// The pixel format the overlay has to be in before it is uploaded.
    ///
    /// Not the same everywhere: `overlay_cuda` composites in `yuva420p` and
    /// the rest take straight `bgra`. Handing a filter the other one is a
    /// filtergraph that will not configure.
    pub overlay_format: &'static str,
    /// How the overlay gets onto the device.
    ///
    /// A bare `hwupload` only works where a frames context is already in hand,
    /// as it is after a `hwdownload` in the same chain. The overlay starts on
    /// its own branch from a software source, so it has to name the device to
    /// derive from.
    pub overlay_upload: &'static str,
    /// The filter that converts HDR to SDR on this backend's own frames.
    ///
    /// `None` where the backend has no tone mapper of its own. `RKMPP` is in
    /// that position: it would have to derive a second `OpenCL` or Vulkan device,
    /// and until that is done it converts in software exactly as before. `VAAPI`
    /// lends its frames to `tonemap_opencl` for what this mapper will not take;
    /// see [`opencl_tone_map`].
    ///
    /// The whole expression rather than the name, because the three that exist
    /// do not take the same options: `tonemap_vaapi` is fixed-function VPP with
    /// no algorithm to choose, `tonemap_cuda` has one, and `tonemap_videotoolbox`
    /// adds `tonemap_mode` and `apply_dovi` that neither of the others offers.
    ///
    /// `VideoToolbox`'s options are read out of the macOS package VAL-110
    /// built, and the expression below was run against it on Apple silicon
    /// rather than inferred from the patch.
    pub tone_map: Option<&'static str>,
    /// Whether this backend's encoder has to be handed the device's own frames.
    ///
    /// Not all of them do. `h264_videotoolbox` and `h264_nvenc` take system
    /// memory and upload it themselves, where `h264_vaapi` and `h264_qsv` want
    /// surfaces from the device already open — handed system memory instead,
    /// QSV refuses the first frame with "Invalid FrameType:0" and VAAPI will
    /// not configure at all.
    ///
    /// So a chain that came down for its filters has to go back up for these
    /// two, and must not for the others.
    pub encodes_from_device: bool,
    /// How this backend's scaler is told to hand on eight-bit frames.
    ///
    /// No Intel part encodes ten-bit H.264 — High 10 is not in the silicon, on
    /// `QSV` or on `VAAPI` — so a ten-bit film scaled on the device and handed
    /// straight to `h264_qsv` is refused, and the only thing ffmpeg says about
    /// it is that nothing was written. Narrowing where the scale already
    /// happens costs nothing: the frame is being resampled regardless.
    ///
    /// `scale_vt` has no such option, and needs none — `VideoToolbox` takes
    /// system memory and converts on its way in. Absent means the scaler
    /// cannot be asked, so the chain is left as it was.
    pub narrows_to_eight_bit: Option<&'static str>,
    /// How frames go back onto the device after the software filters.
    ///
    /// `QSV` is asked for room. A session holds one allocator, the decoder has
    /// already taken a pool out of it, and an upload that asks for no headroom
    /// gets a graph that will not configure — "Task finished with error code:
    /// -17 (File exists)", and then an encoder that never opens. Ten-bit
    /// surfaces are twice the size, which is why eight-bit films survived it.
    /// The number is the one this build already uses to composite on `QSV`.
    pub upload: &'static str,
    /// Whether this backend's encoder will take the device's own frames.
    ///
    /// Not the same question as [`Self::encodes_from_device`], which is whether
    /// it *has* to. `h264_vaapi` and `h264_qsv` must be handed surfaces;
    /// `h264_nvenc` need not be, but takes CUDA frames directly and is fastest
    /// that way. Folding the two together kept every NVENC preview off the
    /// device: the frames came down to be tone mapped on the processor and went
    /// back up inside the encoder, where playback — which already feeds
    /// `h264_nvenc` from `scale_cuda` — never leaves the card.
    ///
    /// Measured on an RTX 5080 against a 2160p HDR film: a 24 second preview
    /// took 12.3 seconds coming down and 1.6 staying up.
    ///
    /// `VideoToolbox` and `RKMPP` are left as they were, unmeasured.
    pub takes_device_frames: bool,
    /// Whether this backend's decoder may skip the frames nothing refers to.
    ///
    /// `-skip_frame noref` drops only frames no other frame is predicted from,
    /// so every frame that survives is still decoded correctly and lands within
    /// a frame or two of where it was asked for. That is a different request
    /// from the `nokey` a software decoder is given: keyframes alone can sit
    /// seconds apart, and a scrub preview drawn from them shows the wrong shot.
    /// That trade is the operator's to make, and where they make it an SDR film
    /// is drawn by the processor instead, so this is never asked then.
    ///
    /// Only `NVDEC` is asked. `QSV` hangs the device when told to skip frames,
    /// and the others have not been measured, so they decode every frame as
    /// before. Measured on an RTX 5080: 1.6 to 1.9 times faster, with 97 to 98
    /// percent of thumbnails matching the ones drawn from every frame.
    pub skips_unreferenced_frames: bool,
    /// What `-hwaccel` this backend decodes with, which is not always its own.
    ///
    /// `QSV` decodes with `VAAPI`. Asking for `-hwaccel qsv` selects the `QSV`
    /// decoder wrappers — `hevc_qsv` and the rest — and on an Intel iGPU those
    /// returned "Error during QSV decoding: GPU Hang (-21)" until the device
    /// reset, over and over, on a library Jellyfin reads on the same chip
    /// without one. Jellyfin reads it on `VA-API`: its "Prefer OS native DXVA
    /// or VA-API hardware decoders" is on by default and means the `QSV`
    /// decoders are never used, only the `QSV` encoders. So this asks for what
    /// Jellyfin asks for.
    pub decodes_with: &'static str,
    /// What the decoder hands over, which follows `decodes_with`.
    pub decoded_format: &'static str,
    /// How frames reach this backend's filters from the decoder's.
    ///
    /// `QSV` needs its `VAAPI` surfaces mapped rather than copied, which is
    /// free: a `QSV` device on Linux is a `VAAPI` device underneath and this
    /// one was derived from it. Everything else decodes into the frames its own
    /// filters take and needs nothing.
    pub maps_onto_device: Option<&'static str>,
}

impl HardwarePipeline {
    /// What frames of this depth become on their way down to system memory.
    ///
    /// A frames context holds one format and `hwdownload` can produce only that
    /// one, so the answer follows the source rather than being fixed: a ten-bit
    /// film decodes to `p010` surfaces and asking those for `nv12` is refused.
    ///
    /// A source that does not say what depth it is is taken as eight bits,
    /// which is what the great majority of them are.
    #[must_use]
    pub fn download_format_for(&self, bit_depth: Option<u8>) -> &'static str {
        if bit_depth.is_some_and(|depth| depth > 8) {
            return self.wide_download_format;
        }

        self.download_format
    }
}

impl HardwareAccel {
    /// The pipeline this backend can run end to end on this machine, if it can run one.
    #[must_use]
    pub fn pipeline(self) -> Option<HardwarePipeline> {
        self.pipeline_on(Platform::CURRENT)
    }

    /// The pipeline this backend can run end to end on a platform, if it can run one.
    ///
    /// `Amf` has one on Windows only. Its `-hwaccel` is `d3d11va`, which is Windows only, and AMD
    /// on Linux goes through `VAAPI` instead: AMF there wants the closed `amdgpu-pro` driver.
    ///
    /// On Windows, `QSV` and `AMF` both decode on Direct3D 11, as Jellyfin's "Prefer OS native DXVA
    /// decoders" does by default. `QSV` maps those frames onto a `QSV` device derived from the same
    /// adapter, exactly as it maps `VAAPI` surfaces on Linux, and `AMF` scales them with `vpp_amf`,
    /// which takes Direct3D 11 frames and hands the encoder `AMF` surfaces. `h264_amf` takes those
    /// or Direct3D 11 frames as readily as system memory, and is marked as encoding from the
    /// device so a chain that ends on the card is never handed a system-memory format after it,
    /// which is what puts a software scaler behind the upload. **No Windows machine
    /// has run either.** They are here on the same terms as `Rkmpp` below: the build ships the
    /// filters, a wrong value aborts the transcode and software takes over, and the rejection is
    /// reported. Neither has a tone mapper of its own yet: `vpp_qsv`'s `tonemap` and `vpp_amf`'s
    /// colour conversion would both have to run after the mapping rather than before it, which is
    /// where [`device_chain`] puts one, so HDR is converted in software on both.
    ///
    /// Media Foundation is how a Windows on Arm machine reaches its Qualcomm GPU, which has no
    /// `QSV`, `AMF` or `NVENC` to offer (VAL-355). It decodes on Direct3D 11 like the other two,
    /// scales with `scale_d3d11`, Direct3D 11's own video processor, and hands `h264_mf` the
    /// Direct3D 11 frames it takes, eight bit only. The encoder takes `nv12` in system memory as
    /// readily, so a chain that comes down for a subtitle is not uploaded again, and a preview comes
    /// down to be encoded from there as on `VideoToolbox`. **No Windows on Arm machine
    /// has run it**, on the same terms as `AMF`: a wrong value aborts the transcode, software takes
    /// over, and the rejection is reported.
    ///
    /// `Rkmpp` decodes to `drm_prime` and scales with `scale_rkrga`, the RGA 2D
    /// block that `--enable-rkrga` is in the build for. **No Rockchip board has
    /// ever run this.** It is here because the alternative was worse: Valence ships
    /// the RKMPP encoders, so withholding the pipeline left that hardware with a
    /// hardware encoder fed by a full round trip through system memory — the
    /// most expensive arrangement available, and the exact defect this pipeline
    /// work exists to remove.
    ///
    /// The three values are read out of the shipped arm64 package rather than
    /// guessed, and a wrong one fails loudly: the transcode aborts, software
    /// takes over, and the rejection is reported. See VAL-103.
    #[must_use]
    pub fn pipeline_on(self, platform: Platform) -> Option<HardwarePipeline> {
        match (self, platform) {
            (Self::VideoToolbox, _) => Some(VIDEOTOOLBOX),
            (Self::Nvenc, _) => Some(NVENC),
            (Self::Qsv, Platform::Windows) => Some(QSV_ON_WINDOWS),
            (Self::Qsv, Platform::Unix) => Some(QSV_ON_LINUX),
            (Self::Vaapi, _) => Some(VAAPI),
            (Self::Amf, Platform::Windows) => Some(AMF_ON_WINDOWS),
            (Self::Rkmpp, _) => Some(RKMPP),
            (Self::MediaFoundation, Platform::Windows) => Some(MEDIA_FOUNDATION),
            (Self::None, _) | (Self::Amf | Self::MediaFoundation, Platform::Unix) => None,
        }
    }

    /// The tone map this backend runs on its own frames for a source of this kind, if it runs
    /// one at all for it.
    #[must_use]
    pub fn tone_map_for(self, range: VideoRange, base: VideoRange) -> Option<Cow<'static, str>> {
        self.tone_map_on(Platform::CURRENT, range, base)
    }

    /// The tone map this backend runs for a source of this kind on a platform.
    ///
    /// Intel's VPP converts HDR10 alone. It warns "Only support HDR10" and runs anyway on HLG
    /// and on Dolby Vision profile 5, which have nothing HDR10 underneath, and the picture
    /// comes out wrong rather than refused. Jellyfin sends VPP only HDR10, HDR10+ and Dolby
    /// Vision on an HDR10 base, and so does this: anything else comes down to the software
    /// tone mapper.
    ///
    /// The BT.2390 mappers are given a fixed peak so a file's own `MaxCLL` cannot darken them.
    /// On `VideoToolbox`, and on CUDA at its full-quality setting, a fixed peak also switches off
    /// Dolby Vision's per-scene L1 brightness, which is better than any fixed number where it is
    /// there. So a Dolby Vision source is given the same mapper without its peak. See VAL-344.
    #[must_use]
    pub fn tone_map_on(
        self,
        platform: Platform,
        range: VideoRange,
        base: VideoRange,
    ) -> Option<Cow<'static, str>> {
        let mapper = self.pipeline_on(platform)?.tone_map?;

        if matches!(self, Self::Vaapi | Self::Qsv)
            && !matches!(base, VideoRange::Hdr10 | VideoRange::Hdr10Plus)
        {
            return None;
        }

        if range == VideoRange::DolbyVision && mapper.contains(FIXED_PEAK) {
            return Some(Cow::Owned(mapper.replace(FIXED_PEAK, "")));
        }

        Some(Cow::Borrowed(mapper))
    }

    /// The tone map that keeps a source of this kind on this backend's device, if any does.
    ///
    /// `tonemap_opencl` where this backend can lend its frames and the machine has proved it can,
    /// since it is the better picture; see [`opencl_tone_map`]. Otherwise the backend's own mapper,
    /// where it takes the source.
    #[must_use]
    pub fn device_tone_map_for(
        self,
        range: VideoRange,
        base: VideoRange,
        through_opencl: bool,
    ) -> Option<Cow<'static, str>> {
        if through_opencl && self.lends_frames_to_opencl() {
            return Some(Cow::Owned(opencl_tone_map(range)));
        }

        self.tone_map_for(range, base)
    }

    /// Whether this backend's frames can be lent to `OpenCL` and taken back.
    ///
    /// Only `VAAPI`'s, the route the start-up probe runs. `QSV`'s would have to be mapped onto
    /// its own device again afterwards, a step nothing has proved, so it tone maps the rest in
    /// software as before. Whether the machine can actually do it is a separate question, which
    /// the probe answers.
    #[must_use]
    pub fn lends_frames_to_opencl(self) -> bool {
        matches!(self, Self::Vaapi)
    }

    /// Whether a probe of this backend has to open a device first.
    ///
    /// Only VAAPI. It cannot open an encoder without one, which is the whole
    /// bug this exists to fix.
    ///
    /// QSV is deliberately excluded even though it derives from a VAAPI device
    /// when transcoding. Measured on an Intel iGPU, `h264_qsv` verifies with no
    /// device at all — it finds its own. Forcing a guessed path into its probe
    /// would reject a machine whose render node is `renderD129`, breaking
    /// hardware encoding on the one platform that already worked. The pipeline
    /// still shares a device; only the probe leaves well alone.
    #[must_use]
    pub fn needs_device_to_probe(self) -> bool {
        matches!(self, Self::Vaapi)
    }

    /// Whether this backend encodes from frames already on its own device.
    ///
    /// VAAPI will not take a software frame: it has to be uploaded first, which
    /// is why a probe for it needs `format=nv12,hwupload` where NVENC and
    /// `VideoToolbox` take the frame as it comes. QSV accepts either, and is left
    /// out so its probe stays the simpler of the two.
    #[must_use]
    pub fn needs_uploaded_frames(self) -> bool {
        matches!(self, Self::Vaapi)
    }

    /// Which card a decoder of this backend reads on, where the device names one.
    ///
    /// `NVENC` finds its own card, which is the first: a machine with two is told which by
    /// [`cuda_index`], and the decoder is pointed at it so the frames are made where they are
    /// encoded. Every other backend is pointed at its device by [`Self::device_arguments`].
    #[must_use]
    pub fn decoder_device_arguments(self, device: &str) -> Vec<String> {
        match (self, cuda_index(device)) {
            (Self::Nvenc, Some(index)) => vec!["-hwaccel_device".to_owned(), index.to_string()],
            _ => Vec::new(),
        }
    }

    /// Which card an encoder of this backend runs on, where the device names one.
    ///
    /// The encoder half of [`Self::decoder_device_arguments`]. A frame already on a card is encoded
    /// there whatever this says, but a probe's frames start in system memory, and without it
    /// every probe of a second card would prove the first one again.
    #[must_use]
    pub fn encoder_device_arguments(self, device: &str) -> Vec<String> {
        match (self, cuda_index(device)) {
            (Self::Nvenc, Some(index)) => vec!["-gpu".to_owned(), index.to_string()],
            _ => Vec::new(),
        }
    }

    /// The device arguments this backend needs before the input, on this machine.
    #[must_use]
    pub fn device_arguments(self, device: &str) -> Vec<String> {
        self.device_arguments_on(Platform::CURRENT, device)
    }

    /// The device arguments this backend needs before the input, on a platform.
    ///
    /// `VAAPI` has to be pointed at a render node. `QSV` on Linux is a layer
    /// over `VAAPI`, so its device is derived from one rather than opened
    /// separately — that shared pool is what lets decode, scale and encode
    /// pass frames without copying. `NVENC` and `VideoToolbox` find their own.
    ///
    /// On Windows the same holds with Direct3D 11 in place of `VAAPI`, and the render node means
    /// nothing. The adapter is chosen by vendor instead, so a machine with an Intel iGPU beside an
    /// NVIDIA card opens the Intel one for `QSV` and an AMD machine the AMD one for `AMF`, whatever
    /// order Windows lists them in. Media Foundation takes the default adapter: it is the backend of
    /// a machine with one GPU and no other backend, and a machine with more than one has another.
    #[must_use]
    pub fn device_arguments_on(self, platform: Platform, device: &str) -> Vec<String> {
        match (self, platform) {
            (Self::Qsv, Platform::Windows) => vec![
                "-init_hw_device".to_owned(),
                format!("d3d11va=dx:,vendor_id={INTEL}"),
                "-init_hw_device".to_owned(),
                "qsv=qs@dx".to_owned(),
                "-filter_hw_device".to_owned(),
                "qs".to_owned(),
            ],
            (Self::Amf, Platform::Windows) => vec![
                "-init_hw_device".to_owned(),
                format!("d3d11va=dx:,vendor_id={AMD}"),
                "-filter_hw_device".to_owned(),
                "dx".to_owned(),
            ],
            (Self::MediaFoundation, Platform::Windows) => vec![
                "-init_hw_device".to_owned(),
                "d3d11va=dx".to_owned(),
                "-filter_hw_device".to_owned(),
                "dx".to_owned(),
            ],
            (Self::Vaapi, _) => vec![
                "-init_hw_device".to_owned(),
                format!("vaapi=va:{device}"),
                "-filter_hw_device".to_owned(),
                "va".to_owned(),
            ],
            (Self::Qsv, Platform::Unix) => vec![
                "-init_hw_device".to_owned(),
                format!("vaapi=va:{device},driver=iHD"),
                "-init_hw_device".to_owned(),
                "qsv=qs@va".to_owned(),
                "-filter_hw_device".to_owned(),
                "qs".to_owned(),
            ],
            _ => Vec::new(),
        }
    }

    /// The device arguments a filter graph needs when its frames start in
    /// software.
    ///
    /// Not the same question as [`Self::device_arguments`], and the two backends
    /// that find their own device are where they part company. `NVENC` and
    /// `VideoToolbox` both take theirs from the decoder, which every real
    /// session has — so a transcode needs nothing, and naming a second device
    /// there would risk `hwupload` filling a pool the decoder does not share.
    ///
    /// A probe has no decoder. Its frames come from `lavfi`, and `hwupload`
    /// with nothing to derive from fails with "a hardware device reference is
    /// required to upload frames to". So the probe asks for a device that a
    /// transcode must not.
    ///
    /// Measured on both, rather than reasoned from one. `VideoToolbox` on Apple
    /// silicon and `tonemap_cuda` on an RTX 5080 fail identically without this,
    /// which means `tonemap_cuda` had never once verified: VAL-111 shipped the
    /// filter and every HDR session on `NVENC` converted in software anyway,
    /// looking exactly like a card that could not do it.
    #[must_use]
    pub fn filter_device_arguments(self, device: &str) -> Vec<String> {
        self.filter_device_arguments_on(Platform::CURRENT, device)
    }

    /// The device arguments a filter graph needs when its frames start in software, on a
    /// platform. See [`Self::filter_device_arguments`].
    #[must_use]
    pub fn filter_device_arguments_on(self, platform: Platform, device: &str) -> Vec<String> {
        match self {
            Self::VideoToolbox => vec![
                "-init_hw_device".to_owned(),
                "videotoolbox=vt".to_owned(),
                "-filter_hw_device".to_owned(),
                "vt".to_owned(),
            ],
            Self::Nvenc => vec![
                "-init_hw_device".to_owned(),
                cuda_index(device)
                    .map_or_else(|| "cuda=cu".to_owned(), |index| format!("cuda=cu:{index}")),
                "-filter_hw_device".to_owned(),
                "cu".to_owned(),
            ],
            _ => self.device_arguments_on(platform, device),
        }
    }
}

/// The pipeline for `VideoToolbox` on a Mac.
const VIDEOTOOLBOX: HardwarePipeline = HardwarePipeline {
    output_format: "videotoolbox_vld",
    scaler: "scale_vt",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: Some("overlay_videotoolbox"),
    overlay_format: "bgra",
    overlay_upload: "hwupload",
    decodes_with: "videotoolbox",
    decoded_format: "videotoolbox_vld",
    maps_onto_device: None,
    tone_map: Some("tonemap_videotoolbox=format=nv12:p=bt709:t=bt709:m=bt709:tonemap=bt2390:param=0.5:peak=100"),
    encodes_from_device: false,
    narrows_to_eight_bit: None,
    upload: "hwupload",
    takes_device_frames: false,
    skips_unreferenced_frames: false,
};

/// The pipeline for `NVENC` on an NVIDIA card, on Linux and Windows alike.
const NVENC: HardwarePipeline = HardwarePipeline {
    output_format: "cuda",
    scaler: "scale_cuda",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: Some("overlay_cuda"),
    overlay_format: "yuva420p",
    overlay_upload: "hwupload=derive_device=cuda",
    decodes_with: "cuda",
    decoded_format: "cuda",
    maps_onto_device: None,
    tone_map: Some(
        "tonemap_cuda=format=yuv420p:p=bt709:t=bt709:m=bt709:tonemap=bt2390:param=0.5:peak=100",
    ),
    encodes_from_device: false,
    narrows_to_eight_bit: Some("format=nv12"),
    upload: "hwupload",
    takes_device_frames: true,
    skips_unreferenced_frames: true,
};

/// The pipeline for `QSV` on Windows, over Direct3D 11.
const QSV_ON_WINDOWS: HardwarePipeline = HardwarePipeline {
    output_format: "qsv",
    scaler: "vpp_qsv",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: Some("overlay_qsv"),
    overlay_format: "bgra",
    overlay_upload: "hwupload=derive_device=qsv:extra_hw_frames=64",
    decodes_with: "d3d11va",
    decoded_format: "d3d11",
    maps_onto_device: Some("hwmap=derive_device=qsv,format=qsv"),
    tone_map: None,
    encodes_from_device: true,
    narrows_to_eight_bit: Some("format=nv12"),
    upload: "hwupload=extra_hw_frames=64",
    takes_device_frames: true,
    skips_unreferenced_frames: false,
};

/// The pipeline for `QSV` on Linux, over `VAAPI`.
const QSV_ON_LINUX: HardwarePipeline = HardwarePipeline {
    output_format: "qsv",
    scaler: "vpp_qsv",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: Some("overlay_qsv"),
    overlay_format: "bgra",
    overlay_upload: "hwupload=derive_device=qsv:extra_hw_frames=64",
    decodes_with: "vaapi",
    decoded_format: "vaapi",
    maps_onto_device: Some("hwmap=derive_device=qsv,format=qsv"),
    tone_map: Some(INTEL_TONE_MAP),
    encodes_from_device: true,
    narrows_to_eight_bit: Some("format=nv12"),
    upload: "hwupload=extra_hw_frames=64",
    takes_device_frames: true,
    skips_unreferenced_frames: false,
};

/// The pipeline for `VAAPI` on Intel and AMD under Linux.
const VAAPI: HardwarePipeline = HardwarePipeline {
    output_format: "vaapi",
    scaler: "scale_vaapi",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: Some("overlay_vaapi"),
    overlay_format: "bgra",
    overlay_upload: "hwupload=derive_device=vaapi",
    decodes_with: "vaapi",
    decoded_format: "vaapi",
    maps_onto_device: None,
    tone_map: Some(INTEL_TONE_MAP),
    encodes_from_device: true,
    narrows_to_eight_bit: Some("format=nv12"),
    upload: "hwupload",
    takes_device_frames: true,
    skips_unreferenced_frames: false,
};

/// The pipeline for `AMF` on an AMD card under Windows, over Direct3D 11.
const AMF_ON_WINDOWS: HardwarePipeline = HardwarePipeline {
    output_format: "d3d11",
    scaler: "vpp_amf",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: None,
    overlay_format: "bgra",
    overlay_upload: "hwupload",
    decodes_with: "d3d11va",
    decoded_format: "d3d11",
    maps_onto_device: None,
    tone_map: None,
    encodes_from_device: true,
    narrows_to_eight_bit: Some("format=nv12"),
    upload: "hwupload",
    takes_device_frames: true,
    skips_unreferenced_frames: false,
};

/// The pipeline for Media Foundation under Windows, over Direct3D 11.
const MEDIA_FOUNDATION: HardwarePipeline = HardwarePipeline {
    output_format: "d3d11",
    scaler: "scale_d3d11",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: None,
    overlay_format: "bgra",
    overlay_upload: "hwupload",
    decodes_with: "d3d11va",
    decoded_format: "d3d11",
    maps_onto_device: None,
    tone_map: None,
    encodes_from_device: false,
    narrows_to_eight_bit: Some("format=nv12"),
    upload: "hwupload",
    takes_device_frames: false,
    skips_unreferenced_frames: false,
};

/// The pipeline for `RKMPP` on a Rockchip board.
const RKMPP: HardwarePipeline = HardwarePipeline {
    output_format: "drm_prime",
    scaler: "scale_rkrga",
    download_format: "nv12",
    wide_download_format: "p010le",
    overlay: Some("overlay_rkrga"),
    overlay_format: "bgra",
    overlay_upload: "hwupload=derive_device=rkmpp",
    decodes_with: "rkmpp",
    decoded_format: "drm_prime",
    maps_onto_device: None,
    tone_map: None,
    encodes_from_device: false,
    narrows_to_eight_bit: Some("format=nv12"),
    upload: "hwupload",
    takes_device_frames: false,
    skips_unreferenced_frames: false,
};

/// The fixed peak the BT.2390 mappers are given: 1000 nits, in tens of nits.
const FIXED_PEAK: &str = ":peak=100";

/// The name the `OpenCL` tone map is reported under.
///
/// Named for the filter doing the work, as [`filter_name`] names the others, rather than for the
/// mapping back that ends its chain.
pub const OPENCL_TONE_MAP_NAME: &str = "tonemap_opencl";

/// `tonemap_opencl`, lent the backend's `VAAPI` surfaces and handing them back.
///
/// Intel's tone mapper wherever the machine has proved the trip, HDR10 included, as it is
/// Jellyfin's by default: the surfaces are shared with `OpenCL` through Intel's media sharing
/// rather than copied, and the filter applies a Dolby Vision layer's own reshaping from the frame,
/// so a source with no HDR10 beneath it comes out in the right colours.
///
/// Preferred to VPP's mapper even where VPP takes the source, because VPP's has no curve to tune
/// and leaves shadows too dark. Measured on a UHD 770 with a dark close-up from a Dolby Vision
/// film on an HDR10 base: the shadow under the subject's chin averaged 27 out of 255 through this
/// and 22 through VPP's with its lift, with more of the hair and skin in it visible, and the
/// difference survived the H.264 encode after it. It costs speed, not enough to matter: the same
/// film encoded to 1080p H.264 at 10.3 times real time through this, and 16.8 through VPP's. VPP's
/// is what a machine without the trip, or a `QSV` session, still uses. The curve is the one every other mapper here is given — BT.2390, the spec's knee,
/// a fixed 1000-nit peak, no desaturation — without the fixed peak for Dolby Vision, whose per-scene
/// brightness does better than any fixed number. See VAL-344.
///
/// Measured on a UHD 770 converting 2160p Dolby Vision with no HDR10 base to 1440p H.264: 3.21
/// times real time, in the same colours as libplacebo in software to within half a step of
/// brightness. Software decode with libplacebo on the processor, which this replaces, ran at 0.80.
/// Lending the surfaces to libplacebo through Vulkan was tried first and is not used: on that
/// machine the mapping misread ten-bit surfaces, and decoding with Vulkan to avoid it reached 1.77.
#[must_use]
pub fn opencl_tone_map(range: VideoRange) -> String {
    let peak = if range == VideoRange::DolbyVision {
        ""
    } else {
        FIXED_PEAK
    };

    format!(
        "hwmap=derive_device=opencl:mode=read,tonemap_opencl=format=nv12:p=bt709:t=bt709:\
m=bt709:tonemap=bt2390:param=0.5{peak}:desat=0:apply_dovi=1,\
hwmap=derive_device=vaapi:mode=write:reverse=1,format=vaapi"
    )
}

/// Whether a filter chain lends its frames to `OpenCL`.
#[must_use]
pub fn lends_to_opencl(chain: &str) -> bool {
    chain.contains("hwmap=derive_device=opencl")
}

/// A tone map preceded by the resize, where it lends its frames to `OpenCL`.
///
/// Converting costs `OpenCL` by the pixel, so the picture is brought to the size it leaves at
/// first, on `VAAPI`, keeping its ten bits for the conversion; this is the order Jellyfin uses and
/// the one measured. Every other mapper is handed the full picture, which is cheap on fixed-function
/// hardware. A mapper that does not lend its frames is returned as it is.
#[must_use]
pub fn sized_for_the_tone_map(mapper: &str, width: u32, height: u32) -> String {
    if lends_to_opencl(mapper) {
        format!("scale_vaapi=w={width}:h={height}:format=p010,{mapper}")
    } else {
        mapper.to_owned()
    }
}

/// The device arguments for a chain that lends its frames to `OpenCL`.
///
/// `tonemap_opencl` works on the filter device, so the backend's is replaced — ffmpeg takes only
/// one — by an `OpenCL` device derived from its `VAAPI` one, which is what lets the surfaces be
/// shared rather than copied.
///
/// Nothing else in such a chain leans on the filter device. Its mappings and the overlay's upload
/// name the device they derive from, and the one route with a bare `hwupload` — coming down for a
/// text subtitle — is never taken with this tone map.
#[must_use]
pub fn lending_to_opencl(arguments: Vec<String>) -> Vec<String> {
    let mut lent = Vec::new();
    let mut given = arguments.into_iter();

    while let Some(argument) = given.next() {
        if argument == "-filter_hw_device" {
            given.next();
            continue;
        }

        lent.push(argument);
    }

    lent.extend(
        [
            "-init_hw_device",
            "opencl=ocl@va",
            "-filter_hw_device",
            "ocl",
        ]
        .iter()
        .map(|argument| (*argument).to_owned()),
    );

    lent
}

/// VPP's tone mapper, with the lift Jellyfin settled on in front of it.
///
/// What an Intel card converts with where it cannot lend its frames to `tonemap_opencl`, which is
/// preferred wherever it can; see [`opencl_tone_map`].
///
/// VPP's tone map has no curve to tune and comes out dark: Jellyfin's own users said "way too
/// dark" (jellyfin#6624), and its answer was a brightness of 16 applied before the tone map
/// (jellyfin#9642), which it ships as the default and calls the recommended value. Before rather
/// than after, because lifting the SDR result afterwards greyed the blacks where lifting the PQ
/// signal first keeps the shadows' detail. See VAL-344.
const INTEL_TONE_MAP: &str = "procamp_vaapi=b=16,tonemap_vaapi=format=nv12:p=bt709:t=bt709:m=bt709";

/// The PCI vendor Direct3D 11 is asked for when `QSV` needs an adapter.
const INTEL: &str = "0x8086";

/// The PCI vendor Direct3D 11 is asked for when `AMF` needs an adapter.
const AMD: &str = "0x1002";

/// How hard each encoder family is asked to work, on its own scale.
///
/// There is no shared unit here and the scales do not even point the same way. x264 and x265 count
/// CRF from 0 to 51 where lower is better; SVT-AV1 goes to 63 and needs a higher number for the
/// same picture; `VideoToolbox` runs 1 to 100 with **higher** being better, which is the trap in
/// this table. A value copied from one family into another is not merely mistuned, it is a
/// different request entirely, and the two directions mean a mistake reads as either mush or a file
/// several times the size it should be.
///
/// Measured against this build rather than taken from documentation. Each pairing below was run.
const QUALITY_TARGETS: [(&str, &str, &str); 10] = [
    ("libx264", "-crf", "21"),
    ("libx265", "-crf", "24"),
    ("libsvtav1", "-crf", "32"),
    ("libvpx-vp9", "-crf", "32"),
    ("h264_videotoolbox", "-q:v", "62"),
    ("hevc_videotoolbox", "-q:v", "62"),
    ("h264_nvenc", "-cq", "23"),
    ("hevc_nvenc", "-cq", "25"),
    ("av1_nvenc", "-cq", "29"),
    ("libvpx", "-crf", "32"),
];

/// Encoders that will not open on a quality target without a bitrate to anchor it to.
const NEEDS_A_BITRATE_TOO: [&str; 2] = ["libvpx-vp9", "libvpx"];

/// How much the encoder may overshoot the cap before it has to give the bits back.
const BUFFER_MULTIPLE: u32 = 2;

/// The `VAAPI` encoders, which are told their rate control mode rather than left to infer one.
const VAAPI_ENCODERS: [&str; 4] = ["h264_vaapi", "hevc_vaapi", "av1_vaapi", "vp9_vaapi"];

/// How much of its ceiling an Intel encode aims at, in percent, `VAAPI` and `QSV` alike, the
/// ceiling itself left where it is.
///
/// Asked for the ceiling as its target too, Intel's encoders treat the number as a cap to stay well
/// under rather than a figure to reach, and starve exactly the frames that need bits: a dark
/// close-up came out blocky enough to look like a stream at a tenth of its rate. Measured on an
/// i5-13500 with iHD and the build Valence ships, twenty seconds of a dark Dolby Vision scene
/// through the playback chain, against a near-lossless encode of the same frames, at a 34,903 kbps
/// ceiling. `VAAPI` aimed at the ceiling made 10,957 kbps with a worst frame of 38.6 dB PSNR, and
/// aimed at half of it 17,250 kbps and 46.5 dB; two thirds made 42.3 dB and four fifths 38.6, and a
/// ceiling one kilobit above the target changed nothing. `QSV` as it was steered, one kilobit of
/// ceiling above a target at the ceiling, made 8,360 kbps and 37.2 dB, and at half 17,436 kbps and
/// 46.7 dB. Every one encoded at fourteen times the speed of playback. Half leaves the encoder room
/// to borrow for a hard frame and still never sends more than the ceiling a client was promised.
const INTEL_TARGET_PERCENT: u32 = 50;

/// How an Intel encode was made: which way its rate was steered, and whether `h264_vaapi` ran at
/// low power.
///
/// Part of the address of every `VAAPI` and `QSV` encode, so segments made the old way are not
/// handed back once either has changed. A spec does not say whose card it will run on, or whether
/// that card runs at low power, so an AMD card's `VAAPI` encodes and `QSV`'s move with them, at the
/// cost of encoding them once more.
///
/// **Raise this whenever the way an Intel encode is made changes.**
const INTEL_ENCODE_RECIPE: u32 = 2;

/// The `QSV` encoders, which have no mode flag and are steered by their numbers instead.
const QSV_ENCODERS: [&str; 3] = ["h264_qsv", "hevc_qsv", "av1_qsv"];

/// The `QSV` encoders carrying macroblock level rate control.
const QSV_MACROBLOCK_ENCODERS: [&str; 2] = ["h264_qsv", "hevc_qsv"];

/// How far `QSV` may overshoot, which is twice what the rest are given.
const QSV_BUFFER_MULTIPLE: u32 = 4;

/// How full `QSV` starts its buffer, so the first demanding scene has something to spend.
const QSV_INITIAL_OCCUPANCY_MULTIPLE: u32 = 2;

/// The bitrate below which `h264_qsv` will not open at all.
const QSV_SMALLEST_BITRATE_KBPS: u32 = 1_000;

/// How to ask an encoder for a picture, rather than for a number of bits.
///
/// A bitrate is not a quality. Told to hit four and a half megabits, an encoder spends all of them
/// whatever it is given: an animated film that would have been transparent at half the bits gets
/// them anyway, and a grainy one that needed more is held to the same figure and smears. What the
/// content actually costs varies by more than the ladder ever could.
///
/// So the bitrate becomes a **ceiling** rather than a target, and the encoder is given a quality to
/// hold instead. It spends what the picture needs and stops. The file size stops being dictated and
/// becomes a consequence, which is also what VAL-21 wants for download estimates: `maxrate` times
/// duration is an upper bound, and the real file usually comes in under it.
///
/// `bufsize` is what makes the ceiling mean anything. It is the window the cap is measured over —
/// without it an encoder may satisfy `maxrate` on average while sending a burst no connection can
/// carry through the scene that mattered.
///
/// An encoder with no quality scale here keeps the bitrate it always had, now capped rather than
/// merely aimed at. That is strictly better than before and asks nothing of a backend nobody has
/// put a file through: AMF, RKMPP, QSV and VAAPI each express quality differently enough that
/// guessing would be worse than the honest bitrate they already get.
///
/// Intel's two need one thing more, because they pick a rate control mode out of the numbers rather
/// than being told one, and the mode they were landing on was the worst available. `VAAPI` tries
/// constant bitrate first where the ceiling equals the target, which is exactly what a capped
/// bitrate looks like — so every Intel transcode was encoded at a flat rate, spending the same
/// allocation on a still frame as on a snow storm. A demanding scene then has nothing to borrow and
/// visibly falls apart until it passes.
///
/// So the mode is stated. `VAAPI` takes `-rc_mode` outright; `QSV` has no such flag and is steered
/// by its numbers instead, which is what `qsv_rate_control_arguments` is for. The ceiling, the
/// target and the window are all unchanged: this buys a better picture at the same bitrate by
/// letting the encoder put the bits where the film needs them.
///
/// Measured on an i5-13500 with iHD 26.2.4, against the build Valence ships: `-b:v 4000k -maxrate
/// 4000k` reports `RC mode: CBR`, and the same with `-maxrate 4001k` reports `RC mode: VBR`.
///
/// The i965 driver is the exception nobody here has. Jellyfin forces constant bitrate back on for
/// it, VBR there being liable to produce a pixelated picture, and that driver serves Intel parts
/// old enough that this build does not carry it. Should one turn up, the mode would have to be
/// chosen from the driver rather than from the backend.
///
/// The encoders that have to be told a forced keyframe means an IDR frame, with the name each
/// gives the option.
///
/// NVENC needs it for the same reason QSV does, but spells it `forced-idr` where QSV spells it
/// `forced_idr`. `FFmpeg` does not translate one into the other: handed QSV's spelling, NVENC
/// ignores it with only a warning, which `-loglevel error` hides. Measured on an RTX 5080 with
/// Valence's `FFmpeg` 8.1.3: `-forced_idr 1` left a 23.976fps film with an IDR frame every 10.43
/// seconds and a plain I frame on every two-second mark, and `-forced-idr 1` put an IDR frame on
/// every mark.
const FORCED_IDR_ENCODERS: [(&str, &str); 6] = [
    ("h264_qsv", "-forced_idr"),
    ("hevc_qsv", "-forced_idr"),
    ("av1_qsv", "-forced_idr"),
    ("h264_nvenc", "-forced-idr"),
    ("hevc_nvenc", "-forced-idr"),
    ("av1_nvenc", "-forced-idr"),
];

/// Makes a forced keyframe come out as a frame a segment can open on.
///
/// `-force_key_frames` marks a frame; the encoder decides what it emits there.
/// QSV and NVENC emit a plain I frame unless told otherwise, and a plain I
/// frame is not somewhere HLS can cut — so the segments fall back to the
/// encoder's own IDR cadence while the playlist still declares the length that
/// was asked for.
///
/// Measured on an Intel box: a 23.976fps film asked for four second segments
/// came out in 10.43 second ones, which is 250 frames, which is the encoder's
/// default GOP and nothing to do with what Valence requested. A player told the
/// first segment is four seconds and handed ten decodes all ten, then has
/// nowhere to go and reports a stream it could not decode. `libx264` and the
/// VAAPI encoders honour the mark on their own, which is why this only ever
/// showed on QSV.
#[must_use]
pub fn forced_idr_arguments(encoder: &str) -> Vec<String> {
    FORCED_IDR_ENCODERS
        .iter()
        .find(|(name, _)| *name == encoder)
        .map_or_else(Vec::new, |(_, option)| {
            vec![(*option).to_owned(), "1".to_owned()]
        })
}

/// The encoders run at low power where the machine has proved they can.
pub const LOW_POWER_ENCODERS: [&str; 1] = ["h264_vaapi"];

/// Runs Intel's H.264 encoder on its fixed-function block, where the machine has proved it can.
///
/// Intel's cards carry two H.264 encoders behind `h264_vaapi`. The one `VAAPI` opens by default
/// does part of its work on the card's shader cores, which `tonemap_opencl` needs too; the low
/// power one, VDENC, works apart from them, and is what Jellyfin recommends. Measured on a UHD 770
/// with the build Valence ships, five minutes of a 1080p Dolby Vision film through
/// `tonemap_opencl` to H.264 at a 34,903 kbps ceiling: 10.3 times real time with the default
/// encoder and 15.4 at low power, and three at once 3.5 times each against 5.7. The picture was
/// alike: through VPP's mapper over two minutes, a worst frame of 49.0 dB PSNR at low power
/// against 48.2.
///
/// Older Intel cards have no low power H.264 encoder, and `FFmpeg` will not open one that is not
/// there, so it is asked for only where the start-up probe proved it. AMD's cards have none at all,
/// and fail that probe. Only H.264 is asked for, because that is what was measured.
#[must_use]
pub fn low_power_arguments(encoder: &str, proved: bool) -> Vec<String> {
    if proved && LOW_POWER_ENCODERS.contains(&encoder) {
        return vec!["-low_power".to_owned(), "1".to_owned()];
    }

    Vec::new()
}

/// The Media Foundation encoders, which are told to use the graphics card.
const MEDIA_FOUNDATION_ENCODERS: [&str; 3] = ["h264_mf", "hevc_mf", "av1_mf"];

/// What a Media Foundation encoder has to be told that every other encoder works out for itself.
///
/// Media Foundation offers Microsoft's own software encoders behind the same names as the card's,
/// and `h264_mf` takes whichever it is given unless `-hw_encoding` says otherwise. Without it a
/// machine with no hardware encoder at all, the GitHub runner included, verifies `h264_mf` and
/// reports a hardware backend that is the CPU wearing a different name, slower than `libx264`.
/// With it, the probe fails there and software is what the machine is said to have.
///
/// `h264_mf` also asks for Baseline unless given a profile, and takes it only as a number, since it
/// has no profile names of its own: 100 is High, what every other encoder here is asked for.
#[must_use]
pub fn media_foundation_arguments(encoder: &str) -> Vec<String> {
    if !MEDIA_FOUNDATION_ENCODERS.contains(&encoder) {
        return Vec::new();
    }

    let mut arguments = vec!["-hw_encoding".to_owned(), "1".to_owned()];

    if encoder == "h264_mf" {
        arguments.extend(["-profile:v".to_owned(), H264_HIGH_PROFILE.to_owned()]);
    }

    arguments
}

/// H.264's High profile as a number, for an encoder that has no name for it.
const H264_HIGH_PROFILE: &str = "100";

/// How to name H.264's High profile to this encoder.
#[must_use]
pub fn high_profile(encoder: &str) -> &'static str {
    if MEDIA_FOUNDATION_ENCODERS.contains(&encoder) {
        return H264_HIGH_PROFILE;
    }

    "high"
}

/// The format frames in system memory are handed to this encoder in.
///
/// `yuv420p` everywhere but Media Foundation, whose hardware encoders take `nv12` and nothing
/// else: `FFmpeg` passes the format straight to the card's encoder and fails to open it on any
/// other.
#[must_use]
pub fn system_memory_format(encoder: &str) -> &'static str {
    if MEDIA_FOUNDATION_ENCODERS.contains(&encoder) {
        return "nv12";
    }

    "yuv420p"
}

#[must_use]
pub fn rate_control_arguments(encoder: &str, max_bitrate_kbps: u32, vendor: Vendor) -> Vec<String> {
    if QSV_ENCODERS.contains(&encoder) {
        return qsv_rate_control_arguments(encoder, max_bitrate_kbps);
    }

    let target = QUALITY_TARGETS.iter().find(|(name, _, _)| *name == encoder);

    let mut arguments = Vec::new();

    if VAAPI_ENCODERS.contains(&encoder) {
        arguments.push("-rc_mode".to_owned());
        arguments.push("VBR".to_owned());
    }

    if let Some((_, flag, value)) = target {
        arguments.push((*flag).to_owned());
        arguments.push((*value).to_owned());
    }

    if target.is_none() || NEEDS_A_BITRATE_TOO.contains(&encoder) {
        let aimed_at_kbps = if vendor == Vendor::Intel && VAAPI_ENCODERS.contains(&encoder) {
            (max_bitrate_kbps * INTEL_TARGET_PERCENT / 100).max(1)
        } else {
            max_bitrate_kbps
        };

        arguments.push("-b:v".to_owned());
        arguments.push(format!("{aimed_at_kbps}k"));
    }

    arguments.push("-maxrate".to_owned());
    arguments.push(format!("{max_bitrate_kbps}k"));
    arguments.push("-bufsize".to_owned());
    arguments.push(format!("{}k", max_bitrate_kbps * BUFFER_MULTIPLE));

    arguments
}

/// What to ask a `QSV` encoder for, which is the same request made a different way.
///
/// `QSV` has no mode flag. It reads one out of the numbers, and a ceiling equal to the target reads
/// as constant bitrate there exactly as it does on `VAAPI`. A ceiling a kilobit above the target,
/// which is what Jellyfin does, keeps it out of constant bitrate but not out of starving the frames
/// that need bits, so it is aimed at half its ceiling as `VAAPI` is; see [`INTEL_TARGET_PERCENT`].
///
/// The rest is what Intel's own guidance asks for once the mode is right: macroblock level rate
/// control, which spends bits where a viewer looks rather than evenly across the frame, a buffer of
/// twice the usual depth, and that buffer part filled at the start so the first demanding scene has
/// something to draw on rather than beginning at empty.
///
/// `h264_qsv` refuses to open below a megabit, so a ceiling or a target under that is raised to it,
/// and the ceiling kept a kilobit clear of the target. A stream that cheap is being asked for by a
/// profile nobody can watch comfortably anyway.
///
/// The target was measured on an i5-13500; the buffer and its starting fill are Jellyfin's, since
/// `QSV` cannot currently draw thumbnails on that machine; see VAL-199 and VAL-215.
fn qsv_rate_control_arguments(encoder: &str, max_bitrate_kbps: u32) -> Vec<String> {
    let bitrate = max_bitrate_kbps.max(QSV_SMALLEST_BITRATE_KBPS);
    let aimed_at = (bitrate * INTEL_TARGET_PERCENT / 100).max(QSV_SMALLEST_BITRATE_KBPS);
    let ceiling = bitrate.max(aimed_at + 1);

    let mut arguments = Vec::new();

    if QSV_MACROBLOCK_ENCODERS.contains(&encoder) {
        arguments.push("-mbbrc".to_owned());
        arguments.push("1".to_owned());
    }

    arguments.push("-b:v".to_owned());
    arguments.push(format!("{aimed_at}k"));
    arguments.push("-maxrate".to_owned());
    arguments.push(format!("{ceiling}k"));
    arguments.push("-rc_init_occupancy".to_owned());
    arguments.push(format!("{}k", bitrate * QSV_INITIAL_OCCUPANCY_MULTIPLE));
    arguments.push("-bufsize".to_owned());
    arguments.push(format!("{}k", bitrate * QSV_BUFFER_MULTIPLE));

    arguments
}

/// The render node a `VAAPI` or `QSV` pipeline is opened on.
pub const DEFAULT_DEVICE: &str = "/dev/dri/renderD128";

/// What a device names an NVIDIA card by.
///
/// A render node is a path, and an NVIDIA card is not opened through one: `CUDA` numbers its
/// cards instead. So a session placed on the second card carries `cuda:1` where another
/// carries `/dev/dri/renderD129`, and the backend that reads it knows which it was given.
pub const CUDA_PREFIX: &str = "cuda:";

/// The NVIDIA card a device names, where it names one.
///
/// The numbers are `CUDA`'s, counted in the order the cards sit on the bus — which is what
/// `nvidia-smi` counts in too, once the transcoder has asked `CUDA` to. See
/// [`crate::devices::CUDA_ORDER`].
#[must_use]
pub fn cuda_index(device: &str) -> Option<u32> {
    device.strip_prefix(CUDA_PREFIX)?.parse().ok()
}

/// Fits a picture inside a box without stretching it or growing it.
///
/// The software chain says this with `force_original_aspect_ratio=decrease`.
/// The hardware scalers do not all have that option, and the obvious
/// expression — clamping each axis on its own — silently squashes anything
/// whose shape differs from the box: a 1920x800 film asked to fit 1280x720
/// comes out 1280x720 rather than 1280x532. So the arithmetic happens here,
/// once, and every backend is handed the answer.
///
/// Both axes are rounded down to even numbers, which every encoder here needs
/// for chroma subsampling.
#[must_use]
pub fn fitted_size(source: (u32, u32), max_width: u32, max_height: u32) -> (u32, u32) {
    let (width, height) = source;

    if width == 0 || height == 0 {
        return (max_width & !1, max_height & !1);
    }

    let by_width = u64::from(width) * u64::from(max_height);
    let by_height = u64::from(height) * u64::from(max_width);
    let limited = by_width.min(by_height);

    let fitted_width = u32::try_from(limited / u64::from(height)).unwrap_or(max_width);
    let fitted_height = u32::try_from(limited / u64::from(width)).unwrap_or(max_height);

    (
        (fitted_width.min(width).max(2)) & !1,
        (fitted_height.min(height).max(2)) & !1,
    )
}

/// Keeps a source's closed captions out of an encode.
///
/// `h264_videotoolbox` carries A53 captions through by default and fails
/// outright on some sources that have them — "Unexpected end of SEI NAL Unit
/// parsing size" — which kills the whole session for a picture that would
/// otherwise encode. Valence delivers subtitles as separate tracks, so there was
/// never anything to preserve here.
///
/// Passed to every encoder rather than only the ones known to accept it. An
/// encoder without the option ignores it and carries on; ffmpeg says so above
/// `error` level, which is quieter than a list of encoder names that has to be
/// right for ever.
pub const NO_EMBEDDED_CAPTIONS: [&str; 2] = ["-a53cc", "0"];

/// The software encoders whose default preset is too slow to play from.
pub const PLAYED_AS_IT_IS_MADE: [&str; 2] = ["libx264", "libx265"];

/// How hard a software encode works for somebody who is watching it being made.
///
/// Their default, `medium`, measured about two and a half times slower than this
/// on a 1080p film, which is the difference between a software fallback keeping
/// up and stalling. Live television and previews already used it. A copy that is
/// kept, a re-encode or a download, keeps the default, since it is made once and
/// watched many times.
pub const PLAYBACK_PRESET: &str = "veryfast";

/// Drops what a copied stream carries from before the point a run seeks to.
///
/// A seek lands the demuxer on the keyframe before the time asked for, and a
/// stream that is copied rather than decoded keeps everything from there: the
/// sound of a film seeking to ten minutes began seven seconds early. An encoded
/// picture starts where it was asked to, so the muxer saw sound before the
/// picture and cut the first segments short. Measured on Valence's `FFmpeg`
/// 8.1.3, copied sound with a run from 600 seconds gave segments of 1.42, 0.58,
/// 1.46 and 0.54 seconds where the playlist promised two each; with this, two
/// each. Only where the picture lands where it is sought: a copied picture
/// starts on that earlier keyframe, and needs the sound from there with it.
pub const DROP_COPIED_BEFORE_THE_START: [&str; 2] = ["-copypriorss", "0"];

/// Tells the encoder to put a keyframe where every segment has to begin.
///
/// `-hls_time` is a request, not an instruction. The muxer can only start a
/// segment on a keyframe, so asking for four seconds from a source with a ten
/// second GOP produces ten second segments and no complaint at all. Measured on
/// a realistic encode — B-frames, ten second GOP — Valence asked for four and got
/// six segments of exactly ten. Forcing them gives fifteen of exactly four, and
/// drops the first segment from 9.5 MB to 3.7 MB.
///
/// That first segment is what a viewer waits for before anything appears, and
/// what has to be fetched again after every seek, because a seek starts a new
/// session and a new session encodes from nothing. Segments larger than asked
/// for make every one of those waits longer and lumpier.
///
/// The count starts from nought on every run. `FFmpeg` measures `t` from the
/// first frame the encoder is handed (`ref_pts` in `fftools/ffmpeg_enc.c`), not
/// from the film's clock, so a run that starts part way in already counts from
/// where it starts. Adding the start as well, as this once did, waited that
/// many seconds again before the second keyframe: measured on Valence's
/// `FFmpeg` 8.1.3, a run from ten seconds made a first segment of ten seconds
/// where the playlist promised four.
///
/// Only meaningful where Valence is encoding. A copied stream keeps the keyframes
/// it already has and there is no encoder to instruct.
#[must_use]
fn force_key_frames_argument(segment_seconds: u32) -> String {
    format!("expr:gte(t,n_forced*{segment_seconds})")
}

/// Where a run begins.
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct SegmentStart {
    /// The segment's index, which its files are numbered from.
    pub index: u32,
    /// Where to seek to, which is inside that segment rather than at its edge.
    ///
    /// A seek lands on the last keyframe whose *decode* time is at or before
    /// the time asked for, and a keyframe is decoded before it is shown — by
    /// 0.376 seconds on the film this was measured against. Asking for the
    /// exact boundary therefore lands on the keyframe before it, and a run
    /// that starts a segment early writes every segment one place out for as
    /// long as it lasts.
    ///
    /// Asking from inside the segment cannot overshoot, because the next
    /// keyframe is its far edge. Measured: `-ss 2394.1` started at 2383.673
    /// and `-ss 2394.6` started at 2394.100, exactly where the playlist says
    /// segment 596 begins.
    pub seconds: f64,
}

/// A fully resolved transcode instruction.
///
/// The `FFmpeg` command line is always built from this struct and never
/// assembled from strings at call sites, so that invocations are
/// deterministic, unit testable without spawning a process, and loggable in
/// full for support.
#[derive(Debug, Clone, PartialEq)]
pub struct TranscodePlan {
    pub spec: SessionSpec,
    pub output_directory: String,
    /// The render node VAAPI and QSV are opened on.
    ///
    /// A property of the host rather than of the output, so it is deliberately
    /// not part of the session key: pointing Valence at a different card should
    /// not orphan every segment already on disk.
    pub device: String,
    /// Who made the card the session runs on, where that is known.
    ///
    /// `VAAPI` drives AMD's cards as well as Intel's, and only Intel's encoder was measured to need
    /// its target below its ceiling; see [`INTEL_TARGET_PERCENT`].
    pub vendor: Vendor,
    /// Which of the filters this backend needs the build actually has.
    ///
    /// Asked rather than assumed. `scale_vt` arrived in `FFmpeg` 7.0 and some
    /// builds ship `scale_npp` in place of `scale_cuda`, so the filter is a
    /// property of the binary. Assuming it exists produces a chain that fails
    /// and falls back to software, which costs most of the saving and says
    /// nothing about why.
    pub device_filters: DeviceFilters,
    /// Which segment this run starts at, and where that segment begins.
    ///
    /// A run walks forward from here until it is stopped, so a viewer seeking
    /// far ahead gets a new run rather than a wait for the old one to arrive.
    /// The number matters as much as the time: `-start_number` makes the files
    /// a run writes carry their place in the film, so the playlist can name
    /// them before any run has produced them and a later run picks up where an
    /// earlier one was stopped.
    ///
    /// Nought for a film played from the beginning, which is the common case.
    pub start_at: SegmentStart,
    /// What to ask the muxer to cut at, in seconds.
    ///
    /// Not the same as the segment length asked for, and deliberately so. The
    /// muxer can only cut on a keyframe, and its target advances by this much
    /// per cut whether or not a cut lands where the target was — so on a copied
    /// stream, asking for less than the closest pair of keyframes is what makes
    /// every run cut in the same places wherever it started. Where Valence encodes
    /// it puts the keyframes itself and this is simply the length wanted.
    ///
    /// See [`crate::keyframes::cut_interval`].
    pub cut_seconds: f64,
}

/// The manifest file every session writes.
pub const MANIFEST_NAME: &str = "index.m3u8";

/// The playlist ffmpeg writes as it goes.
///
/// Deliberately not [`MANIFEST_NAME`]. The playlist Valence serves describes the
/// whole film and is written before any of it is transcoded; ffmpeg's own
/// grows as segments appear and would overwrite it on every run. Only the
/// segments the run writes are wanted from it — the head of the transcode is
/// read from the directory instead.
pub const RUN_PLAYLIST_NAME: &str = "run.m3u8";

impl TranscodePlan {
    /// Adds the video arguments, saying whether they mapped the streams.
    ///
    /// Compositing bitmap subtitles has to name its own inputs and output, so
    /// that branch maps the streams itself; every other route leaves it to the
    /// caller. Handing that fact back rather than working it out a second time
    /// downstream is what stops the two disagreeing and mapping the source
    /// video alongside the composited one.
    /// Where this run's encoder must put its keyframes.
    fn forced_keyframes(&self) -> String {
        force_key_frames_argument(self.spec.segment_seconds)
    }

    /// What a copied video stream has to be marked as, where it has to be
    /// marked at all.
    ///
    /// Only in fragmented MP4, and only for the two codecs whose tag says where
    /// the parameter sets live. `hvc1` and `avc1` put them in the configuration
    /// record, which is what a player reads before it decodes anything; `hev1`
    /// and `avc3` allow them in the stream instead, and Safari refuses that
    /// outright while Chromium decodes nothing from it, so a perfectly good copy
    /// arrives as sound over a black picture.
    ///
    /// `FFmpeg` writes `hev1` for HEVC unless it is told otherwise, and `avc1`
    /// for H.264. Saying both leaves neither to a default: a session is where a
    /// file that arrived marked the wrong way gets marked the right way, and
    /// that is the whole reason such a file is sent through one.
    ///
    /// Transport streams carry no codec tag at all, so there is nothing to say.
    fn copied_video_tag(&self) -> Option<&'static str> {
        if !self.spec.container.needs_init_segment() {
            return None;
        }

        match self.spec.source_video_codec.as_deref() {
            Some("hevc") => Some("hvc1"),
            Some("h264") => Some("avc1"),
            _ => None,
        }
    }

    /// The encoder a session's picture is made with, on the card it was placed on.
    fn encoder_arguments(&self, encoder: &str) -> Vec<String> {
        let mut arguments = vec!["-c:v".to_owned(), encoder.to_owned()];

        arguments.extend(
            self.spec
                .hardware_accel
                .encoder_device_arguments(&self.device),
        );
        arguments.extend(media_foundation_arguments(encoder));
        arguments.extend(low_power_arguments(
            encoder,
            self.device_filters.h264_at_low_power,
        ));

        arguments
    }

    fn push_video_args(&self, args: &mut Vec<String>) -> bool {
        let mut is_mapped = false;

        match &self.spec.video {
            VideoAction::Copy => {
                args.push("-c:v".into());
                args.push("copy".into());

                if let Some(tag) = self.copied_video_tag() {
                    args.push("-tag:v".into());
                    args.push(tag.into());
                }
            }
            VideoAction::Encode {
                encoder,
                max_bitrate_kbps,
                max_width,
                max_height,
                tone_map,
                deinterlace,
                square_pixels,
            } => {
                args.extend(self.encoder_arguments(encoder));
                args.extend(rate_control_arguments(
                    encoder,
                    *max_bitrate_kbps,
                    self.vendor,
                ));
                args.extend(forced_idr_arguments(encoder));
                args.extend(
                    NO_EMBEDDED_CAPTIONS
                        .iter()
                        .map(|argument| (*argument).to_owned()),
                );
                args.push("-force_key_frames".into());
                args.push(self.forced_keyframes());

                let route = frame_route(&self.spec, self.device_filters);

                if let (Some(pipeline), Some(source)) =
                    (self.spec.hardware_accel.pipeline(), self.spec.source_size)
                {
                    let (width, height) = fitted_size(source, *max_width, *max_height);

                    let scale = device_chain(
                        pipeline,
                        tone_map
                            .and(on_device_tone_map_filter(&self.spec, self.device_filters))
                            .as_deref(),
                        width,
                        height,
                        !takes_ten_bit(encoder),
                    );

                    match route {
                        FrameRoute::OnDevice => {
                            args.push("-vf".into());
                            args.push(scale);

                            return is_mapped;
                        }
                        FrameRoute::DownAndBack => {
                            if let Some((path, index)) =
                                self.spec.subtitles.text_source(&self.spec.input_path)
                            {
                                args.push("-vf".into());
                                args.push(format!(
                                    "{scale},hwdownload,format={},subtitles='{}':si={index},hwupload",
                                    pipeline.download_format,
                                    escape_filter_path(path),
                                ));

                                return is_mapped;
                            }
                        }
                        FrameRoute::Composited => {
                            if let Some(graph) = composited_graph(
                                &scale,
                                pipeline,
                                &self.spec.subtitles,
                                &self.spec.input_path,
                                (width, height),
                                self.start_at.seconds,
                            ) {
                                args.push("-filter_complex".into());
                                args.push(graph);
                                self.push_graph_maps(args);

                                return true;
                            }
                        }
                        FrameRoute::InSoftware => {}
                    }
                }

                if MEDIA_FOUNDATION_ENCODERS.contains(&encoder.as_str()) {
                    args.push("-pix_fmt".into());
                    args.push(system_memory_format(encoder).into());
                }

                let chain = video_filter_chain(
                    *max_width,
                    *max_height,
                    *tone_map,
                    self.text_burn_in(),
                    *deinterlace,
                    *square_pixels,
                );

                is_mapped = self.push_software_video(args, &chain, *max_width, *max_height);
            }
        }

        is_mapped
    }

    /// Puts the software chain on the command, as a graph where a bitmap
    /// subtitle has to be drawn over it and as a plain filter otherwise.
    ///
    /// A bitmap subtitle is a second stream, so it cannot be reached from a
    /// linear chain and the whole thing becomes a graph with named outputs —
    /// which is also why this answers whether it mapped the streams itself.
    fn push_software_video(
        &self,
        args: &mut Vec<String>,
        chain: &str,
        max_width: u32,
        max_height: u32,
    ) -> bool {
        if let SubtitleAction::BurnIn {
            subtitle_index,
            is_image_based: true,
            ..
        } = &self.spec.subtitles
        {
            args.push("-filter_complex".into());
            args.push(self.software_composited_graph(
                chain,
                *subtitle_index,
                max_width,
                max_height,
            ));
            self.push_graph_maps(args);

            return true;
        }

        args.push("-vf".into());
        args.push(if self.uploads_for_the_encoder() {
            format!("{chain},{SOFTWARE_UPLOAD}")
        } else {
            chain.to_owned()
        });

        false
    }

    /// The devices a session that decodes on the card opens, with `OpenCL`'s as the filter device
    /// where its frames are lent to `tonemap_opencl`.
    fn decoding_devices(&self) -> Vec<String> {
        let devices = self.spec.hardware_accel.device_arguments(&self.device);

        if self.lends_frames_to_opencl() {
            lending_to_opencl(devices)
        } else {
            devices
        }
    }

    /// Whether this session's frames are lent to `tonemap_opencl` on their way.
    fn lends_frames_to_opencl(&self) -> bool {
        matches!(
            &self.spec.video,
            VideoAction::Encode {
                tone_map: Some(_),
                ..
            }
        ) && frame_route(&self.spec, self.device_filters).decodes_on_the_device()
            && on_device_tone_map_filter(&self.spec, self.device_filters)
                .is_some_and(|mapper| lends_to_opencl(&mapper))
    }

    /// Whether frames worked on in system memory have to be uploaded for the
    /// encoder.
    ///
    /// A session takes the software route for an interlaced or non-square
    /// source, a tone map the card cannot do or a bitmap subtitle without a
    /// compositor, and on `VAAPI` it still encodes on the card. Handing that
    /// encoder system memory frames failed every such run, which then fell back
    /// to decoding and encoding on the processor.
    fn uploads_for_the_encoder(&self) -> bool {
        matches!(self.spec.video, VideoAction::Encode { .. })
            && self.spec.hardware_accel.needs_uploaded_frames()
    }

    /// The subtitle the software chain renders itself, if there is one.
    ///
    /// Only text: the `subtitles` filter draws from the file, and a bitmap
    /// subtitle is a second stream that a linear chain cannot reach.
    fn text_burn_in(&self) -> Option<(&str, u32)> {
        self.spec.subtitles.text_source(&self.spec.input_path)
    }

    /// Draws a bitmap subtitle on in system memory.
    ///
    /// The route every build without the backend's compositor takes, which is
    /// every stock one — and the route 18.6% of the reference library needs,
    /// since a bitmap subtitle cannot be turned into text and so cannot be sent
    /// for the client to draw.
    ///
    /// The size is worked out here rather than left to an expression because
    /// the subtitle has to be brought to the same size as the picture, and
    /// `pad` needs a number. `scale_filter` fits the picture inside the box
    /// without exceeding the source, which is exactly what `fitted_size`
    /// computes, so the two agree. A spec carrying no source size is not a case
    /// the server produces — it always sends the item's own dimensions — so the
    /// box is a floor rather than a guess.
    fn software_composited_graph(
        &self,
        chain: &str,
        subtitle_index: u32,
        max_width: u32,
        max_height: u32,
    ) -> String {
        let (width, height) = self
            .spec
            .source_size
            .map_or((max_width, max_height), |source| {
                fitted_size(source, max_width, max_height)
            });

        let upload = if self.uploads_for_the_encoder() {
            format!(",{SOFTWARE_UPLOAD}")
        } else {
            String::new()
        };

        format!(
            "[0:v]{chain}[base];{}[sub];\
             [base][sub]overlay=eof_action=pass:repeatlast=0{upload}[v]",
            bitmap_subtitle_branch(subtitle_index, width, height)
        )
    }

    /// Names the streams a filter graph produces.
    ///
    /// A graph labels its output, and once anything is mapped explicitly
    /// `FFmpeg` stops choosing streams by itself — so the audio has to be named
    /// here too or it is dropped. `0:a?` rather than `0:a` because a file with
    /// no audio should still transcode rather than fail to start.
    fn push_graph_maps(&self, args: &mut Vec<String>) {
        args.push("-map".into());
        args.push("[v]".into());
        args.push("-map".into());
        args.push(match self.spec.audio_stream_index {
            Some(index) => format!("0:{index}"),
            None => "0:a?".into(),
        });
    }

    /// How the audio is treated, which is the same wherever it is asked for.
    ///
    /// Encoded audio is resampled with `async=1`, which is what keeps it beside
    /// the picture. `FFmpeg` does not do this on its own: told nothing, it
    /// writes out however many samples it decoded and lets the timestamps fall
    /// where they may. A source whose audio has a gap in it — a stream that
    /// starts late, a splice, a track that was itself remuxed once already —
    /// then plays back progressively further ahead of the picture, because
    /// every missing sample is a fraction of a second the audio never waits.
    ///
    /// `async=1` makes it wait: samples are padded where the source skipped and
    /// dropped where it doubled, so the audio clock is held to the timeline
    /// rather than to the count of samples decoded.
    ///
    /// It is deliberately not given `first_pts=0`, which is the other half of
    /// the usual advice. That pins the first sample to zero, and every segment
    /// here is cut with `-ss` and `-copyts` — its timestamps start at wherever
    /// in the film it begins. Pinning those to zero would not correct an offset,
    /// it would introduce one the length of everything before it.
    ///
    /// Copied audio is left alone, since a stream nothing decodes cannot be
    /// filtered. Drift in a copied track is drift the source arrived with.
    fn push_audio_args(&self, args: &mut Vec<String>) {
        match &self.spec.audio {
            AudioAction::Copy => {
                args.push("-c:a".into());
                args.push("copy".into());
            }
            AudioAction::Encode {
                encoder,
                channels,
                max_bitrate_kbps,
            } => {
                args.push("-c:a".into());
                args.push(encoder.clone());
                args.push("-ac".into());
                args.push(channels.to_string());
                args.push("-b:a".into());
                args.push(format!("{max_bitrate_kbps}k"));
                args.push("-af".into());
                args.push("aresample=async=1".into());
            }
        }
    }

    /// Adds the arguments for a run that carries the sound alone.
    ///
    /// The output-side `-ss 0` drops any frame timed before the film begins. An
    /// encoder's priming, or a source whose audio leads its picture, puts the first
    /// frame a few milliseconds below zero, and fragmented MP4 records a fragment's
    /// start in an unsigned field: written there, minus five milliseconds becomes
    /// eighteen quintillion, and a browser refuses the whole track.
    fn push_audio_alone_args(&self, args: &mut Vec<String>) {
        if let Some(index) = self.spec.audio_stream_index {
            args.push("-map".into());
            args.push(format!("0:{index}"));
        }

        args.push("-vn".into());
        args.push("-sn".into());
        args.push("-dn".into());

        self.push_audio_args(args);

        args.push("-ss".into());
        args.push("0".into());
    }

    /// The same decisions, written as one progressive file rather than segments.
    ///
    /// A download is the same transcode a session would have done — this exists
    /// so that it is provably the same, rather than a second implementation
    /// free to drift from the first. What it leaves out is everything about
    /// segmenting: no `-ss`, since a kept file starts at the beginning, and no
    /// `-copyts`, whose whole purpose is to keep timestamps comparable across
    /// separately produced chunks. Carrying it here would write a file whose
    /// first frame is at the source's start time rather than at zero, which
    /// some players show as a gap and others refuse.
    ///
    /// The caller adds the muxer, the output and any extra tracks, because
    /// those are the parts a download decides for itself.
    #[must_use]
    pub fn to_download_args(&self) -> Vec<String> {
        self.to_download_args_from(0, &[])
    }

    /// Names the input, read through the concat demuxer where it is the list
    /// joining a film's parts, through the relay where it is a remote file, and
    /// as a plain file, allowed no protocol but `file` and `pipe`, otherwise.
    fn push_input(&self, args: &mut Vec<String>) {
        if let Some(relayed) = crate::remote_input::relay_address_of(&self.spec.input_path) {
            args.extend(crate::remote_input::RELAY_INPUT.map(str::to_owned));
            args.push("-i".into());
            args.push(relayed);

            return;
        }

        if crate::joined_input::is_joined(&self.spec.input_path) {
            args.extend(crate::joined_input::CONCAT_INPUT.map(str::to_owned));
        } else {
            args.extend(crate::joined_input::LOCAL_INPUT.map(str::to_owned));
        }

        args.push("-i".into());
        args.push(self.spec.input_path.clone());
    }

    /// The same, resuming from part of the way in.
    ///
    /// A download stopped part way through keeps what it finished, so what it
    /// asks for next starts where those left off. `-ss` before the input seeks
    /// rather than decodes-and-discards, which is what makes resuming an hour
    /// into a film cost nothing.
    ///
    /// Everything up to and including the input: the banner, the card to open where the frames go
    /// through it, where to seek to, and the file itself.
    ///
    /// Shared rather than written twice, so that a download and a kept rendition provably open the
    /// same file on the same card in the same way. What differs between them starts after this.
    fn push_open(&self, args: &mut Vec<String>, from_seconds: u32) {
        args.extend(
            ["-hide_banner", "-nostdin", "-loglevel", "error"]
                .iter()
                .map(|argument| (*argument).to_owned()),
        );

        let on_the_gpu = frame_route(&self.spec, self.device_filters).decodes_on_the_device();

        if on_the_gpu {
            args.extend(self.decoding_devices());

            if let Some(pipeline) = self.spec.hardware_accel.pipeline() {
                args.push("-hwaccel".into());
                args.push(pipeline.decodes_with.into());
                args.extend(
                    self.spec
                        .hardware_accel
                        .decoder_device_arguments(&self.device),
                );
                args.push("-hwaccel_output_format".into());
                args.push(pipeline.decoded_format.into());
                args.push("-noautorotate".into());
            }
        } else if self.uploads_for_the_encoder() {
            args.extend(self.spec.hardware_accel.device_arguments(&self.device));
        }

        if from_seconds > 0 {
            args.push("-ss".into());
            args.push(from_seconds.to_string());
        }

        self.push_input(args);
    }

    #[must_use]
    pub fn to_download_args_from(
        &self,
        from_seconds: u32,
        audio_stream_indexes: &[u32],
    ) -> Vec<String> {
        let mut args: Vec<String> = Vec::new();

        self.push_open(&mut args, from_seconds);

        let is_mapped = self.push_video_args(&mut args);

        if !is_mapped {
            args.push("-map".into());
            args.push("0:v:0".into());

            let chosen: Vec<String> = if audio_stream_indexes.is_empty() {
                vec![self
                    .spec
                    .audio_stream_index
                    .map_or_else(|| "0:a:0?".to_owned(), |index| format!("0:{index}"))]
            } else {
                audio_stream_indexes
                    .iter()
                    .map(|index| format!("0:{index}"))
                    .collect()
            };

            for stream in chosen {
                args.push("-map".into());
                args.push(stream);
            }
        }

        self.push_audio_args(&mut args);

        args
    }

    /// Adds the colour the source declared, so the output declares the same.
    ///
    /// The one HDR mistake that passes every automated check. A PQ source re-encoded without its
    /// transfer and primaries carried through produces a file that is perfectly valid, the right
    /// duration, the right size, and grey — because the bytes no longer say what they are, and
    /// every player reads them as ordinary range. It is the most common way to ruin a 4K file and
    /// nothing downstream would ever catch it.
    ///
    /// Only where the picture is being encoded. A copied stream keeps its own declarations, and
    /// these arguments would be ignored anyway. Only what the source actually stated, too: ffmpeg
    /// writes `unknown` into a file given the word, where saying nothing leaves the default.
    ///
    /// x265 additionally wants telling, because it writes its own headers rather than taking
    /// ffmpeg's. `repeat-headers` puts them on every keyframe, which is what lets a player that
    /// joined late know what it is looking at.
    fn push_colour_args(&self, args: &mut Vec<String>, colour: &ColourMetadata) {
        let VideoAction::Encode { encoder, .. } = &self.spec.video else {
            return;
        };

        for (flag, value) in [
            ("-color_primaries", colour.primaries.as_ref()),
            ("-color_trc", colour.transfer.as_ref()),
            ("-colorspace", colour.matrix.as_ref()),
            ("-color_range", colour.range.as_ref()),
        ] {
            if let Some(value) = value {
                args.push(flag.into());
                args.push(value.clone());
            }
        }

        if encoder == "libx265" && colour.is_high_dynamic_range() {
            args.push("-x265-params".into());
            args.push("hdr-opt=1:repeat-headers=1".into());
        }
    }

    /// Adds the maps and the codecs for every track a kept file carries beyond its picture.
    ///
    /// Written per track rather than per stream type, which is the whole point. `-c:a` applies to
    /// everything mapped, so a file with a lossless 7.1 track and a stereo commentary would have
    /// both put through the same encoder at the same channel count — the commentary re-encoded for
    /// nothing, and the surround track narrowed whether or not anybody asked.
    fn push_carried_tracks(args: &mut Vec<String>, carry: &TrackCarry) {
        for track in &carry.audio {
            args.push("-map".into());
            args.push(format!("0:{}", track.stream_index()));
        }

        for index in &carry.subtitle_stream_indexes {
            args.push("-map".into());
            args.push(format!("0:{index}"));
        }

        if carry.keeps_chapters {
            args.push("-map".into());
            args.push("0:t?".into());
        }

        for (position, track) in carry.audio.iter().enumerate() {
            match track {
                AudioCarry::Copy { .. } => {
                    args.push(format!("-c:a:{position}"));
                    args.push("copy".into());
                }
                AudioCarry::Encode {
                    encoder,
                    channels,
                    max_bitrate_kbps,
                    ..
                } => {
                    args.push(format!("-c:a:{position}"));
                    args.push(encoder.clone());
                    args.push(format!("-ac:a:{position}"));
                    args.push(channels.to_string());
                    args.push(format!("-b:a:{position}"));
                    args.push(format!("{max_bitrate_kbps}k"));
                }
            }
        }

        if !carry.subtitle_stream_indexes.is_empty() {
            args.push("-c:s".into());
            args.push("copy".into());
        }

        if carry.keeps_chapters {
            args.push("-c:t".into());
            args.push("copy".into());
            args.push("-map_chapters".into());
            args.push("0".into());
            args.push("-map_metadata".into());
            args.push("0".into());
        } else {
            args.push("-map_chapters".into());
            args.push("-1".into());
        }
    }

    /// The same decisions, written as one file somebody keeps.
    ///
    /// A third shape beside the session's segments and the download's progressive MP4, and it
    /// exists because neither of those is safe to put in a library. A session sends one audio track
    /// and leaves subtitles to a sidecar; a download carries a little more and still drops the
    /// chapters, the attachments and the colour. For a file on a plane that is fine. For a file
    /// taking the place of somebody's only copy of a remux, every one of those is a silent
    /// regression discovered months later.
    ///
    /// So this is a single pass rather than segments joined afterwards — `-f segment` cannot carry
    /// chapters and a concat copy cannot put them back — and everything worth keeping is named
    /// rather than left to whatever ffmpeg does unasked.
    ///
    /// The caller adds the output path, and the muxer flags that belong to the container it chose.
    /// `from_seconds` and `for_seconds` are how a sixty second sample is cut out of the middle, and
    /// are nought and nothing for the whole film.
    #[must_use]
    pub fn to_rendition_args(
        &self,
        carry: &TrackCarry,
        from_seconds: u32,
        for_seconds: Option<u32>,
    ) -> Vec<String> {
        let mut args: Vec<String> = Vec::new();

        self.push_open(&mut args, from_seconds);

        let is_mapped = self.push_video_args(&mut args);

        if !is_mapped {
            args.push("-map".into());
            args.push("0:v:0".into());
        }

        Self::push_carried_tracks(&mut args, carry);
        self.push_colour_args(&mut args, &carry.colour);

        if let Some(seconds) = for_seconds {
            args.push("-t".into());
            args.push(seconds.to_string());
        }

        args.push("-max_muxing_queue_size".into());
        args.push("1024".into());

        args
    }

    /// Builds the `FFmpeg` argument vector for this plan.
    #[must_use]
    pub fn to_ffmpeg_args(&self) -> Vec<String> {
        let mut args: Vec<String> = vec![
            "-hide_banner".into(),
            "-nostdin".into(),
            "-loglevel".into(),
            "error".into(),
        ];

        let on_the_gpu = frame_route(&self.spec, self.device_filters).decodes_on_the_device();

        if on_the_gpu {
            args.extend(self.decoding_devices());

            if let Some(pipeline) = self.spec.hardware_accel.pipeline() {
                args.push("-hwaccel".into());
                args.push(pipeline.decodes_with.into());
                args.extend(
                    self.spec
                        .hardware_accel
                        .decoder_device_arguments(&self.device),
                );
                args.push("-hwaccel_output_format".into());
                args.push(pipeline.decoded_format.into());
                args.push("-noautorotate".into());
            }
        }

        if !on_the_gpu && self.uploads_for_the_encoder() {
            args.extend(self.spec.hardware_accel.device_arguments(&self.device));
        }

        if self.start_at.seconds > 0.0 {
            args.push("-ss".into());
            args.push(format!("{:.6}", self.start_at.seconds));
        }

        args.push("-copyts".into());

        self.push_input(&mut args);

        match self.spec.track {
            Track::Both => {
                let is_mapped = self.push_video_args(&mut args);

                if let Some(index) = self.spec.audio_stream_index {
                    if !is_mapped {
                        args.push("-map".into());
                        args.push("0:v:0".into());
                        args.push("-map".into());
                        args.push(format!("0:{index}"));
                    }
                }

                self.push_audio_args(&mut args);
            }
            Track::Video => {
                self.push_video_args(&mut args);
                args.push("-an".into());
            }
            Track::Audio => self.push_audio_alone_args(&mut args),
        }

        if let (VideoAction::Encode { encoder, .. }, false) =
            (&self.spec.video, self.spec.track == Track::Audio)
        {
            if PLAYED_AS_IT_IS_MADE.contains(&encoder.as_str()) {
                args.extend(["-preset".to_owned(), PLAYBACK_PRESET.to_owned()]);
            }
        }

        if self.start_at.seconds > 0.0 && self.spec.starts_where_sought() {
            args.extend(
                DROP_COPIED_BEFORE_THE_START
                    .iter()
                    .map(|argument| (*argument).to_owned()),
            );
        }

        args.push("-avoid_negative_ts".into());
        args.push("disabled".into());
        args.push("-f".into());
        args.push("hls".into());
        args.push("-muxdelay".into());
        args.push("0".into());
        args.push("-muxpreload".into());
        args.push("0".into());
        args.push("-hls_time".into());
        args.push(format!("{:.6}", self.cut_seconds));
        args.push("-hls_playlist_type".into());
        args.push("event".into());
        args.push("-hls_list_size".into());
        args.push("0".into());
        args.push("-start_number".into());
        args.push(self.start_at.index.to_string());

        if self.spec.container.needs_init_segment() {
            args.push("-hls_segment_options".into());
            args.push("movflags=+frag_discont+skip_sidx".into());
            args.push("-hls_segment_type".into());
            args.push("fmp4".into());
            args.push("-hls_fmp4_init_filename".into());
            args.push(INIT_SEGMENT_NAME.into());
        }

        args.push("-hls_segment_filename".into());
        args.push(format!(
            "{}/segment%05d.{}",
            self.output_directory,
            self.spec.container.extension()
        ));
        args.push(format!("{}/{RUN_PLAYLIST_NAME}", self.output_directory));

        args
    }
}

#[cfg(test)]
mod tests {
    use super::{
        composited_graph, cuda_index, device_chain, filter_name, filter_names, fitted_size,
        force_key_frames_argument, forced_idr_arguments, frame_route, high_profile,
        keeps_frames_on_the_gpu, media_foundation_arguments, opencl_tone_map,
        rate_control_arguments, software_equivalent, system_memory_format, takes_ten_bit,
        tone_map_format, AudioAction, AudioCarry, DeviceFilters, DeviceToneMaps, FrameRoute,
        HardwareAccel, Platform, SegmentContainer, SegmentStart, SessionSpec, SubtitleAction,
        ToneMapping, Track, TrackCarry, TranscodePlan, VideoAction, DEFAULT_DEVICE,
        TEXT_OVERLAY_FPS, VAAPI,
    };
    use crate::devices::Vendor;
    use crate::media::{ColourMetadata, VideoRange};
    use sha2::{Digest, Sha256};

    /// A build with a scaler and no compositor, as the existing routes assume.
    const SCALER_ONLY: DeviceFilters = DeviceFilters {
        scaler: true,
        overlay: false,
        tone_maps: DeviceToneMaps {
            own: false,
            through_opencl: false,
        },
        h264_at_low_power: false,
    };

    /// A build with both, as the shipped package has.
    const FULL: DeviceFilters = DeviceFilters {
        scaler: true,
        overlay: true,
        tone_maps: DeviceToneMaps {
            own: true,
            through_opencl: false,
        },
        h264_at_low_power: false,
    };

    /// The shipped package on a machine that has also proved it can lend frames to `OpenCL`.
    #[cfg(unix)]
    const WITH_OPENCL: DeviceFilters = DeviceFilters {
        tone_maps: DeviceToneMaps {
            own: true,
            through_opencl: true,
        },
        ..FULL
    };

    fn spec() -> SessionSpec {
        SessionSpec {
            input_path: "/media/film.mkv".into(),
            start_seconds: 0,
            segment_seconds: 4,
            hardware_accel: HardwareAccel::None,
            video: VideoAction::Copy,
            audio: AudioAction::Copy,
            audio_stream_index: None,
            subtitles: SubtitleAction::None,
            source_size: None,
            container: SegmentContainer::Fmp4,
            source_video_codec: None,
            source_pixel_format: None,
            decoded_on: None,
            fallback_bitrate_kbps: None,
            track: Track::Both,
            source_range: None,
            source_range_base: None,
            needs_idr_keyframes: false,
        }
    }

    fn copying(codec: &str, container: SegmentContainer) -> SessionSpec {
        SessionSpec {
            video: VideoAction::Copy,
            container,
            source_video_codec: Some(codec.to_owned()),
            ..spec()
        }
    }

    /// `FFmpeg` writes `hev1` for HEVC in MP4 unless it is told otherwise, and
    /// a player given `hev1` shows a black picture and plays the sound.
    #[test]
    fn marks_a_copied_hevc_stream_as_hvc1_in_fragmented_mp4() {
        let args = plan(copying("hevc", SegmentContainer::Fmp4)).to_ffmpeg_args();

        assert!(args.windows(2).any(|pair| pair == ["-tag:v", "hvc1"]));
    }

    /// A transport stream carries no codec tag, so there is nothing to say.
    #[test]
    fn marks_nothing_when_the_segments_are_transport_streams() {
        let args = plan(copying("hevc", SegmentContainer::MpegTs)).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument == "-tag:v"));
    }

    /// H.264 has the same two markings as HEVC — `avc1` out of band and `avc3`
    /// in band. `FFmpeg` writes `avc1`, and saying so leaves nothing to a
    /// default: a file that arrived marked `avc3` is sent through a session
    /// precisely so it comes out marked the other way.
    #[test]
    fn marks_a_copied_h264_stream_as_avc1_in_fragmented_mp4() {
        let args = plan(copying("h264", SegmentContainer::Fmp4)).to_ffmpeg_args();

        assert!(args.windows(2).any(|pair| pair == ["-tag:v", "avc1"]));
    }

    /// Everything else has one marking, and nothing to say about it.
    #[test]
    fn leaves_the_tag_alone_for_a_codec_with_only_one() {
        let args = plan(copying("av1", SegmentContainer::Fmp4)).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument == "-tag:v"));
    }

    /// An encode writes whatever the encoder produces, which is not the source.
    #[test]
    fn leaves_the_tag_alone_when_encoding() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_videotoolbox".into(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            source_video_codec: Some("hevc".into()),
            ..spec()
        };

        assert!(!plan(spec).to_ffmpeg_args().iter().any(|a| a == "-tag:v"));
    }

    /// `-hls_time` is a request the muxer can only honour on a keyframe.
    ///
    /// Measured before this: a four second request against a ten second GOP
    /// produced ten second segments and said nothing. The two numbers have to
    /// be the same one, so this reads both out of the emitted arguments rather
    /// than asserting the expression in isolation.
    /// A run that seeks counts from nought, since the encoder measures from the
    /// first frame it is handed. Counting from where the run starts as well put
    /// the second keyframe that many seconds too late.
    #[test]
    fn counts_forced_keyframes_from_the_first_frame_of_the_run() {
        let mut session = plan(on_gpu(HardwareAccel::Vaapi));
        session.start_at = SegmentStart {
            index: 267,
            seconds: 1068.0,
        };

        let args = session.to_ffmpeg_args();

        assert!(args
            .windows(2)
            .any(|pair| pair == ["-force_key_frames", "expr:gte(t,n_forced*4)"]));
    }

    #[test]
    fn cuts_keyframes_where_segments_are_asked_to_begin() {
        let args = plan(on_gpu(HardwareAccel::Vaapi)).to_ffmpeg_args();

        let forced = args
            .windows(2)
            .find(|pair| pair[0] == "-force_key_frames")
            .map(|pair| pair[1].clone())
            .expect("keyframes are forced");

        let segment: f64 = args
            .windows(2)
            .find(|pair| pair[0] == "-hls_time")
            .and_then(|pair| pair[1].parse().ok())
            .expect("a segment length");

        assert_eq!(forced, format!("expr:gte(t,n_forced*{})", segment.round()));
    }

    fn drops_copied_packets(args: &[String]) -> bool {
        args.windows(2).any(|pair| pair == ["-copypriorss", "0"])
    }

    /// An encode that seeks starts its picture where it was asked to, so sound
    /// copied from the keyframe before would start the segments early.
    #[test]
    fn drops_copied_sound_from_before_where_an_encode_starts() {
        let mut session = plan(on_gpu(HardwareAccel::Vaapi));
        session.start_at = SegmentStart {
            index: 300,
            seconds: 600.0,
        };

        assert!(drops_copied_packets(&session.to_ffmpeg_args()));
    }

    /// A copied picture begins on the keyframe before, and its sound with it.
    #[test]
    fn keeps_what_a_copied_picture_needs_from_before_the_seek() {
        let mut session = plan(SessionSpec {
            video: VideoAction::Copy,
            ..spec()
        });
        session.start_at = SegmentStart {
            index: 300,
            seconds: 601.0,
        };

        assert!(!drops_copied_packets(&session.to_ffmpeg_args()));
    }

    #[test]
    fn encodes_in_software_quickly_enough_to_be_watched() {
        let session = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        });

        assert!(session
            .to_ffmpeg_args()
            .windows(2)
            .any(|pair| pair == ["-preset", "veryfast"]));
        assert!(!plan(on_gpu(HardwareAccel::Vaapi))
            .to_ffmpeg_args()
            .iter()
            .any(|argument| argument == "-preset"));
    }

    #[test]
    fn drops_nothing_for_a_run_from_the_beginning() {
        assert!(!drops_copied_packets(
            &plan(on_gpu(HardwareAccel::Vaapi)).to_ffmpeg_args()
        ));
    }

    #[test]
    fn begins_an_encode_or_sound_alone_where_it_is_sought_and_a_copy_on_a_keyframe() {
        let copied = SessionSpec {
            video: VideoAction::Copy,
            ..spec()
        };

        assert!(on_gpu(HardwareAccel::Vaapi).starts_where_sought());
        assert!(SessionSpec {
            track: Track::Audio,
            ..copied.clone()
        }
        .starts_where_sought());
        assert!(!copied.starts_where_sought());
    }

    #[test]
    fn builds_the_expression_from_the_segment_length() {
        assert_eq!(force_key_frames_argument(4), "expr:gte(t,n_forced*4)");
        assert_eq!(force_key_frames_argument(6), "expr:gte(t,n_forced*6)");
    }

    /// Marking a frame is not the same as being given one a segment can open on.
    ///
    /// QSV emits a plain I frame where it is told to force a keyframe, and HLS
    /// cannot cut on one, so the segments came out at the encoder's own GOP —
    /// 10.43 seconds for a 23.976fps film asked for four — while the playlist
    /// still promised four. The first segment played and the next had nowhere
    /// to start.
    #[test]
    fn tells_qsv_that_a_forced_keyframe_is_an_idr_frame() {
        assert_eq!(forced_idr_arguments("h264_qsv"), ["-forced_idr", "1"]);
        assert_eq!(forced_idr_arguments("hevc_qsv"), ["-forced_idr", "1"]);
    }

    /// NVENC defaults it off the same way, but names the option with a hyphen,
    /// and silently ignores QSV's spelling.
    #[test]
    fn tells_nvenc_the_same_thing_in_its_own_spelling() {
        assert_eq!(forced_idr_arguments("h264_nvenc"), ["-forced-idr", "1"]);
        assert_eq!(forced_idr_arguments("hevc_nvenc"), ["-forced-idr", "1"]);
        assert_eq!(forced_idr_arguments("av1_nvenc"), ["-forced-idr", "1"]);
    }

    /// The encoders that already honour the mark are not handed an option they
    /// do not take, which would fail the encode outright.
    #[test]
    fn says_nothing_to_an_encoder_that_already_cuts_where_it_is_told() {
        assert_eq!(forced_idr_arguments("libx264"), Vec::<String>::new());
        assert_eq!(forced_idr_arguments("h264_vaapi"), Vec::<String>::new());
        assert_eq!(
            forced_idr_arguments("h264_videotoolbox"),
            Vec::<String>::new()
        );
    }

    /// A copied stream keeps the keyframes it already has.
    ///
    /// There is no encoder to instruct, and asking anyway is an argument
    /// ffmpeg has nothing to apply it to.
    #[test]
    fn does_not_ask_a_copied_stream_for_keyframes() {
        let spec = SessionSpec {
            video: VideoAction::Copy,
            ..spec()
        };

        let args = plan(spec).to_ffmpeg_args();

        assert!(
            !args.iter().any(|argument| argument == "-force_key_frames"),
            "{args:?}"
        );
    }

    /// Where a viewer joined is the one thing a plan does not care about.
    #[test]
    fn gives_two_viewers_of_the_same_film_the_same_plan() {
        let beginning = spec();
        let later = SessionSpec {
            start_seconds: 2400,
            ..spec()
        };

        assert_eq!(beginning.plan_id(), later.plan_id());
        assert_ne!(
            beginning.session_id(),
            later.session_id(),
            "the session is still where playback began, which is what the plan is not"
        );
    }

    /// Everything that changes the bytes still changes the plan.
    #[test]
    fn gives_a_different_treatment_a_different_plan() {
        let plain = spec();

        let rescaled = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264".to_owned(),
                max_bitrate_kbps: 4000,
                max_width: 640,
                max_height: 360,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        };
        let resegmented = SessionSpec {
            segment_seconds: 6,
            ..spec()
        };
        let other_audio = SessionSpec {
            audio_stream_index: Some(3),
            ..spec()
        };

        assert_ne!(plain.plan_id(), rescaled.plan_id());
        assert_ne!(plain.plan_id(), resegmented.plan_id());
        assert_ne!(plain.plan_id(), other_audio.plan_id());
    }

    /// A run started part way in still writes the film's own numbering.
    ///
    /// Without this the files a run writes are numbered from nought whatever
    /// their place in the film, so a playlist naming segment three hundred is
    /// never satisfied and a later run overwrites an earlier one's work.
    #[test]
    fn numbers_a_run_from_the_segment_it_starts_at() {
        let mut session = plan(on_gpu(HardwareAccel::Vaapi));
        session.start_at = SegmentStart {
            index: 300,
            seconds: 2306.4,
        };

        let args = session.to_ffmpeg_args();

        assert!(args.windows(2).any(|pair| pair == ["-start_number", "300"]));
        assert!(args.windows(2).any(|pair| pair == ["-ss", "2306.400000"]));
    }

    /// A run that starts part way in still writes the film's own clock.
    ///
    /// Without this its fragments are stamped from nought, so a player that
    /// seeked to forty minutes is handed something claiming to be the opening
    /// second and has nowhere to put it. Measured on the Bluray remux: the
    /// first fragment of a run seeking to 2394.1 carried 0.083 without
    /// `-copyts` and 2394.100 with it.
    #[test]
    fn keeps_the_films_own_timestamps_when_a_run_starts_part_way_in() {
        let mut session = plan(spec());
        session.start_at = SegmentStart {
            index: 300,
            seconds: 2306.4,
        };

        let args = session.to_ffmpeg_args();
        let seek = args.iter().position(|argument| argument == "-ss");
        let copy = args.iter().position(|argument| argument == "-copyts");
        let input = args.iter().position(|argument| argument == "-i");

        assert!(copy.is_some(), "expected -copyts");
        assert!(
            seek < copy && copy < input,
            "expected -ss -copyts before -i"
        );
    }

    /// A run from the beginning has the film's own clock to preserve too.
    ///
    /// A run starting at nought still has something to keep: an audio encoder's
    /// first frame carries a priming delay that puts it before the video, and
    /// ffmpeg's default answer is to shift the whole film forward so nothing is
    /// negative. Measured on a real remux — the playlist, built from the source's
    /// own keyframes, says the second segment begins at 3.458; the media ffmpeg
    /// writes by default begins it at 3.626, putting every boundary in the film
    /// 167ms out of step with the playlist describing it.
    #[test]
    fn keeps_the_films_own_timestamps_from_the_beginning_as_well() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(args.iter().any(|argument| argument == "-copyts"));
        assert!(args
            .windows(2)
            .any(|pair| pair == ["-avoid_negative_ts", "disabled"]));
    }

    /// The muxer must not shift what the playlist has already described.
    ///
    /// `-copyts` alone is not enough: it keeps the timestamps and the muxer
    /// shifts them anyway. Both were measured together, and only together did
    /// the media land on the keyframes the playlist names.
    #[test]
    fn refuses_the_muxers_offer_to_move_the_film_off_its_own_clock() {
        let mut sought = plan(spec());
        sought.start_at = SegmentStart {
            index: 300,
            seconds: 2306.4,
        };

        for session in [plan(spec()), sought] {
            let args = session.to_ffmpeg_args();

            assert!(
                args.windows(2)
                    .any(|pair| pair == ["-avoid_negative_ts", "disabled"]),
                "expected the shift to be refused"
            );
        }
    }

    /// Fragmented MP4 needs the initial delay written into its fragments, and
    /// no index box written over the boundaries.
    ///
    /// Without `frag_discont` the delay never reaches `moof/traf/tfdt`, so the
    /// audio of every fragment is stamped a frame away from where it belongs.
    /// Without `skip_sidx` ffmpeg writes an index HLS never reads, and rewrites
    /// the presentation times of open-GOP boundary packets to build it.
    ///
    /// `negative_cts_offsets` belongs in that list by every argument about
    /// correctness — without it a fragment cannot say a sample is presented
    /// after it is decoded, so the muxer stamps each one with a decode time a
    /// reorder window late. It is left out anyway, because it moves the whole
    /// film one frame off the times the playlist gives for it: measured on a
    /// real remux, every segment's media began 42ms after the playlist said it
    /// would. The playlist is what a player seeks against, so a fragment that
    /// misdescribes itself is the cheaper of the two faults.
    #[test]
    fn tells_the_fragmented_muxer_what_a_player_needs_and_nothing_it_does_not() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(args
            .windows(2)
            .any(|pair| pair == ["-hls_segment_options", "movflags=+frag_discont+skip_sidx"]));

        assert!(
            !args
                .iter()
                .any(|argument| argument.contains("negative_cts_offsets")),
            "the film must stay on the times the playlist gives for it"
        );
    }

    /// Transport streams carry none of that and must not be told to.
    #[test]
    fn leaves_a_transport_stream_run_without_fragment_options() {
        let mut session = plan(spec());
        session.spec.container = SegmentContainer::MpegTs;

        assert!(!session
            .to_ffmpeg_args()
            .iter()
            .any(|argument| argument == "-hls_segment_options"));
    }

    /// A film played from the beginning seeks to nothing.
    #[test]
    fn does_not_seek_a_run_that_starts_at_the_beginning() {
        let args = plan(on_gpu(HardwareAccel::Vaapi)).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument == "-ss"));
        assert!(args.windows(2).any(|pair| pair == ["-start_number", "0"]));
    }

    fn keeps_frames_on_the_gpu_of(spec: &SessionSpec) -> bool {
        keeps_frames_on_the_gpu(spec, SCALER_ONLY)
    }

    fn on_gpu(accel: HardwareAccel) -> SessionSpec {
        SessionSpec {
            hardware_accel: accel,
            source_size: Some((1920, 800)),
            video: VideoAction::Encode {
                encoder: "h264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        }
    }

    fn interlaced_on(accel: HardwareAccel, encoder: &str) -> SessionSpec {
        SessionSpec {
            video: VideoAction::Encode {
                encoder: encoder.to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: true,
                square_pixels: false,
            },
            ..on_gpu(accel)
        }
    }

    fn video_filter_of(args: &[String]) -> String {
        args.windows(2)
            .find(|pair| pair[0] == "-vf")
            .map(|pair| pair[1].clone())
            .expect("a filter chain")
    }

    /// An interlaced film on `VAAPI` is worked on in system memory and still
    /// encoded on the card, which takes nothing but its own frames: handed
    /// system memory frames, it would fail and fall back to the processor.
    #[cfg(unix)]
    #[test]
    fn uploads_frames_from_the_software_route_for_vaapi_to_encode() {
        let spec = interlaced_on(HardwareAccel::Vaapi, "h264_vaapi");

        assert_eq!(frame_route(&spec, FULL), FrameRoute::InSoftware);

        let args = plan(spec).to_ffmpeg_args();
        let device = args
            .iter()
            .position(|argument| argument == "-init_hw_device");
        let input = args.iter().position(|argument| argument == "-i");

        assert!(
            device.is_some() && device < input,
            "the device opens before the input"
        );
        assert!(!args.iter().any(|argument| argument == "-hwaccel"));
        assert!(video_filter_of(&args).ends_with(",format=nv12,hwupload"));
    }

    /// `QSV` takes a system memory frame as it comes, so it is left alone.
    #[test]
    fn leaves_qsv_to_take_software_frames_as_they_come() {
        let args = plan(interlaced_on(HardwareAccel::Qsv, "h264_qsv")).to_ffmpeg_args();

        assert!(!video_filter_of(&args).contains("hwupload"));
    }

    /// A download takes the same chain as playback, so it opens the device the
    /// chain uploads to as well.
    #[cfg(unix)]
    #[test]
    fn opens_the_device_for_a_download_on_the_software_route_for_vaapi() {
        let args =
            plan(interlaced_on(HardwareAccel::Vaapi, "h264_vaapi")).to_download_args_from(0, &[]);
        let device = args
            .iter()
            .position(|argument| argument == "-init_hw_device");
        let input = args.iter().position(|argument| argument == "-i");

        assert!(
            device.is_some() && device < input,
            "the device opens before the input"
        );
        assert!(video_filter_of(&args).ends_with(",format=nv12,hwupload"));
    }

    /// Falling back to the processor asks nothing of the card.
    #[test]
    fn uploads_nothing_once_fallen_back_to_the_processor() {
        let args = plan(interlaced_on(HardwareAccel::Vaapi, "h264_vaapi").without_hardware())
            .to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument == "-init_hw_device"));
        assert!(!video_filter_of(&args).contains("hwupload"));
    }
    #[cfg(unix)]
    #[test]
    fn decodes_a_picture_the_device_cannot_on_the_processor_under_an_address_of_its_own() {
        let encoded = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            source_video_codec: Some("h264".to_owned()),
            ..on_gpu(HardwareAccel::Vaapi)
        };
        let ordinary = SessionSpec {
            source_pixel_format: Some("yuv420p".to_owned()),
            fallback_bitrate_kbps: None,
            ..encoded.clone()
        };
        let four_four_four = SessionSpec {
            source_pixel_format: Some("yuv444p10le".to_owned()),
            fallback_bitrate_kbps: None,
            ..encoded.clone()
        };

        assert_eq!(frame_route(&ordinary, FULL), FrameRoute::OnDevice);
        assert_eq!(frame_route(&four_four_four, FULL), FrameRoute::InSoftware);
        assert_eq!(ordinary.plan_id(), encoded.plan_id());
        assert_ne!(four_four_four.plan_id(), encoded.plan_id());
        assert_ne!(four_four_four.session_id(), encoded.session_id());
    }

    /// Deciding to convert in software has to reach the decoder as well.
    ///
    /// `-hwaccel` was emitted whatever the route, while the device arguments
    /// and `-hwaccel_output_format` beside it were not. QSV defaults its output
    /// format to `qsv` frames, so a session routed into software still had
    /// hardware frames arriving at a software filter — a graph ffmpeg cannot
    /// configure, reported as "Impossible to convert between the formats" and
    /// ending with no output file at all.
    /// Intel converts HDR with VAAPI's own converter, which is what Jellyfin's
    /// "VPP tone mapping" turns on. Without it every HDR film came off the
    /// device to be converted and went back up, and that round trip is where
    /// 2160p previews were failing.
    #[cfg(unix)]
    #[test]
    fn converts_hdr_on_the_device_on_qsv_rather_than_coming_down_for_it() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Qsv)
        };

        assert_eq!(frame_route(&spec, FULL), FrameRoute::OnDevice);

        let args = plan_on(spec, FULL).to_ffmpeg_args();
        let filters = args
            .iter()
            .position(|argument| argument == "-vf")
            .and_then(|at| args.get(at + 1))
            .expect("a filter chain");

        assert!(
            filters.starts_with("procamp_vaapi=b=16,tonemap_vaapi"),
            "{filters}"
        );
        assert!(!filters.contains("hwdownload"), "{filters}");
        assert!(!filters.contains("zscale"), "{filters}");
        assert!(
            filters.find("tonemap_vaapi") < filters.find("hwmap"),
            "the converter takes the frames the decoder hands over: {filters}"
        );
    }

    #[test]
    fn does_not_decode_on_the_device_for_a_chain_that_cannot_take_its_frames() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Rkmpp)
        };

        assert_eq!(frame_route(&spec, FULL), FrameRoute::InSoftware);

        let args = plan(spec).to_ffmpeg_args();

        assert!(
            !args.iter().any(|argument| argument == "-hwaccel"),
            "a software chain cannot be fed hardware frames: {args:?}"
        );
    }

    /// A backend that keeps its frames still says so.
    #[cfg(unix)]
    #[test]
    fn still_decodes_on_the_device_where_the_chain_can_take_its_frames() {
        let spec = on_gpu(HardwareAccel::Qsv);

        assert_eq!(frame_route(&spec, FULL), FrameRoute::OnDevice);

        let args = plan(spec).to_ffmpeg_args();

        assert!(
            args.windows(2).any(|pair| pair == ["-hwaccel", "vaapi"]),
            "{args:?}"
        );
    }

    /// A burned-in subtitle does not send the whole session into software.
    ///
    /// It goes down for the one filter that needs system memory and comes
    /// straight back, so the decode and the scale stay where they are.
    #[test]
    fn comes_down_only_for_the_subtitle_and_goes_straight_back() {
        let spec = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 2,
                is_image_based: false,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert_eq!(
            frame_route(&spec, SCALER_ONLY),
            FrameRoute::DownAndBack,
            "a text burn in is the one software filter that fits a linear chain"
        );

        let args = plan(spec).to_ffmpeg_args();
        let chain = args
            .windows(2)
            .find(|pair| pair[0] == "-vf")
            .map(|pair| pair[1].clone())
            .expect("a filter chain");

        assert_eq!(
            chain,
            "scale_vt=w=1280:h=532,hwdownload,format=nv12,\
subtitles='/media/film.mkv':si=2,hwupload"
        );

        assert!(
            args.windows(2)
                .any(|pair| pair == ["-hwaccel_output_format", "videotoolbox_vld"]),
            "it still decodes on the device — coming down is a choice made later"
        );
    }

    /// HDR costs the session nothing extra.
    ///
    /// Tone mapping on the processor would force everything into software:
    /// the conversion has to precede the scale, so a round trip around it would
    /// drag the scale down too and leave nothing on the device worth having.
    #[test]
    fn converts_hdr_without_leaving_the_device() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };

        assert_eq!(frame_route(&spec, FULL), FrameRoute::OnDevice);

        let args = plan_compositing(spec).to_ffmpeg_args();
        let chain = args
            .windows(2)
            .find(|pair| pair[0] == "-vf")
            .map(|pair| pair[1].clone())
            .expect("a filter chain");

        assert_eq!(
            chain,
            "procamp_vaapi=b=16,tonemap_vaapi=format=nv12:p=bt709:t=bt709:m=bt709,scale_vaapi=w=1280:h=532:format=nv12"
        );
        assert!(
            !chain.contains("zscale") && !chain.contains("hwdownload"),
            "neither the software conversion nor a round trip: {chain}"
        );
    }

    /// A Mac converts HDR on the device too, once the build has the filter.
    ///
    /// This was the one backend left in software after VAL-111, because the
    /// filter is a flux-ffmpeg patch and there was no macOS package to check
    /// its options against. VAL-110 built one, and the expression below was
    /// run against it on Apple silicon.
    #[test]
    fn converts_hdr_on_a_mac_without_leaving_the_device() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_videotoolbox".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert_eq!(frame_route(&spec, FULL), FrameRoute::OnDevice);

        let args = plan_compositing(spec).to_ffmpeg_args();
        let chain = args
            .windows(2)
            .find(|pair| pair[0] == "-vf")
            .map(|pair| pair[1].clone())
            .expect("a filter chain");

        assert_eq!(
            chain,
            "tonemap_videotoolbox=format=nv12:p=bt709:t=bt709:m=bt709:tonemap=bt2390:param=0.5:peak=100,\
             scale_vt=w=1280:h=532"
        );
    }

    /// The conversion precedes the scale, as it does in software.
    ///
    /// Tone mapping the already-resampled picture loses highlight detail. On
    /// the device the full-size conversion is cheap enough that the order costs
    /// nothing worth trading the detail for.
    #[test]
    fn converts_before_resampling_rather_than_after() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_nvenc".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Libplacebo),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Nvenc)
        };

        let args = plan_compositing(spec).to_ffmpeg_args();
        let chain = args
            .windows(2)
            .find(|pair| pair[0] == "-vf")
            .map(|pair| pair[1].clone())
            .expect("a filter chain");

        let mapper = chain.find("tonemap_cuda").expect("a tone mapper");
        let scale = chain.find("scale_cuda").expect("a scaler");

        assert!(mapper < scale, "convert then resample: {chain}");
    }

    /// `tonemap_cuda` has no `desat`, unlike every other `tonemap_*`.
    ///
    /// Jellyfin's shared format string appends one, and copying that verbatim
    /// produces a filter this build rejects. Checked against the shipped
    /// package rather than assumed from the family name.
    #[test]
    fn asks_each_tone_mapper_only_for_options_it_has() {
        let cuda = HardwareAccel::Nvenc
            .pipeline()
            .and_then(|pipeline| pipeline.tone_map)
            .expect("a tone mapper");

        assert!(!cuda.contains("desat"), "{cuda}");

        let vaapi = HardwareAccel::Vaapi
            .pipeline()
            .and_then(|pipeline| pipeline.tone_map)
            .expect("a tone mapper");

        assert!(
            !vaapi.contains("extra_hw_frames") && !vaapi.contains("tonemap="),
            "fixed-function VPP takes neither an algorithm nor a frame count: {vaapi}"
        );
    }

    /// A backend with no tone mapper of its own converts in software as before.
    ///
    /// QSV and RKMPP would both have to derive a second `OpenCL` or Vulkan
    /// device, which is its own piece of work. Until then this has to stay a
    /// deliberate fallback rather than a chain that will not run.
    #[test]
    fn converts_in_software_where_the_backend_has_no_tone_mapper() {
        {
            let accel = HardwareAccel::Rkmpp;
            let spec = SessionSpec {
                video: VideoAction::Encode {
                    encoder: "h264".to_owned(),
                    max_bitrate_kbps: 8000,
                    max_width: 1280,
                    max_height: 720,
                    tone_map: Some(ToneMapping::Zscale),
                    deinterlace: false,
                    square_pixels: false,
                },
                ..on_gpu(accel)
            };

            assert_eq!(
                frame_route(&spec, FULL),
                FrameRoute::InSoftware,
                "{accel:?} has no tone mapper of its own"
            );
        }
    }

    /// A build without the filter falls back even where the backend has one.
    #[test]
    fn converts_in_software_where_the_build_lacks_the_filter() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };

        assert_eq!(frame_route(&spec, SCALER_ONLY), FrameRoute::InSoftware);
    }

    /// Converting HDR and burning subtitles in at once still never comes down.
    #[test]
    fn converts_and_composites_in_the_same_graph() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 1,
                is_image_based: true,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };

        assert_eq!(frame_route(&spec, FULL), FrameRoute::Composited);

        let args = plan_compositing(spec).to_ffmpeg_args();
        let graph = args
            .windows(2)
            .find(|pair| pair[0] == "-filter_complex")
            .map(|pair| pair[1].clone())
            .expect("a filter graph");

        assert!(
            graph.starts_with(
                "[0:v]procamp_vaapi=b=16,tonemap_vaapi=format=nv12:p=bt709:t=bt709:m=bt709,\
scale_vaapi=w=1280:h=532:format=nv12[base];"
            ),
            "{graph}"
        );
        assert!(!graph.contains("hwdownload"), "{graph}");
    }

    /// A probe compares names; a chain carries options.
    #[test]
    fn reads_the_filter_name_out_of_its_expression() {
        assert_eq!(
            filter_name("tonemap_vaapi=format=nv12:p=bt709"),
            "tonemap_vaapi"
        );
        assert_eq!(filter_name("hwupload"), "hwupload");
    }

    /// Intel's tone mapper is a lift and then the map, and it is the map an operator looks for.
    #[test]
    fn names_a_chain_for_the_filter_doing_the_work() {
        assert_eq!(
            filter_name("procamp_vaapi=b=16,tonemap_vaapi=format=nv12"),
            "tonemap_vaapi"
        );
        assert_eq!(
            filter_names("procamp_vaapi=b=16,tonemap_vaapi=format=nv12").collect::<Vec<_>>(),
            ["procamp_vaapi", "tonemap_vaapi"]
        );
    }

    /// Intel's VPP converts HDR10 alone, so HLG and a Dolby Vision layer with nothing beneath it
    /// go to the software tone mapper, as Jellyfin sends them (VAL-344).
    #[test]
    fn keeps_what_vpp_cannot_convert_off_intels_tone_mapper() {
        for accel in [HardwareAccel::Vaapi, HardwareAccel::Qsv] {
            for (range, base) in [
                (VideoRange::Hlg, VideoRange::Hlg),
                (VideoRange::DolbyVision, VideoRange::DolbyVision),
                (VideoRange::DolbyVision, VideoRange::Hlg),
            ] {
                assert_eq!(
                    accel.tone_map_on(Platform::Unix, range, base),
                    None,
                    "{accel:?} {range:?} on {base:?}"
                );
            }

            for (range, base) in [
                (VideoRange::Hdr10, VideoRange::Hdr10),
                (VideoRange::Hdr10Plus, VideoRange::Hdr10Plus),
                (VideoRange::DolbyVision, VideoRange::Hdr10),
            ] {
                assert!(
                    accel.tone_map_on(Platform::Unix, range, base).is_some(),
                    "{accel:?} {range:?} on {base:?}"
                );
            }
        }
    }

    /// A fixed peak switches off Dolby Vision's per-scene brightness, so a Dolby Vision source
    /// keeps the knee and loses the peak.
    #[test]
    fn leaves_dolby_vision_its_own_peak() {
        for accel in [HardwareAccel::Nvenc, HardwareAccel::VideoToolbox] {
            let dolby_vision = accel
                .tone_map_on(Platform::Unix, VideoRange::DolbyVision, VideoRange::Hdr10)
                .expect("the backend tone maps dolby vision");
            let hdr10 = accel
                .tone_map_on(Platform::Unix, VideoRange::Hdr10, VideoRange::Hdr10)
                .expect("the backend tone maps hdr10");

            assert!(!dolby_vision.contains("peak="), "{dolby_vision}");
            assert!(dolby_vision.contains(":param=0.5"), "{dolby_vision}");
            assert!(hdr10.contains(":peak=100"), "{hdr10}");
        }
    }

    /// A session told its source is HLG converts in software on Intel, not on VPP.
    #[cfg(unix)]
    #[test]
    fn converts_hlg_in_software_on_intel() {
        let hdr10 = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Tonemapx),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };
        let hlg = SessionSpec {
            source_range: Some(VideoRange::Hlg),
            source_range_base: Some(VideoRange::Hlg),
            ..hdr10.clone()
        };

        assert_eq!(frame_route(&hdr10, FULL), FrameRoute::OnDevice);
        assert_eq!(frame_route(&hlg, FULL), FrameRoute::InSoftware);
    }

    /// Every kind of HDR is lent to `tonemap_opencl` and stays on the device once the machine has
    /// proved the trip, HDR10 included, which VPP would also take.
    #[cfg(unix)]
    #[test]
    fn lends_every_kind_of_hdr_to_opencl() {
        let hdr10 = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 2560,
                max_height: 1440,
                tone_map: Some(ToneMapping::Libplacebo),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };

        for (range, base) in [
            (VideoRange::Hdr10, VideoRange::Hdr10),
            (VideoRange::DolbyVision, VideoRange::Hdr10),
            (VideoRange::DolbyVision, VideoRange::DolbyVision),
            (VideoRange::Hlg, VideoRange::Hlg),
        ] {
            let source = SessionSpec {
                source_range: Some(range),
                source_range_base: Some(base),
                ..hdr10.clone()
            };

            assert_eq!(
                frame_route(&source, WITH_OPENCL),
                FrameRoute::OnDevice,
                "{range:?} on {base:?}"
            );
            assert_eq!(
                super::on_device_tone_map_filter(&source, WITH_OPENCL).as_deref(),
                Some(opencl_tone_map(range).as_str()),
                "{range:?} on {base:?}"
            );
        }
    }

    /// Where the machine has not proved the trip to `OpenCL`, VPP still converts what it takes.
    #[cfg(unix)]
    #[test]
    fn converts_hdr10_on_vpp_where_opencl_is_not_proved() {
        let dolby_vision_on_hdr10 = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 800,
                tone_map: Some(ToneMapping::Libplacebo),
                deinterlace: false,
                square_pixels: false,
            },
            source_range: Some(VideoRange::DolbyVision),
            source_range_base: Some(VideoRange::Hdr10),
            ..on_gpu(HardwareAccel::Vaapi)
        };

        assert!(
            super::on_device_tone_map_filter(&dolby_vision_on_hdr10, FULL)
                .is_some_and(|mapper| mapper.starts_with("procamp_vaapi=b=16,tonemap_vaapi="))
        );
    }

    /// `QSV` cannot lend its frames to `OpenCL`, so it keeps VPP's mapper on a machine that has
    /// proved the trip for `VAAPI`.
    #[cfg(unix)]
    #[test]
    fn keeps_qsv_on_vpp_where_opencl_is_proved() {
        let hdr10 = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_qsv".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 800,
                tone_map: Some(ToneMapping::Libplacebo),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Qsv)
        };

        assert!(super::on_device_tone_map_filter(&hdr10, WITH_OPENCL)
            .is_some_and(|mapper| mapper.starts_with("procamp_vaapi=b=16,tonemap_vaapi=")));
    }

    /// Only `h264_vaapi` is run at low power, and only where the machine proved it.
    #[test]
    fn asks_for_low_power_only_for_h264_on_vaapi_where_proved() {
        assert_eq!(
            super::low_power_arguments("h264_vaapi", true),
            ["-low_power", "1"]
        );
        assert_eq!(
            super::low_power_arguments("h264_vaapi", false),
            Vec::<String>::new()
        );

        for encoder in ["hevc_vaapi", "av1_vaapi", "h264_qsv", "libx264"] {
            assert_eq!(
                super::low_power_arguments(encoder, true),
                Vec::<String>::new(),
                "{encoder}"
            );
        }
    }

    /// A session on a machine that proved low power encodes with it, beside the encoder it names.
    #[cfg(unix)]
    #[test]
    fn encodes_at_low_power_where_the_machine_proved_it() {
        let session = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };
        let at_low_power = DeviceFilters {
            h264_at_low_power: true,
            ..FULL
        };

        let args = plan_on(session.clone(), at_low_power).to_ffmpeg_args();
        let encoder = args
            .iter()
            .position(|argument| argument == "h264_vaapi")
            .expect("the encoder");

        assert!(args.windows(2).any(|pair| pair == ["-low_power", "1"]));
        assert!(
            args.iter().position(|argument| argument == "-low_power") > Some(encoder),
            "after the encoder it applies to: {args:?}"
        );
        assert!(!plan_on(session, FULL)
            .to_ffmpeg_args()
            .iter()
            .any(|argument| argument == "-low_power"));
    }

    /// Previews and sheets choose the same way sessions do: `OpenCL` on `VAAPI` once proved, VPP
    /// otherwise, and VPP on `QSV` whatever the machine has proved.
    #[cfg(unix)]
    #[test]
    fn chooses_opencl_for_previews_and_sheets_where_proved() {
        let on_vaapi =
            HardwareAccel::Vaapi.device_tone_map_for(VideoRange::Hdr10, VideoRange::Hdr10, true);
        let unproved =
            HardwareAccel::Vaapi.device_tone_map_for(VideoRange::Hdr10, VideoRange::Hdr10, false);
        let on_qsv =
            HardwareAccel::Qsv.device_tone_map_for(VideoRange::Hdr10, VideoRange::Hdr10, true);

        assert_eq!(
            on_vaapi.as_deref(),
            Some(opencl_tone_map(VideoRange::Hdr10).as_str())
        );
        assert!(unproved.is_some_and(|mapper| mapper.starts_with("procamp_vaapi=b=16,")));
        assert!(on_qsv.is_some_and(|mapper| mapper.starts_with("procamp_vaapi=b=16,")));
    }

    /// Without the machine having proved the trip, nothing is lent to `OpenCL` and the session
    /// converts in software as before.
    #[cfg(unix)]
    #[test]
    fn keeps_to_software_where_opencl_is_not_proved() {
        let dolby_vision = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 2560,
                max_height: 1440,
                tone_map: Some(ToneMapping::Libplacebo),
                deinterlace: false,
                square_pixels: false,
            },
            source_range: Some(VideoRange::DolbyVision),
            source_range_base: Some(VideoRange::DolbyVision),
            ..on_gpu(HardwareAccel::Vaapi)
        };

        assert_eq!(frame_route(&dolby_vision, FULL), FrameRoute::InSoftware);
        assert_eq!(super::on_device_tone_map_filter(&dolby_vision, FULL), None);
    }

    /// The picture is brought to its size on `VAAPI` at ten bits before `OpenCL` converts it, and
    /// handed back as `VAAPI` surfaces.
    #[test]
    fn sizes_the_picture_before_opencl_and_hands_its_frames_back() {
        let mapper = opencl_tone_map(VideoRange::DolbyVision);
        let on_vaapi = device_chain(VAAPI, Some(&mapper), 2560, 1440, true);

        assert!(
            on_vaapi.starts_with(
                "scale_vaapi=w=2560:h=1440:format=p010,hwmap=derive_device=opencl:mode=read,tonemap_opencl="
            ),
            "{on_vaapi}"
        );
        assert!(
            on_vaapi.ends_with(
                "hwmap=derive_device=vaapi:mode=write:reverse=1,format=vaapi,scale_vaapi=w=2560:h=1440:format=nv12"
            ),
            "{on_vaapi}"
        );
    }

    /// The curve every other mapper is given, with Dolby Vision's own reshaping applied and its
    /// per-scene brightness left in place of the fixed peak (VAL-344).
    #[test]
    fn gives_opencl_the_same_curve_as_the_other_mappers() {
        let hdr10 = opencl_tone_map(VideoRange::Hdr10);
        let dolby_vision = opencl_tone_map(VideoRange::DolbyVision);

        for option in [
            ":tonemap=bt2390",
            ":param=0.5",
            ":desat=0",
            ":apply_dovi=1",
            "format=nv12",
        ] {
            assert!(hdr10.contains(option), "{option} in {hdr10}");
            assert!(dolby_vision.contains(option), "{option} in {dolby_vision}");
        }

        assert!(hdr10.contains(":peak=100"), "{hdr10}");
        assert!(!dolby_vision.contains("peak="), "{dolby_vision}");
        assert_eq!(tone_map_format(&dolby_vision), Some("nv12"));
    }

    /// Only `VAAPI` lends its surfaces to `OpenCL`.
    #[test]
    fn lends_frames_to_opencl_only_from_vaapi_surfaces() {
        assert!(HardwareAccel::Vaapi.lends_frames_to_opencl());

        for accel in [
            HardwareAccel::Qsv,
            HardwareAccel::Nvenc,
            HardwareAccel::VideoToolbox,
        ] {
            assert!(!accel.lends_frames_to_opencl(), "{accel:?}");
        }
    }

    /// Jellyfin's lift, before the map rather than after it (VAL-344).
    #[test]
    fn lifts_intels_signal_before_its_tone_map() {
        for accel in [HardwareAccel::Vaapi, HardwareAccel::Qsv] {
            let mapper = accel
                .pipeline_on(Platform::Unix)
                .and_then(|pipeline| pipeline.tone_map)
                .expect("intel tone maps on the device");

            assert!(
                mapper.starts_with("procamp_vaapi=b=16,tonemap_vaapi="),
                "{mapper}"
            );
        }
    }

    /// A fixed 1000-nit peak and the spec's knee, rather than the file's `MaxCLL` and a knee that
    /// starts rolling off at 36 nits (VAL-344).
    #[test]
    fn fixes_the_peak_and_knee_of_the_bt2390_mappers() {
        for accel in [HardwareAccel::Nvenc, HardwareAccel::VideoToolbox] {
            let mapper = accel
                .pipeline_on(Platform::Unix)
                .and_then(|pipeline| pipeline.tone_map)
                .expect("the backend tone maps on the device");

            assert!(mapper.contains(":tonemap=bt2390:"), "{mapper}");
            assert!(mapper.contains(":param=0.5"), "{mapper}");
            assert!(mapper.contains(":peak=100"), "{mapper}");
        }
    }

    #[test]
    fn reads_the_format_a_tone_mapper_leaves_behind() {
        assert_eq!(
            tone_map_format("tonemap_vaapi=format=nv12:p=bt709:t=bt709:m=bt709"),
            Some("nv12")
        );
        assert_eq!(
            tone_map_format("tonemap_cuda=format=yuv420p:p=bt709:t=bt709:m=bt709:tonemap=bt2390"),
            Some("yuv420p")
        );
    }

    #[test]
    fn reads_no_format_from_a_mapper_that_names_none() {
        assert_eq!(tone_map_format("tonemap_videotoolbox"), None);
    }

    /// Every tone mapper on a device names the format it leaves.
    ///
    /// The download that follows one reads this rather than the decoder's
    /// format, so a mapper that named none would silently fall back to the
    /// format the frames stopped being — which is the bug this pairing exists
    /// to make impossible.
    #[test]
    fn every_device_tone_mapper_names_the_format_it_leaves() {
        for accel in [
            HardwareAccel::Vaapi,
            HardwareAccel::Qsv,
            HardwareAccel::Nvenc,
            HardwareAccel::VideoToolbox,
        ] {
            let Some(mapper) = accel.pipeline().and_then(|pipeline| pipeline.tone_map) else {
                continue;
            };

            assert!(
                tone_map_format(mapper).is_some(),
                "{accel:?} tone maps with {mapper}, which names no format"
            );
        }
    }

    /// The route that makes the descent unnecessary.
    ///
    /// Coming down for the subtitle was already better than running the whole
    /// session in software, but it still sends every frame across the bus. A
    /// build with the backend's compositor sends the subtitle the other way
    /// instead, and the film never moves.
    #[test]
    fn sends_the_subtitle_up_rather_than_the_film_down() {
        for is_image_based in [false, true] {
            let spec = SessionSpec {
                subtitles: SubtitleAction::BurnIn {
                    subtitle_index: 2,
                    is_image_based,
                    subtitle_file: None,
                },
                ..on_gpu(HardwareAccel::Vaapi)
            };

            assert_eq!(
                frame_route(&spec, FULL),
                FrameRoute::Composited,
                "a compositor makes the descent unnecessary, image based: {is_image_based}"
            );

            let args = plan_compositing(spec).to_ffmpeg_args();
            let graph = args
                .windows(2)
                .find(|pair| pair[0] == "-filter_complex")
                .map(|pair| pair[1].clone())
                .expect("a filter graph");

            assert!(
                !graph.contains("hwdownload"),
                "the video must never come down, image based: {is_image_based}"
            );
            assert!(
                graph.starts_with("[0:v]scale_vaapi=w=1280:h=532:format=nv12[base];"),
                "the scale still happens on the device: {graph}"
            );
            assert!(
                graph.ends_with("[base][sub]overlay_vaapi=eof_action=pass:repeatlast=0[v]"),
                "the composite happens on the device: {graph}"
            );
        }
    }

    /// Text is drawn onto a canvas of its own rather than onto the video.
    ///
    /// `sub2video=1` is the whole trick: it makes the `subtitles` filter
    /// produce pictures instead of writing over frames it was handed, which is
    /// what lets the video stay where it is.
    #[test]
    fn draws_text_onto_a_transparent_canvas_of_the_output_size() {
        let spec = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 2,
                is_image_based: false,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };

        let graph = composited_graph(
            "scale_vaapi=w=1280:h=532",
            HardwareAccel::Vaapi.pipeline().expect("a pipeline"),
            &spec.subtitles,
            &spec.input_path,
            (1280, 532),
            0.0,
        )
        .expect("a graph");

        let sought = composited_graph(
            "scale_vaapi=w=1280:h=532",
            HardwareAccel::Vaapi.pipeline().expect("a pipeline"),
            &spec.subtitles,
            &spec.input_path,
            (1280, 532),
            600.0,
        )
        .expect("a graph");

        assert!(sought.contains("alphasrc=s=1280x532:r=25:start=600.000000,format=bgra"));

        assert_eq!(
            graph,
            "[0:v]scale_vaapi=w=1280:h=532[base];\
alphasrc=s=1280x532:r=25,format=bgra,\
subtitles='/media/film.mkv':si=2:alpha=1:sub2video=1,\
hwupload=derive_device=vaapi[sub];\
[base][sub]overlay_vaapi=eof_action=pass:repeatlast=0[v]"
        );
    }

    /// A bitmap subtitle is padded to the output rather than trusted to match.
    ///
    /// `SubtitleAction` does not carry the subtitle's own size, so the general
    /// form is the only correct one: a 1080p PGS track over a 2160p film shares
    /// the aspect ratio, but a 4:3 track over a widescreen film does not, and
    /// scaling that to fit would stretch it.
    #[test]
    fn pads_a_bitmap_subtitle_to_the_output_size() {
        let subtitles = SubtitleAction::BurnIn {
            subtitle_index: 0,
            is_image_based: true,
            subtitle_file: None,
        };

        let graph = composited_graph(
            "scale_vaapi=w=1280:h=532",
            HardwareAccel::Vaapi.pipeline().expect("a pipeline"),
            &subtitles,
            "/media/film.mkv",
            (1280, 532),
            0.0,
        )
        .expect("a graph");

        assert!(
            graph.contains(
                "[0:s:0]scale,scale=-1:532:fast_bilinear,crop,\
pad=max(1280\\,iw):max(532\\,ih):(ow-iw)/2:(oh-ih)/2:black@0,crop=1280:532,\
format=bgra,hwupload=derive_device=vaapi[sub]"
            ),
            "{graph}"
        );
        assert!(
            !graph.contains("alphasrc"),
            "a bitmap subtitle is already a picture and needs no canvas"
        );
    }

    /// `overlay_cuda` composites in `yuva420p` where the rest take `bgra`.
    ///
    /// Handing a compositor the format it does not take is a filtergraph that
    /// will not configure, so the format belongs to the backend rather than to
    /// the chain that builds it.
    #[test]
    fn gives_each_compositor_the_format_it_takes() {
        for (accel, expected) in [
            (HardwareAccel::Nvenc, "yuva420p"),
            (HardwareAccel::Vaapi, "bgra"),
            (HardwareAccel::VideoToolbox, "bgra"),
            (HardwareAccel::Qsv, "bgra"),
            (HardwareAccel::Rkmpp, "bgra"),
        ] {
            let pipeline = accel.pipeline().expect("a pipeline");

            assert_eq!(pipeline.overlay_format, expected, "{accel:?}");

            let graph = composited_graph(
                "scale",
                pipeline,
                &SubtitleAction::BurnIn {
                    subtitle_index: 0,
                    is_image_based: true,
                    subtitle_file: None,
                },
                "/media/film.mkv",
                (1280, 532),
                0.0,
            )
            .expect("a graph");

            assert!(graph.contains(&format!("format={expected},")), "{accel:?}");
        }
    }

    /// A build without the compositor keeps the routes it had.
    ///
    /// The compositor is a property of the binary, and `overlay_videotoolbox`
    /// is a patch flux-ffmpeg carries rather than an upstream filter — so a
    /// stock macOS build has the scaler and no compositor, and has to fall back
    /// rather than emit a graph it cannot run.
    #[test]
    fn falls_back_when_the_build_has_no_compositor() {
        for (is_image_based, expected) in [
            (false, FrameRoute::DownAndBack),
            (true, FrameRoute::InSoftware),
        ] {
            let spec = SessionSpec {
                subtitles: SubtitleAction::BurnIn {
                    subtitle_index: 0,
                    is_image_based,
                    subtitle_file: None,
                },
                ..on_gpu(HardwareAccel::VideoToolbox)
            };

            assert_eq!(
                frame_route(&spec, SCALER_ONLY),
                expected,
                "image based: {is_image_based}"
            );
        }
    }

    /// The graph names its audio, because naming the video stops ffmpeg
    /// choosing streams by itself.
    #[test]
    fn maps_audio_alongside_the_composited_video() {
        let spec = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: true,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };

        let args = plan_compositing(spec).to_ffmpeg_args();

        assert!(args.windows(2).any(|pair| pair == ["-map", "[v]"]));
        assert!(args.windows(2).any(|pair| pair == ["-map", "0:a?"]));
    }

    /// The canvas is redrawn often enough for the subtitles to keep time.
    #[test]
    fn redraws_the_text_canvas_at_a_sane_rate() {
        assert!(
            (10..=60).contains(&TEXT_OVERLAY_FPS),
            "below ten drops cues, above sixty renders frames nobody sees"
        );
    }

    #[test]
    fn scales_before_coming_down_rather_than_after() {
        let spec = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: false,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };

        let args = plan(spec).to_ffmpeg_args();
        let chain = args
            .windows(2)
            .find(|pair| pair[0] == "-vf")
            .map(|pair| pair[1].clone())
            .expect("a filter chain");

        let scale = chain.find("scale_vaapi").expect("a hardware scale");
        let down = chain.find("hwdownload").expect("a download");

        assert!(
            scale < down,
            "what crosses the bus should be the output picture, not the source"
        );
    }

    /// Compositing takes a second input, so it belongs to the other branch.
    #[test]
    fn leaves_bitmap_subtitles_in_software() {
        let spec = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: true,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert_eq!(frame_route(&spec, SCALER_ONLY), FrameRoute::InSoftware);
    }

    #[test]
    fn leaves_tone_mapping_in_software_for_now() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert_eq!(frame_route(&spec, SCALER_ONLY), FrameRoute::InSoftware);
    }

    #[test]
    fn a_route_that_comes_down_is_not_a_route_that_stays() {
        let spec = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: false,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert!(!keeps_frames_on_the_gpu_of(&spec));
        assert!(frame_route(&spec, SCALER_ONLY).decodes_on_the_device());
    }

    #[test]
    fn fits_a_wide_picture_without_squashing_it() {
        assert_eq!(fitted_size((1920, 800), 1280, 720), (1280, 532));
    }

    #[test]
    fn fits_a_tall_picture_by_its_height() {
        assert_eq!(fitted_size((1440, 1080), 1280, 720), (960, 720));
    }

    #[test]
    fn never_grows_a_small_picture() {
        assert_eq!(fitted_size((640, 480), 1920, 1080), (640, 480));
    }

    #[test]
    fn keeps_both_axes_even() {
        let (width, height) = fitted_size((1919, 803), 1280, 720);

        assert_eq!(width % 2, 0);
        assert_eq!(height % 2, 0);
    }

    /// The scales do not agree and two of them do not even point the same way, so the mapping is
    /// checked rather than trusted. Every pairing here was run against the shipped build.
    #[test]
    fn asks_each_encoder_for_quality_on_its_own_scale() {
        for (encoder, flag, value) in [
            ("libx264", "-crf", "21"),
            ("libx265", "-crf", "24"),
            ("libsvtav1", "-crf", "32"),
            ("h264_videotoolbox", "-q:v", "62"),
            ("h264_nvenc", "-cq", "23"),
        ] {
            let arguments = rate_control_arguments(encoder, 2500, Vendor::Intel);

            assert!(
                arguments.windows(2).any(|pair| pair == [flag, value]),
                "{encoder}: {arguments:?}"
            );
        }
    }

    /// `VideoToolbox` counts the other way. Sixty-two is a good picture there and near worthless as a
    /// CRF, so a value carried across from x264 would not be mistuned but inverted.
    #[test]
    fn does_not_hand_videotoolbox_a_crf_value() {
        let arguments = rate_control_arguments("h264_videotoolbox", 2500, Vendor::Intel);

        assert!(
            !arguments.iter().any(|argument| argument == "-crf"),
            "{arguments:?}"
        );
    }

    /// The ceiling is the point. Without bufsize an encoder can satisfy maxrate on average and
    /// still burst through a scene at a rate the connection cannot carry.
    #[test]
    fn caps_every_encoder_with_a_window_to_measure_it_over() {
        for encoder in ["libx264", "h264_videotoolbox", "h264_vaapi", "h264_amf"] {
            let arguments = rate_control_arguments(encoder, 2500, Vendor::Intel);

            assert!(
                arguments
                    .windows(2)
                    .any(|pair| pair == ["-maxrate", "2500k"]),
                "{encoder}: {arguments:?}"
            );
            assert!(
                arguments
                    .windows(2)
                    .any(|pair| pair == ["-bufsize", "5000k"]),
                "{encoder}: {arguments:?}"
            );
        }
    }

    /// The bug this exists to stop. `VAAPI` reads a ceiling equal to the target as a request for
    /// constant bitrate, which spends the same allocation on a still frame as on a snow storm, so
    /// the mode has to be said rather than implied. Confirmed on an i5-13500: without this the
    /// encoder reports `RC mode: CBR`.
    #[test]
    fn tells_vaapi_to_vary_the_rate_rather_than_leaving_it_to_guess() {
        for encoder in ["h264_vaapi", "hevc_vaapi", "av1_vaapi", "vp9_vaapi"] {
            let arguments = rate_control_arguments(encoder, 2500, Vendor::Intel);

            assert!(
                arguments.windows(2).any(|pair| pair == ["-rc_mode", "VBR"]),
                "{encoder}: {arguments:?}"
            );
        }
    }

    /// Nothing else gets a mode flag, `-rc_mode` being a `VAAPI` option and meaningless elsewhere.
    #[test]
    fn asks_nobody_else_for_a_mode_they_do_not_have() {
        for encoder in [
            "libx264",
            "h264_videotoolbox",
            "h264_nvenc",
            "h264_amf",
            "h264_qsv",
        ] {
            let arguments = rate_control_arguments(encoder, 2500, Vendor::Intel);

            assert!(
                !arguments.iter().any(|argument| argument == "-rc_mode"),
                "{encoder}: {arguments:?}"
            );
        }
    }

    /// `QSV` has no mode flag and reads constant bitrate out of equal values, and aimed at its
    /// ceiling it starves a hard frame as `VAAPI` does, so it aims at half. See `INTEL_TARGET_PERCENT`.
    #[test]
    fn aims_qsv_at_half_its_ceiling_so_the_rate_may_vary_and_has_room_for_a_hard_frame() {
        for encoder in ["h264_qsv", "hevc_qsv", "av1_qsv"] {
            let arguments = rate_control_arguments(encoder, 2500, Vendor::Intel);

            assert!(
                arguments.windows(2).any(|pair| pair == ["-b:v", "1250k"]),
                "{encoder}: {arguments:?}"
            );
            assert!(
                arguments
                    .windows(2)
                    .any(|pair| pair == ["-maxrate", "2500k"]),
                "{encoder}: {arguments:?}"
            );
        }
    }

    /// A buffer of twice the usual depth, part filled at the start, is what lets a demanding scene
    /// borrow rather than fall apart.
    #[test]
    fn gives_qsv_room_to_absorb_a_scene_that_costs_more_than_the_ceiling() {
        let arguments = rate_control_arguments("h264_qsv", 2500, Vendor::Intel);

        assert!(
            arguments
                .windows(2)
                .any(|pair| pair == ["-bufsize", "10000k"]),
            "{arguments:?}"
        );
        assert!(
            arguments
                .windows(2)
                .any(|pair| pair == ["-rc_init_occupancy", "5000k"]),
            "{arguments:?}"
        );
    }

    /// Macroblock level rate control spends bits where a viewer looks. Only two of the three carry
    /// it, and asking the third for it would be asking for an option it does not have.
    #[test]
    fn asks_for_macroblock_rate_control_only_where_there_is_one() {
        for encoder in ["h264_qsv", "hevc_qsv"] {
            assert!(
                rate_control_arguments(encoder, 2500, Vendor::Intel)
                    .windows(2)
                    .any(|pair| pair == ["-mbbrc", "1"]),
                "{encoder}"
            );
        }

        assert!(!rate_control_arguments("av1_qsv", 2500, Vendor::Intel)
            .iter()
            .any(|argument| argument == "-mbbrc"));
    }

    /// `h264_qsv` will not open below a megabit, so a ceiling under that is raised to meet it rather
    /// than producing an encoder that never starts.
    #[test]
    fn raises_a_qsv_ceiling_the_encoder_would_refuse_to_open_on() {
        let arguments = rate_control_arguments("h264_qsv", 400, Vendor::Intel);

        assert!(
            arguments.windows(2).any(|pair| pair == ["-b:v", "1000k"]),
            "{arguments:?}"
        );
        assert!(
            arguments
                .windows(2)
                .any(|pair| pair == ["-maxrate", "1001k"]),
            "{arguments:?}"
        );
    }

    /// A backend nobody has put a file through keeps what it had, capped rather than merely aimed
    /// at. Guessing a quality scale for it would be worse than the bitrate it already gets. `VAAPI`
    /// on a card that is not Intel's is one: Intel's encoder was measured, AMD's was not.
    #[test]
    fn leaves_an_unmeasured_backend_on_a_bitrate() {
        for (encoder, vendor) in [
            ("h264_amf", Vendor::Amd),
            ("h264_rkmpp", Vendor::Other),
            ("h264_vaapi", Vendor::Amd),
            ("hevc_vaapi", Vendor::Other),
        ] {
            let arguments = rate_control_arguments(encoder, 2500, vendor);

            assert!(
                arguments.windows(2).any(|pair| pair == ["-b:v", "2500k"]),
                "{encoder}: {arguments:?}"
            );
        }
    }

    /// Intel's `VAAPI` encoder, aimed at its ceiling, starves the frames that need bits; aimed at
    /// half of it, it borrows for them without ever passing the ceiling. See `INTEL_TARGET_PERCENT`.
    #[test]
    fn aims_a_vaapi_encode_at_half_its_ceiling_so_it_has_room_for_a_hard_frame() {
        for encoder in ["h264_vaapi", "hevc_vaapi", "av1_vaapi", "vp9_vaapi"] {
            let arguments = rate_control_arguments(encoder, 34_903, Vendor::Intel);
            let pair = |flag: &str, value: &str| {
                arguments
                    .windows(2)
                    .any(|found| found == [flag.to_owned(), value.to_owned()])
            };

            assert!(pair("-rc_mode", "VBR"), "{encoder}: {arguments:?}");
            assert!(pair("-b:v", "17451k"), "{encoder}: {arguments:?}");
            assert!(pair("-maxrate", "34903k"), "{encoder}: {arguments:?}");
            assert!(pair("-bufsize", "69806k"), "{encoder}: {arguments:?}");
        }
    }

    /// VP9 refuses a quality target with nothing to anchor it to: "Rate control parameters set
    /// without a bitrate". Measured, and the reason this exception exists.
    #[test]
    fn gives_vp9_the_bitrate_it_insists_on_alongside_the_quality() {
        let arguments = rate_control_arguments("libvpx-vp9", 2500, Vendor::Intel);

        assert!(
            arguments.windows(2).any(|pair| pair == ["-crf", "32"]),
            "{arguments:?}"
        );
        assert!(
            arguments.windows(2).any(|pair| pair == ["-b:v", "2500k"]),
            "{arguments:?}"
        );
    }

    /// A quality targeted encoder must not also be told to hit a bitrate, which is the instruction
    /// the quality target replaces.
    #[test]
    fn does_not_ask_a_quality_targeted_encoder_to_hit_a_bitrate_as_well() {
        let arguments = rate_control_arguments("libx264", 2500, Vendor::Intel);

        assert!(
            !arguments.iter().any(|argument| argument == "-b:v"),
            "{arguments:?}"
        );
    }

    #[test]
    fn survives_a_source_of_no_size() {
        assert_eq!(fitted_size((0, 0), 1280, 720), (1280, 720));
    }

    #[test]
    fn keeps_frames_on_the_gpu_for_a_plain_rescale() {
        assert!(keeps_frames_on_the_gpu_of(&on_gpu(
            HardwareAccel::VideoToolbox
        )));
    }

    #[test]
    fn comes_back_down_to_draw_subtitles() {
        let spec = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: false,
                subtitle_file: None,
            },
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert!(!keeps_frames_on_the_gpu_of(&spec));
    }

    #[test]
    fn comes_back_down_to_tone_map() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Zscale),
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert!(!keeps_frames_on_the_gpu_of(&spec));
    }

    #[test]
    fn will_not_guess_a_size_it_was_not_given() {
        let spec = SessionSpec {
            source_size: None,
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert!(!keeps_frames_on_the_gpu_of(&spec));
    }

    #[test]
    fn stays_in_software_when_the_build_has_no_scaler() {
        let spec = on_gpu(HardwareAccel::VideoToolbox);

        assert!(keeps_frames_on_the_gpu(&spec, SCALER_ONLY));
        assert!(
            !keeps_frames_on_the_gpu(&spec, DeviceFilters::default()),
            "a chain that names a filter this build lacks fails and falls back for no reason"
        );
    }

    #[test]
    fn keeps_rockchip_frames_on_the_gpu() {
        let pipeline = HardwareAccel::Rkmpp
            .pipeline()
            .expect("Rkmpp declares a pipeline");

        assert_eq!(pipeline.output_format, "drm_prime");
        assert_eq!(pipeline.scaler, "scale_rkrga");
        assert!(keeps_frames_on_the_gpu_of(&on_gpu(HardwareAccel::Rkmpp)));
    }

    #[cfg(unix)]
    #[test]
    fn leaves_backends_with_no_pipeline_alone() {
        for accel in [HardwareAccel::Amf, HardwareAccel::None] {
            assert!(
                !keeps_frames_on_the_gpu_of(&on_gpu(accel)),
                "{accel:?} has no end to end pipeline"
            );
        }
    }

    #[test]
    fn opens_the_device_it_was_given_rather_than_a_fixed_one() {
        let plan = TranscodePlan {
            spec: on_gpu(HardwareAccel::Vaapi),
            output_directory: "/transcodes/abc".into(),
            device_filters: SCALER_ONLY,
            device: "/dev/dri/renderD129".into(),
            vendor: Vendor::Intel,
            start_at: SegmentStart::default(),
            cut_seconds: 4.0,
        };

        assert!(plan
            .to_ffmpeg_args()
            .windows(2)
            .any(|pair| pair == ["-init_hw_device", "vaapi=va:/dev/dri/renderD129"]));
    }

    #[test]
    fn a_copy_needs_no_pipeline() {
        let spec = SessionSpec {
            video: VideoAction::Copy,
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        assert!(!keeps_frames_on_the_gpu_of(&spec));
    }

    #[test]
    fn names_the_output_format_so_frames_stay_put() {
        let args = plan(on_gpu(HardwareAccel::VideoToolbox)).to_ffmpeg_args();

        assert!(args
            .windows(2)
            .any(|pair| pair == ["-hwaccel_output_format", "videotoolbox_vld"]));
    }

    #[test]
    fn scales_on_the_backends_own_filter() {
        let cases = [
            (HardwareAccel::VideoToolbox, "scale_vt=w=1280:h=532"),
            (HardwareAccel::Nvenc, "scale_cuda=w=1280:h=532:format=nv12"),
            (
                HardwareAccel::Qsv,
                "hwmap=derive_device=qsv,format=qsv,vpp_qsv=w=1280:h=532:format=nv12",
            ),
            (HardwareAccel::Vaapi, "scale_vaapi=w=1280:h=532:format=nv12"),
        ];

        for (accel, expected) in cases {
            let args = plan(on_gpu(accel)).to_ffmpeg_args();
            let filters = args
                .iter()
                .position(|argument| argument == "-vf")
                .and_then(|at| args.get(at + 1))
                .expect("a filter chain");

            assert_eq!(filters, expected, "{accel:?}");
        }
    }

    /// HEVC carries ten bits, so narrowing for it would throw away the film.
    #[test]
    fn leaves_the_frames_wide_for_an_encoder_that_can_take_them() {
        let spec = SessionSpec {
            video: VideoAction::Encode {
                encoder: "hevc_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..on_gpu(HardwareAccel::Vaapi)
        };
        let args = plan(spec).to_ffmpeg_args();
        let filters = args
            .iter()
            .position(|argument| argument == "-vf")
            .and_then(|at| args.get(at + 1))
            .expect("a filter chain");

        assert_eq!(filters, "scale_vaapi=w=1280:h=532");
    }

    #[test]
    fn knows_which_codecs_carry_ten_bits() {
        assert!(takes_ten_bit("hevc_qsv"));
        assert!(takes_ten_bit("av1_vaapi"));
        assert!(takes_ten_bit("vp9_vaapi"));
        assert!(!takes_ten_bit("h264_qsv"));
        assert!(!takes_ten_bit("h264_vaapi"));
        assert!(!takes_ten_bit("libx264"));
        assert!(!takes_ten_bit("hevc_mf"));
        assert!(!takes_ten_bit("av1_mf"));
    }

    /// The QSV decoders hang an Intel iGPU, and Jellyfin never uses them: its
    /// "Prefer OS native DXVA or VA-API hardware decoders" is on by default,
    /// which is QSV encoding on top of VA-API decoding. This asks for the same.
    #[cfg(unix)]
    #[test]
    fn decodes_on_vaapi_where_the_encoder_is_qsv() {
        let args = plan(on_gpu(HardwareAccel::Qsv)).to_ffmpeg_args();

        assert!(args.windows(2).any(|pair| pair == ["-hwaccel", "vaapi"]));
        assert!(!args.iter().any(|argument| argument == "qsv"));
        assert!(args
            .windows(2)
            .any(|pair| pair == ["-hwaccel_output_format", "vaapi"]));
    }

    /// Mapped rather than copied: a QSV device on Linux is the VAAPI one
    /// underneath, and this one was derived from it, so it costs nothing.
    #[test]
    fn maps_the_decoders_frames_onto_qsv_rather_than_copying_them() {
        let args = plan(on_gpu(HardwareAccel::Qsv)).to_ffmpeg_args();
        let filters = args
            .iter()
            .position(|argument| argument == "-vf")
            .and_then(|at| args.get(at + 1))
            .expect("a filter chain");

        assert!(
            filters.starts_with("hwmap=derive_device=qsv,format=qsv,"),
            "{filters}"
        );
        assert!(!filters.contains("hwdownload"), "{filters}");
    }

    #[test]
    fn leaves_every_other_backend_decoding_on_its_own() {
        for (accel, flag) in [
            (HardwareAccel::Vaapi, "vaapi"),
            (HardwareAccel::Nvenc, "cuda"),
            (HardwareAccel::VideoToolbox, "videotoolbox"),
        ] {
            let args = plan(on_gpu(accel)).to_ffmpeg_args();

            assert!(
                args.windows(2).any(|pair| pair == ["-hwaccel", flag]),
                "{accel:?}"
            );
        }
    }

    /// Jellyfin passes it on every backend. A rotated source otherwise has the
    /// rotation applied twice: once by the decoder and once by the player
    /// reading the tag that is still on the stream.
    #[test]
    fn leaves_a_rotated_source_for_the_player_to_turn() {
        for accel in [
            HardwareAccel::Vaapi,
            HardwareAccel::Qsv,
            HardwareAccel::Nvenc,
            HardwareAccel::VideoToolbox,
        ] {
            let args = plan(on_gpu(accel)).to_ffmpeg_args();

            assert!(
                args.iter().any(|argument| argument == "-noautorotate"),
                "{accel:?}"
            );
        }
    }

    #[test]
    fn opens_a_render_node_for_the_backends_that_need_one() {
        let args = plan(on_gpu(HardwareAccel::Vaapi)).to_ffmpeg_args();

        assert!(args
            .windows(2)
            .any(|pair| pair == ["-init_hw_device", "vaapi=va:/dev/dri/renderD128"]));
        assert!(args
            .windows(2)
            .any(|pair| pair == ["-filter_hw_device", "va"]));
    }

    /// The driver is named, as Jellyfin names it. QSV does not exist on i965
    /// at all, so a machine that would resolve to it should say so when the
    /// device is opened rather than somewhere further down the chain.
    #[cfg(unix)]
    #[test]
    fn derives_the_qsv_device_from_a_vaapi_one() {
        let args = plan(on_gpu(HardwareAccel::Qsv)).to_ffmpeg_args();

        assert!(args
            .windows(2)
            .any(|pair| pair == ["-init_hw_device", "vaapi=va:/dev/dri/renderD128,driver=iHD"]));
        assert!(args
            .windows(2)
            .any(|pair| pair == ["-init_hw_device", "qsv=qs@va"]));
        assert!(args
            .windows(2)
            .any(|pair| pair == ["-filter_hw_device", "qs"]));
    }

    /// On Windows `QSV` sits on Direct3D 11, and the adapter is chosen by vendor rather than by a
    /// render node that does not exist there.
    #[test]
    fn derives_the_qsv_device_from_an_intel_direct3d_one_on_windows() {
        let args = HardwareAccel::Qsv.device_arguments_on(Platform::Windows, DEFAULT_DEVICE);

        assert_eq!(
            args,
            [
                "-init_hw_device",
                "d3d11va=dx:,vendor_id=0x8086",
                "-init_hw_device",
                "qsv=qs@dx",
                "-filter_hw_device",
                "qs"
            ]
        );
    }

    #[test]
    fn decodes_qsv_on_direct3d_and_maps_it_on_windows() {
        let pipeline = HardwareAccel::Qsv
            .pipeline_on(Platform::Windows)
            .expect("qsv has a pipeline on windows");

        assert_eq!(pipeline.decodes_with, "d3d11va");
        assert_eq!(pipeline.decoded_format, "d3d11");
        assert_eq!(
            pipeline.maps_onto_device,
            Some("hwmap=derive_device=qsv,format=qsv")
        );
        assert_eq!(pipeline.scaler, "vpp_qsv");
    }

    /// `tonemap_vaapi` is a Linux filter, and on Windows nothing has taken its place yet.
    #[test]
    fn converts_hdr_in_software_for_qsv_on_windows() {
        let pipeline = HardwareAccel::Qsv
            .pipeline_on(Platform::Windows)
            .expect("qsv has a pipeline on windows");

        assert_eq!(pipeline.tone_map, None);
    }

    #[test]
    fn opens_the_amd_adapter_for_amf_on_windows() {
        let args = HardwareAccel::Amf.device_arguments_on(Platform::Windows, DEFAULT_DEVICE);

        assert_eq!(
            args,
            [
                "-init_hw_device",
                "d3d11va=dx:,vendor_id=0x1002",
                "-filter_hw_device",
                "dx"
            ]
        );
    }

    /// AMF had no pipeline anywhere, and every frame went down to the processor and back.
    #[test]
    fn keeps_amf_frames_on_the_card_on_windows() {
        let pipeline = HardwareAccel::Amf
            .pipeline_on(Platform::Windows)
            .expect("amf has a pipeline on windows");

        assert_eq!(pipeline.decodes_with, "d3d11va");
        assert_eq!(pipeline.scaler, "vpp_amf");
        assert!(pipeline.encodes_from_device);
    }

    /// Direct3D 11 frames have no compositor, so a subtitle is drawn in software.
    #[test]
    fn gives_amf_no_compositor() {
        let pipeline = HardwareAccel::Amf
            .pipeline_on(Platform::Windows)
            .expect("amf has a pipeline on windows");

        assert_eq!(pipeline.overlay, None);
    }

    /// AMD on Linux goes through `VAAPI`; `AMF` there wants the closed driver.
    #[test]
    fn gives_amf_no_pipeline_off_windows() {
        assert_eq!(HardwareAccel::Amf.pipeline_on(Platform::Unix), None);
        assert_eq!(
            HardwareAccel::Amf.device_arguments_on(Platform::Unix, DEFAULT_DEVICE),
            Vec::<String>::new()
        );
    }

    /// A Windows on Arm machine has one GPU and no vendor to ask Direct3D for.
    #[test]
    fn opens_the_default_adapter_for_media_foundation_on_windows() {
        let args =
            HardwareAccel::MediaFoundation.device_arguments_on(Platform::Windows, DEFAULT_DEVICE);

        assert_eq!(
            args,
            ["-init_hw_device", "d3d11va=dx", "-filter_hw_device", "dx"]
        );
    }

    #[test]
    fn decodes_and_scales_on_direct3d_for_media_foundation_on_windows() {
        let pipeline = HardwareAccel::MediaFoundation
            .pipeline_on(Platform::Windows)
            .expect("media foundation has a pipeline on windows");

        assert_eq!(pipeline.decodes_with, "d3d11va");
        assert_eq!(pipeline.decoded_format, "d3d11");
        assert_eq!(pipeline.scaler, "scale_d3d11");
        assert_eq!(pipeline.overlay, None);
        assert_eq!(pipeline.tone_map, None);
        assert_eq!(
            device_chain(pipeline, None, 1280, 532, true),
            "scale_d3d11=w=1280:h=532:format=nv12"
        );
    }

    /// `h264_mf` reads system memory too, so nothing is uploaded back for it and a preview comes
    /// down to be encoded from there.
    #[test]
    fn hands_media_foundation_system_memory_as_it_comes() {
        let pipeline = HardwareAccel::MediaFoundation
            .pipeline_on(Platform::Windows)
            .expect("media foundation has a pipeline on windows");

        assert!(!pipeline.encodes_from_device);
        assert!(!pipeline.takes_device_frames);
    }

    #[test]
    fn gives_media_foundation_no_pipeline_off_windows() {
        assert_eq!(
            HardwareAccel::MediaFoundation.pipeline_on(Platform::Unix),
            None
        );
        assert_eq!(
            HardwareAccel::MediaFoundation.device_arguments_on(Platform::Unix, DEFAULT_DEVICE),
            Vec::<String>::new()
        );
    }

    #[test]
    fn keeps_media_foundation_on_the_card_and_on_high() {
        assert_eq!(
            media_foundation_arguments("h264_mf"),
            ["-hw_encoding", "1", "-profile:v", "100"]
        );
        assert_eq!(media_foundation_arguments("hevc_mf"), ["-hw_encoding", "1"]);
        assert_eq!(media_foundation_arguments("av1_mf"), ["-hw_encoding", "1"]);
        assert_eq!(media_foundation_arguments("h264_amf"), Vec::<String>::new());
        assert_eq!(media_foundation_arguments("libx264"), Vec::<String>::new());
    }

    #[test]
    fn names_the_high_profile_by_number_only_for_media_foundation() {
        assert_eq!(high_profile("h264_mf"), "100");
        assert_eq!(high_profile("h264_nvenc"), "high");
        assert_eq!(high_profile("libx264"), "high");
    }

    #[test]
    fn hands_media_foundation_nv12_in_system_memory() {
        assert_eq!(system_memory_format("h264_mf"), "nv12");
        assert_eq!(system_memory_format("h264_videotoolbox"), "yuv420p");
        assert_eq!(system_memory_format("libx264"), "yuv420p");
    }

    /// The software chain ends on `yuv420p`, which the card's encoder will not open on.
    #[test]
    fn converts_a_software_chain_to_nv12_for_media_foundation() {
        let args = plan(encoding("h264_mf")).to_ffmpeg_args();

        assert!(args.windows(2).any(|pair| pair == ["-c:v", "h264_mf"]));
        assert!(args.windows(2).any(|pair| pair == ["-hw_encoding", "1"]));
        assert!(args.windows(2).any(|pair| pair == ["-pix_fmt", "nv12"]));
    }

    #[test]
    fn names_no_pixel_format_for_any_other_encoder() {
        let args = plan(encoding("libx264")).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument == "-pix_fmt"));
        assert!(!args.iter().any(|argument| argument == "-hw_encoding"));
    }

    #[test]
    fn keeps_qsv_on_vaapi_off_windows() {
        let pipeline = HardwareAccel::Qsv
            .pipeline_on(Platform::Unix)
            .expect("qsv has a pipeline on linux");

        assert_eq!(pipeline.decodes_with, "vaapi");
    }

    #[test]
    fn leaves_nvenc_the_same_on_windows() {
        assert_eq!(
            HardwareAccel::Nvenc.pipeline_on(Platform::Windows),
            HardwareAccel::Nvenc.pipeline_on(Platform::Unix)
        );
    }

    #[test]
    fn asks_for_no_device_where_none_is_needed() {
        for accel in [HardwareAccel::VideoToolbox, HardwareAccel::Nvenc] {
            let args = plan(on_gpu(accel)).to_ffmpeg_args();

            assert!(
                !args.iter().any(|argument| argument == "-init_hw_device"),
                "{accel:?} finds its own device"
            );
        }
    }

    #[test]
    fn a_software_chain_is_left_exactly_as_it_was() {
        let spec = SessionSpec {
            source_size: None,
            ..on_gpu(HardwareAccel::VideoToolbox)
        };

        let args = plan(spec).to_ffmpeg_args();
        let filters = args
            .iter()
            .position(|argument| argument == "-vf")
            .and_then(|at| args.get(at + 1))
            .expect("a filter chain");

        assert!(filters.contains("force_original_aspect_ratio=decrease"));
        assert!(filters.contains("format=yuv420p"));
        assert!(!args
            .iter()
            .any(|argument| argument == "-hwaccel_output_format"));
    }

    #[test]
    fn a_different_source_size_is_a_different_session() {
        let one = on_gpu(HardwareAccel::VideoToolbox);
        let other = SessionSpec {
            source_size: Some((1920, 1080)),
            ..one.clone()
        };

        assert_ne!(one.session_id(), other.session_id());
    }

    /// A build with a hardware scaler and no compositor, which is what the
    /// fallback routes are about.
    fn encoding(encoder: &str) -> SessionSpec {
        SessionSpec {
            video: VideoAction::Encode {
                encoder: encoder.into(),
                max_bitrate_kbps: 4500,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            source_size: Some((3840, 2160)),
            ..spec()
        }
    }

    fn carrying() -> TrackCarry {
        TrackCarry {
            audio: vec![
                AudioCarry::Encode {
                    stream_index: 1,
                    encoder: "eac3".into(),
                    channels: 6,
                    max_bitrate_kbps: 640,
                },
                AudioCarry::Copy { stream_index: 2 },
            ],
            subtitle_stream_indexes: vec![3, 4],
            colour: ColourMetadata::default(),
            keeps_chapters: true,
        }
    }

    fn pairs(args: &[String], flag: &str) -> Vec<String> {
        args.windows(2)
            .filter(|pair| pair[0] == flag)
            .map(|pair| pair[1].clone())
            .collect()
    }

    /// A remux holds several tracks and a naive encode keeps one, which is a regression nobody
    /// notices until somebody looks for the commentary.
    #[test]
    fn carries_every_audio_track_a_kept_file_was_asked_for() {
        let args = plan(encoding("libx265")).to_rendition_args(&carrying(), 0, None);
        let mapped = pairs(&args, "-map");

        assert!(mapped.contains(&"0:1".to_owned()));
        assert!(mapped.contains(&"0:2".to_owned()));
    }

    /// `-c:a` applies to everything mapped, so one decision for two tracks is the wrong shape.
    #[test]
    fn decides_each_audio_track_on_its_own_rather_than_all_of_them_together() {
        let args = plan(encoding("libx265")).to_rendition_args(&carrying(), 0, None);

        assert_eq!(pairs(&args, "-c:a:0"), vec!["eac3".to_owned()]);
        assert_eq!(pairs(&args, "-c:a:1"), vec!["copy".to_owned()]);
        assert_eq!(pairs(&args, "-ac:a:0"), vec!["6".to_owned()]);
        assert_eq!(pairs(&args, "-b:a:0"), vec!["640k".to_owned()]);
    }

    /// Bitmap subtitles cannot be converted to text at all, so they are copied or they are lost.
    #[test]
    fn carries_every_subtitle_track_by_copying_it() {
        let args = plan(encoding("libx265")).to_rendition_args(&carrying(), 0, None);
        let mapped = pairs(&args, "-map");

        assert!(mapped.contains(&"0:3".to_owned()));
        assert!(mapped.contains(&"0:4".to_owned()));
        assert_eq!(pairs(&args, "-c:s"), vec!["copy".to_owned()]);
    }

    /// Chapters are already read into the library and used by segment detection, so losing them
    /// loses something somebody is relying on.
    #[test]
    fn carries_the_chapters_and_the_tags_for_a_whole_film() {
        let args = plan(encoding("libx265")).to_rendition_args(&carrying(), 0, None);

        assert_eq!(pairs(&args, "-map_chapters"), vec!["0".to_owned()]);
        assert_eq!(pairs(&args, "-map_metadata"), vec!["0".to_owned()]);
    }

    /// A sixty second sample has no chapters worth speaking of, and tags that would name the film.
    #[test]
    fn leaves_the_chapters_out_of_a_sample() {
        let carry = TrackCarry {
            keeps_chapters: false,
            ..carrying()
        };

        let args = plan(encoding("libx265")).to_rendition_args(&carry, 600, Some(60));

        assert_eq!(pairs(&args, "-map_chapters"), vec!["-1".to_owned()]);
        assert_eq!(pairs(&args, "-ss"), vec!["600".to_owned()]);
        assert_eq!(pairs(&args, "-t"), vec!["60".to_owned()]);
    }

    /// The most common way to ruin a 4K file, and one that passes every automated check because
    /// the file is perfectly valid.
    #[test]
    fn declares_the_colour_the_source_declared() {
        let carry = TrackCarry {
            colour: ColourMetadata {
                primaries: Some("bt2020".into()),
                transfer: Some("smpte2084".into()),
                matrix: Some("bt2020nc".into()),
                range: Some("tv".into()),
            },
            ..carrying()
        };

        let args = plan(encoding("libx265")).to_rendition_args(&carry, 0, None);

        assert_eq!(pairs(&args, "-color_primaries"), vec!["bt2020".to_owned()]);
        assert_eq!(pairs(&args, "-color_trc"), vec!["smpte2084".to_owned()]);
        assert_eq!(pairs(&args, "-colorspace"), vec!["bt2020nc".to_owned()]);
        assert_eq!(pairs(&args, "-color_range"), vec!["tv".to_owned()]);
    }

    /// x265 writes its own headers rather than taking ffmpeg's, so it has to be told separately.
    #[test]
    fn tells_x265_about_high_dynamic_range_as_well() {
        let carry = TrackCarry {
            colour: ColourMetadata {
                transfer: Some("smpte2084".into()),
                ..ColourMetadata::default()
            },
            ..carrying()
        };

        let args = plan(encoding("libx265")).to_rendition_args(&carry, 0, None);

        assert_eq!(
            pairs(&args, "-x265-params"),
            vec!["hdr-opt=1:repeat-headers=1".to_owned()]
        );
    }

    /// Ordinary range needs nothing said about it, and saying it would be noise.
    #[test]
    fn says_nothing_extra_to_x265_about_an_ordinary_picture() {
        let carry = TrackCarry {
            colour: ColourMetadata {
                transfer: Some("bt709".into()),
                ..ColourMetadata::default()
            },
            ..carrying()
        };

        let args = plan(encoding("libx265")).to_rendition_args(&carry, 0, None);

        assert_eq!(pairs(&args, "-x265-params"), Vec::<String>::new());
    }

    /// A source that declared nothing gets an encode that declares nothing, rather than a guess.
    #[test]
    fn declares_no_colour_where_the_source_declared_none() {
        let args = plan(encoding("libx265")).to_rendition_args(&carrying(), 0, None);

        assert_eq!(pairs(&args, "-color_primaries"), Vec::<String>::new());
        assert_eq!(pairs(&args, "-color_trc"), Vec::<String>::new());
    }

    /// A copied stream carries its own declarations, and these arguments would be ignored.
    #[test]
    fn says_nothing_about_colour_when_the_picture_is_only_being_copied() {
        let carry = TrackCarry {
            colour: ColourMetadata {
                transfer: Some("smpte2084".into()),
                ..ColourMetadata::default()
            },
            ..carrying()
        };

        let args = plan(spec()).to_rendition_args(&carry, 0, None);

        assert_eq!(pairs(&args, "-color_trc"), Vec::<String>::new());
    }

    /// The picture has to be mapped, or a file with several tracks writes whichever ffmpeg guessed.
    #[test]
    fn maps_the_picture_alongside_the_tracks() {
        let args = plan(encoding("libx265")).to_rendition_args(&carrying(), 0, None);

        assert!(pairs(&args, "-map").contains(&"0:v:0".to_owned()));
    }

    /// A plain library file is opened with only the file and pipe protocols, so nothing inside it
    /// can make ffmpeg reach an address.
    #[test]
    fn opens_a_library_file_with_only_the_local_protocols() {
        for args in [
            plan(spec()).to_ffmpeg_args(),
            plan(encoding("libx265")).to_download_args(),
        ] {
            let input = args
                .iter()
                .position(|argument| argument == "-i")
                .expect("names the input");

            assert_eq!(
                &args[input - 2..input],
                ["-protocol_whitelist", "file,pipe"],
                "{args:?}"
            );
        }
    }

    /// A download is the same transcode and must stay the same transcode.
    #[test]
    fn leaves_a_download_reading_exactly_as_it_did() {
        let args = plan(encoding("libx265")).to_download_args();

        assert_eq!(
            &args[0..4],
            ["-hide_banner", "-nostdin", "-loglevel", "error"]
        );
        assert!(args
            .windows(2)
            .any(|pair| pair == ["-i", "/media/film.mkv"]));
        assert!(!args.iter().any(|argument| argument == "-map_chapters"));
    }

    /// Mapping subtitles alone turns off ffmpeg's own choice of picture and sound, so a download
    /// that names none of them explicitly writes parts holding nothing but subtitles.
    #[test]
    fn maps_the_picture_and_every_sound_a_download_asked_for() {
        let args = plan(encoding("libx265")).to_download_args_from(0, &[1, 3]);
        let maps = pairs(&args, "-map");

        assert_eq!(
            maps,
            vec!["0:v:0".to_owned(), "0:1".to_owned(), "0:3".to_owned()]
        );
    }

    #[test]
    fn maps_the_first_sound_where_a_download_named_none() {
        let args = plan(encoding("libx265")).to_download_args();

        assert!(pairs(&args, "-map").contains(&"0:a:0?".to_owned()));
    }

    fn plan(spec: SessionSpec) -> TranscodePlan {
        plan_on(spec, SCALER_ONLY)
    }

    /// A build with both, which is what the shipped package has.
    fn plan_compositing(spec: SessionSpec) -> TranscodePlan {
        plan_on(spec, FULL)
    }

    fn plan_on(spec: SessionSpec, device_filters: DeviceFilters) -> TranscodePlan {
        TranscodePlan {
            device: DEFAULT_DEVICE.to_owned(),
            vendor: Vendor::Intel,
            device_filters,
            spec,
            output_directory: "/transcodes/abc".into(),
            start_at: SegmentStart::default(),
            cut_seconds: 4.0,
        }
    }

    /// A session that lends its frames to `OpenCL` gives it an `OpenCL` filter device derived from
    /// the `VAAPI` one, in place of the `VAAPI` filter device, since ffmpeg takes only one.
    #[cfg(unix)]
    #[test]
    fn lends_frames_to_opencl_under_an_opencl_filter_device() {
        let dolby_vision = SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_vaapi".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 2560,
                max_height: 1440,
                tone_map: Some(ToneMapping::Libplacebo),
                deinterlace: false,
                square_pixels: false,
            },
            source_range: Some(VideoRange::DolbyVision),
            source_range_base: Some(VideoRange::DolbyVision),
            source_size: Some((3840, 2160)),
            ..on_gpu(HardwareAccel::Vaapi)
        };
        let args = plan_on(dolby_vision, WITH_OPENCL).to_ffmpeg_args();

        assert!(
            args.windows(2)
                .any(|pair| pair == ["-init_hw_device", "opencl=ocl@va"]),
            "{args:?}"
        );
        assert!(
            args.windows(2)
                .any(|pair| pair == ["-filter_hw_device", "ocl"]),
            "{args:?}"
        );
        assert!(
            !args
                .windows(2)
                .any(|pair| pair == ["-filter_hw_device", "va"]),
            "{args:?}"
        );
        assert!(
            args.iter()
                .any(|argument| argument.contains("hwmap=derive_device=opencl:mode=read")),
            "{args:?}"
        );
    }

    #[test]
    fn copies_both_streams_when_nothing_needs_encoding() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-c:v", "copy"]));
        assert!(args.windows(2).any(|w| w == ["-c:a", "copy"]));
    }

    #[test]
    fn keeps_a_sources_captions_out_of_an_encode() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_videotoolbox".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-a53cc", "0"]));
    }

    #[test]
    fn leaves_a_copied_stream_alone() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument == "-a53cc"));
    }

    #[test]
    fn omits_hwaccel_flag_when_none() {
        assert!(!plan(spec())
            .to_ffmpeg_args()
            .iter()
            .any(|a| a == "-hwaccel"));
    }

    /// A copy never decodes, so there is nothing to accelerate.
    ///
    /// This asked for the flag on a remux, where it does nothing, and passed
    /// because the flag was emitted whatever the session was doing.
    #[test]
    fn omits_hwaccel_flag_for_a_copy_whatever_the_backend() {
        let args = plan(SessionSpec {
            hardware_accel: HardwareAccel::VideoToolbox,
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(
            !args.iter().any(|argument| argument == "-hwaccel"),
            "{args:?}"
        );
    }

    #[test]
    fn copies_audio_when_only_video_is_encoded() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "h264_videotoolbox".into(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-c:v", "h264_videotoolbox"]));
        assert!(args.windows(2).any(|w| w == ["-c:a", "copy"]));
    }

    /// A source whose audio has a gap in it plays progressively further ahead
    /// of the picture, because every missing sample is a fraction of a second
    /// the audio never waits. `FFmpeg` does not correct that unless asked.
    #[test]
    fn holds_encoded_audio_to_the_timeline_rather_than_to_its_own_samples() {
        let args = plan(SessionSpec {
            audio: AudioAction::Encode {
                encoder: "aac".into(),
                channels: 2,
                max_bitrate_kbps: 192,
            },
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-af", "aresample=async=1"]));
    }

    /// Pinning the first sample to zero is the other half of the usual advice
    /// and is wrong here: every segment is cut with `-ss` and `-copyts`, so its
    /// timestamps begin wherever in the film it does.
    #[test]
    fn does_not_pin_the_first_sample_of_a_segment_to_zero() {
        let args = plan(SessionSpec {
            audio: AudioAction::Encode {
                encoder: "aac".into(),
                channels: 2,
                max_bitrate_kbps: 192,
            },
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(!args.iter().any(|a| a.contains("first_pts")));
    }

    /// A stream nothing decodes cannot be filtered, and asking would fail the
    /// whole command rather than the audio alone.
    #[test]
    fn leaves_copied_audio_unfiltered() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-c:a", "copy"]));
        assert!(!args.iter().any(|a| a == "-af"));
    }

    #[test]
    fn seeks_before_the_input_so_the_seek_is_fast() {
        let mut session = plan(spec());
        session.start_at = SegmentStart {
            index: 9,
            seconds: 90.0,
        };

        let args = session.to_ffmpeg_args();

        let seek = args.iter().position(|a| a == "-ss");
        let input = args.iter().position(|a| a == "-i");

        assert!(seek.is_some(), "expected a seek");
        assert!(seek < input, "expected -ss before -i");
    }

    #[test]
    fn omits_the_seek_when_starting_at_zero() {
        assert!(!plan(spec()).to_ffmpeg_args().iter().any(|a| a == "-ss"));
    }

    #[test]
    /// Fragmented MP4 rather than transport streams.
    ///
    /// Transport streams were the one global answer while a copied HEVC film
    /// was stopping twenty-three seconds in as fMP4, but the container was not
    /// the fault: the segments were opening on cuts a decoder cannot start at,
    /// and those are refused before a copy is agreed to. Measured against the
    /// same film, HEVC Main 10 in fMP4 plays every one of its frames.
    /// See VAL-114 and VAL-124.
    fn writes_fragmented_mp4_segments_into_the_session_directory() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(args.contains(&"/transcodes/abc/segment%05d.m4s".to_owned()));
        assert!(args.contains(&"/transcodes/abc/run.m3u8".to_owned()));
        assert!(args.contains(&"fmp4".to_owned()));
        assert!(args.contains(&"init.mp4".to_owned()));
    }

    /// A client that cannot take fragmented MP4 still gets a film.
    ///
    /// The container is a property of the treatment, so asking for transport
    /// streams has to produce them and nothing of fMP4's shape alongside: an
    /// `EXT-X-MAP` pointing at an initialisation segment no run will write is
    /// a playlist that cannot play. See VAL-115.
    #[test]
    fn writes_transport_streams_for_a_client_that_needs_them() {
        let args = plan(SessionSpec {
            container: SegmentContainer::MpegTs,
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.contains(&"/transcodes/abc/segment%05d.ts".to_owned()));
        assert!(!args.iter().any(|argument| argument == "-hls_segment_type"));
        assert!(!args
            .iter()
            .any(|argument| argument == "-hls_fmp4_init_filename"));
    }

    /// The media's clock is the film's clock.
    ///
    /// The mpegts muxer starts its own at 1.4 seconds by default, so every
    /// timestamp in every segment was 1.4 seconds further on than the moment of
    /// film it held. Harmless to play, since the engine places each segment by
    /// the playlist regardless, and pure noise in a log or a probe. Measured:
    /// it moves the offset from 1.483s to 0.083s and moves nothing else.
    #[test]
    fn starts_the_muxers_clock_where_the_film_starts() {
        let args = plan(spec()).to_ffmpeg_args();

        let at = |name: &str| args.iter().position(|argument| argument == name);

        assert_eq!(
            at("-muxdelay").map(|index| args[index + 1].clone()),
            Some("0".to_owned())
        );
        assert_eq!(
            at("-muxpreload").map(|index| args[index + 1].clone()),
            Some("0".to_owned())
        );
    }

    /// The playlist Valence serves describes the whole film, and ffmpeg's does
    /// not. A run that wrote over it would replace the film with the part of
    /// it that had been transcoded so far.
    #[test]
    fn leaves_the_playlist_we_write_alone() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument.ends_with("index.m3u8")));
    }

    #[test]
    fn keeps_every_segment_in_the_playlist() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-hls_list_size", "0"]));
    }

    #[test]
    fn writes_the_playlist_as_it_goes_rather_than_only_at_the_end() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(args
            .windows(2)
            .any(|w| w == ["-hls_playlist_type", "event"]));
        assert!(!args.iter().any(|argument| argument == "vod"));
    }

    #[test]
    fn tone_mapping_linearises_before_mapping() {
        use super::{tone_map_filter, ToneMapping};

        let filter = tone_map_filter(ToneMapping::Zscale).expect("zscale is available");
        let linearise = filter.find("t=linear").expect("linearises");
        let map = filter.find("tonemap=").expect("maps");

        assert!(
            linearise < map,
            "must linearise before tone mapping: {filter}"
        );
    }

    #[test]
    fn tone_mapping_converts_primaries_to_bt709() {
        use super::{tone_map_filter, ToneMapping};

        let filter = tone_map_filter(ToneMapping::Zscale).expect("zscale is available");

        assert!(
            filter.contains("p=bt709"),
            "expected primaries conversion: {filter}"
        );
        assert!(
            filter.contains("m=bt709"),
            "expected matrix conversion: {filter}"
        );
    }

    #[test]
    fn a_build_without_the_filters_offers_no_chain() {
        use super::{tone_map_filter, ToneMapping};

        assert!(tone_map_filter(ToneMapping::Unavailable).is_none());
    }

    /// Measured rather than reasoned about. A 704x576 source shot as fields, run
    /// through the chain as it was, comes out with `idet` reporting 50 of 50
    /// frames still interlaced. With the weave in front, 49 of 50 read as
    /// progressive and the frame rate is unchanged at 25.
    #[test]
    fn weaves_the_fields_before_anything_resamples_them() {
        use super::video_filter_chain;

        let chain = video_filter_chain(1920, 1080, None, None, true, false);
        let weave = chain.find("yadif").expect("weaves");
        let scale = chain.find("scale=w=").expect("scales");

        assert!(weave < scale, "weaving must precede scaling: {chain}");
        assert!(chain.starts_with("yadif"), "{chain}");
    }

    /// One frame out per frame in. The filter will emit one per field instead,
    /// which doubles the frame rate and the cost of the encode.
    #[test]
    fn asks_for_a_frame_per_frame_rather_than_a_frame_per_field() {
        use super::video_filter_chain;

        assert!(video_filter_chain(1920, 1080, None, None, true, false).contains("yadif=0:"));
    }

    #[test]
    fn leaves_a_progressive_source_alone() {
        use super::video_filter_chain;

        let chain = video_filter_chain(1920, 1080, None, None, false, false);

        assert!(!chain.contains("yadif"), "{chain}");
        assert!(!chain.contains("setsar"), "{chain}");
    }

    /// Squaring is a resample, so it waits for the tone mapping like the scale
    /// does, and comes before the ceiling is applied so the ceiling is measured
    /// against square pixels.
    #[test]
    fn squares_the_pixels_after_tone_mapping_and_before_the_ceiling() {
        use super::{video_filter_chain, ToneMapping};

        let chain = video_filter_chain(1920, 1080, Some(ToneMapping::Zscale), None, false, true);

        let map = chain.find("tonemap=").expect("maps");
        let square = chain.find("setsar=1").expect("squares");
        let ceiling = chain.rfind("scale=w='min(iw").expect("holds to a ceiling");

        assert!(map < square, "tone mapping must precede squaring: {chain}");
        assert!(
            square < ceiling,
            "squaring must precede the ceiling: {chain}"
        );
    }

    /// The two steps exist because one does not work. Held to 640x480, a 16:9
    /// source with 64:45 pixels comes out 640x360 through two steps and 640x480
    /// — squashed to 4:3 — through one.
    #[test]
    fn squares_at_full_size_rather_than_inside_the_ceiling() {
        use super::video_filter_chain;

        let chain = video_filter_chain(640, 480, None, None, false, true);

        assert!(
            chain.contains("scale=w='trunc(iw*sar/2)*2':h=ih,setsar=1"),
            "{chain}"
        );
        assert!(
            chain.contains("force_original_aspect_ratio=decrease"),
            "{chain}"
        );
    }

    /// Neither filter runs on the device, so a source needing either is kept in
    /// software rather than being handed to a chain that cannot do it.
    #[test]
    fn keeps_a_source_that_needs_weaving_or_squaring_in_software() {
        use super::FrameRoute;

        for (deinterlace, square_pixels) in [(true, false), (false, true), (true, true)] {
            let spec = SessionSpec {
                hardware_accel: HardwareAccel::Vaapi,
                source_size: Some((1920, 1080)),
                video: VideoAction::Encode {
                    encoder: "h264_vaapi".into(),
                    max_bitrate_kbps: 8000,
                    max_width: 1920,
                    max_height: 1080,
                    tone_map: None,
                    deinterlace,
                    square_pixels,
                },
                ..spec()
            };

            assert_eq!(
                frame_route(&spec, FULL),
                FrameRoute::InSoftware,
                "deinterlace={deinterlace} square_pixels={square_pixels}"
            );
        }
    }

    #[test]
    fn still_keeps_an_ordinary_source_on_the_device() {
        use super::FrameRoute;

        let spec = SessionSpec {
            hardware_accel: HardwareAccel::Vaapi,
            source_size: Some((1920, 1080)),
            video: VideoAction::Encode {
                encoder: "h264_vaapi".into(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        };

        assert_eq!(frame_route(&spec, FULL), FrameRoute::OnDevice);
    }

    #[test]
    fn tone_maps_before_scaling_to_keep_highlight_detail() {
        use super::{video_filter_chain, ToneMapping};

        let chain = video_filter_chain(1920, 1080, Some(ToneMapping::Zscale), None, false, false);
        let map = chain.find("tonemap=").expect("maps");
        let scale = chain.find("scale=w=").expect("scales");

        assert!(map < scale, "tone mapping must precede scaling: {chain}");
    }

    #[test]
    fn omits_tone_mapping_when_it_is_not_needed() {
        use super::video_filter_chain;

        let chain = video_filter_chain(1920, 1080, None, None, false, false);

        assert!(
            !chain.contains("tonemap"),
            "expected no tone mapping: {chain}"
        );
        assert!(chain.contains("format=yuv420p"));
    }

    #[test]
    fn never_upscales_beyond_the_source() {
        use super::scale_filter;

        let filter = scale_filter(1920, 1080);

        assert!(
            filter.contains("min(iw,1920)"),
            "expected a width ceiling: {filter}"
        );
        assert!(
            filter.contains("min(ih,1080)"),
            "expected a height ceiling: {filter}"
        );
    }

    #[test]
    fn keeps_the_aspect_ratio_when_shrinking() {
        use super::scale_filter;

        assert!(scale_filter(1280, 720).contains("force_original_aspect_ratio=decrease"));
    }

    #[test]
    fn rounds_both_sides_to_even_so_a_wide_film_can_be_encoded() {
        use super::scale_filter;

        assert!(scale_filter(1280, 720).ends_with(":force_divisible_by=2"));
    }

    #[test]
    fn draws_text_subtitles_after_scaling() {
        use super::video_filter_chain;

        let chain =
            video_filter_chain(1920, 1080, None, Some(("/media/film.mkv", 2)), false, false);
        let scale = chain.find("scale=w=").expect("scales");
        let subs = chain.find("subtitles=").expect("draws subtitles");

        assert!(
            scale < subs,
            "subtitles must be drawn at output size: {chain}"
        );
        assert!(chain.contains("si=2"));
    }

    #[test]
    fn draws_a_subtitle_file_kept_beside_the_film_instead_of_the_film_itself() {
        use super::SubtitleAction;

        let beside = SubtitleAction::BurnIn {
            subtitle_index: 0,
            is_image_based: false,
            subtitle_file: Some("/media/film.en.srt".to_owned()),
        };
        let inside = SubtitleAction::BurnIn {
            subtitle_index: 2,
            is_image_based: false,
            subtitle_file: None,
        };
        let pictures = SubtitleAction::BurnIn {
            subtitle_index: 1,
            is_image_based: true,
            subtitle_file: None,
        };

        assert_eq!(
            beside.text_source("/media/film.mkv"),
            Some(("/media/film.en.srt", 0))
        );
        assert_eq!(
            inside.text_source("/media/film.mkv"),
            Some(("/media/film.mkv", 2))
        );
        assert_eq!(pictures.text_source("/media/film.mkv"), None);
    }

    #[test]
    fn names_a_session_as_it_did_before_subtitles_could_come_from_a_file() {
        use super::SubtitleAction;

        let inside = SubtitleAction::BurnIn {
            subtitle_index: 2,
            is_image_based: false,
            subtitle_file: None,
        };
        let beside = SubtitleAction::BurnIn {
            subtitle_index: 0,
            is_image_based: false,
            subtitle_file: Some("/media/film.en.srt".to_owned()),
        };

        assert_eq!(
            inside.addressed(),
            "BurnIn { subtitle_index: 2, is_image_based: false }"
        );
        assert_eq!(SubtitleAction::None.addressed(), "None");
        assert_eq!(
            beside.addressed(),
            "BurnIn { subtitle_index: 0, is_image_based: false } /media/film.en.srt"
        );
    }

    #[test]
    fn reads_a_spec_written_before_subtitles_could_come_from_a_file() {
        use super::SubtitleAction;

        let read: SubtitleAction =
            serde_json::from_str(r#"{"kind":"burnIn","subtitleIndex":2,"isImageBased":false}"#)
                .expect("reads");

        assert_eq!(
            read,
            SubtitleAction::BurnIn {
                subtitle_index: 2,
                is_image_based: false,
                subtitle_file: None,
            }
        );
    }

    #[test]
    fn escapes_a_windows_path_with_forward_slashes() {
        use super::{escape_filter_path_on, Platform};

        assert_eq!(
            escape_filter_path_on(Platform::Windows, r"D:\Media\Films\film.mkv"),
            "D\\:/Media/Films/film.mkv"
        );
    }

    #[test]
    fn keeps_a_backslash_that_is_part_of_a_unix_name() {
        use super::{escape_filter_path_on, Platform};

        assert_eq!(
            escape_filter_path_on(Platform::Unix, r"/media/a\b.mkv"),
            r"/media/a\\b.mkv"
        );
    }

    #[test]
    fn closes_the_quote_around_an_apostrophe_and_reopens_it() {
        use super::{escape_filter_path_on, Platform};

        assert_eq!(
            escape_filter_path_on(Platform::Unix, "/m/it's,a;[b]:c\\d.mkv"),
            "/m/it'\\\\\\''s,a;[b]\\:c\\\\d.mkv"
        );
    }

    #[test]
    fn escapes_a_path_the_filter_parser_would_misread() {
        use super::escape_filter_path;

        assert_eq!(
            escape_filter_path("/media/C:/film.mkv"),
            "/media/C\\:/film.mkv"
        );
    }

    #[test]
    fn composites_bitmap_subtitles_in_a_filter_graph() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 2,
                is_image_based: true,
                subtitle_file: None,
            },
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.iter().any(|a| a == "-filter_complex"));

        let graph = args
            .iter()
            .find(|a| a.contains("overlay"))
            .expect("a graph that composites");

        assert!(graph.contains("[0:s:2]"), "the subtitle is read: {graph}");
        assert!(
            graph.contains("[base][sub]overlay=eof_action=pass:repeatlast=0[v]"),
            "the subtitle is drawn onto the picture, and outlasts nothing: {graph}"
        );
        assert!(
            !args.iter().any(|a| a == "-vf"),
            "a graph replaces the chain"
        );
    }

    /// A bitmap subtitle is brought to the size of the picture first.
    ///
    /// Overlaid untouched, the subtitle stream places its canvas at the origin.
    /// A canvas taller than the output — 161 files in the reference library, and
    /// every file at all once a session scales down — then carries its text below
    /// the frame, so the burn-in would encode the whole film again and draw
    /// nothing on it.
    #[test]
    fn sizes_a_bitmap_subtitle_to_the_picture_it_is_drawn_on() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: true,
                subtitle_file: None,
            },
            source_size: Some((1920, 1080)),
            ..spec()
        })
        .to_ffmpeg_args();

        let graph = args
            .iter()
            .find(|a| a.contains("overlay"))
            .expect("a graph that composites");

        assert!(
            graph.contains("crop=1280:720"),
            "the subtitle is cropped to the size the picture leaves at: {graph}"
        );
        assert!(
            graph.contains("pad=max(1280\\,iw):max(720\\,ih)"),
            "a subtitle smaller than the picture is padded rather than stretched: {graph}"
        );
    }

    #[test]
    fn maps_each_stream_once_when_compositing_over_a_chosen_audio_track() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: true,
                subtitle_file: None,
            },
            audio_stream_index: Some(1),
            ..spec()
        })
        .to_ffmpeg_args();

        assert_eq!(
            args.iter().filter(|a| *a == "-map").count(),
            2,
            "mapping the source video alongside the composited one puts two \
             video tracks in the output"
        );
        assert!(
            !args.iter().any(|a| a == "0:v:0"),
            "the composited graph is the video, not the source"
        );
    }

    #[test]
    fn sends_the_chosen_audio_track_through_the_graph_rather_than_all_of_them() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: true,
                subtitle_file: None,
            },
            audio_stream_index: Some(2),
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.iter().any(|a| a == "0:2"));
        assert!(!args.iter().any(|a| a == "0:a?"));
    }

    #[test]
    fn takes_every_audio_track_when_none_was_chosen() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 0,
                is_image_based: true,
                subtitle_file: None,
            },
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.iter().any(|a| a == "0:a?"));
    }

    #[test]
    fn uses_a_plain_chain_for_text_subtitles() {
        let args = plan(SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 3,
                is_image_based: false,
                subtitle_file: None,
            },
            ..spec()
        })
        .to_ffmpeg_args();

        assert!(args.iter().any(|a| a == "-vf"));
        assert!(args.iter().any(|a| a.contains("subtitles=")));
    }

    #[test]
    fn burning_in_different_subtitles_is_a_different_session() {
        let with_subs = SessionSpec {
            subtitles: SubtitleAction::BurnIn {
                subtitle_index: 2,
                is_image_based: false,
                subtitle_file: None,
            },
            ..spec()
        };

        assert_ne!(spec().session_id(), with_subs.session_id());
    }

    #[test]
    fn reports_when_subtitles_need_a_filter_graph() {
        assert!(SubtitleAction::BurnIn {
            subtitle_index: 0,
            is_image_based: true,
            subtitle_file: None,
        }
        .needs_filter_graph());
        assert!(!SubtitleAction::BurnIn {
            subtitle_index: 0,
            is_image_based: false,
            subtitle_file: None,
        }
        .needs_filter_graph());
        assert!(!SubtitleAction::None.needs_filter_graph());
    }

    #[test]
    fn is_deterministic() {
        let subject = plan(spec());

        assert_eq!(subject.to_ffmpeg_args(), subject.to_ffmpeg_args());
    }

    #[test]
    fn identical_specifications_share_a_session_id() {
        assert_eq!(spec().session_id(), spec().session_id());
    }

    fn copy_with_fallback(kbps: Option<u32>) -> SessionSpec {
        SessionSpec {
            video: VideoAction::Copy,
            fallback_bitrate_kbps: kbps,
            ..spec()
        }
    }

    /// A client that stated a lower ceiling must not join an encode made for one that stated
    /// none, should the copy they both asked for turn out to be impossible.
    #[test]
    fn a_copy_under_a_different_fallback_ceiling_is_a_different_session() {
        let open = copy_with_fallback(Some(8_068));
        let capped = copy_with_fallback(Some(6_000));

        assert_ne!(open.plan_id(), capped.plan_id());
        assert_ne!(open.session_id(), capped.session_id());
        assert_eq!(open.plan_id(), copy_with_fallback(Some(8_068)).plan_id());
    }

    /// The sound of a session sent apart from its picture is the same sound whatever the picture
    /// would be encoded at, so two viewers who differ only there share it.
    #[test]
    fn the_sound_of_a_split_session_is_shared_whatever_the_picture_would_be_encoded_at() {
        assert_eq!(
            copy_with_fallback(Some(8_068)).audio_alone(4).plan_id(),
            copy_with_fallback(Some(6_000)).audio_alone(4).plan_id()
        );
        assert_eq!(
            copy_with_fallback(Some(8_068)).audio_alone(4).plan_id(),
            copy_with_fallback(None).audio_alone(4).plan_id()
        );
    }

    /// A server that sends no figure gets the ids it always did, and a figure means nothing to a
    /// session that is encoding already.
    #[test]
    fn only_a_copy_that_carries_a_fallback_ceiling_hashes_it() {
        let without = copy_with_fallback(None);

        let encoding = |kbps: Option<u32>| SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            fallback_bitrate_kbps: kbps,
            ..spec()
        };

        assert_ne!(without.plan_id(), copy_with_fallback(Some(8_068)).plan_id());
        assert_eq!(encoding(None).plan_id(), encoding(Some(8_068)).plan_id());
    }

    #[test]
    fn a_different_seek_is_a_different_session() {
        let other = SessionSpec {
            start_seconds: 30,
            ..spec()
        };

        assert_ne!(spec().session_id(), other.session_id());
    }

    #[test]
    fn a_different_encode_is_a_different_session() {
        let other = SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        };

        assert_ne!(spec().session_id(), other.session_id());
    }

    /// A converting session told its source is another kind of HDR may run other
    /// filters, so it must not join, or be served the segments of, the first.
    #[test]
    fn addresses_a_converting_session_by_the_kind_of_hdr_it_converts() {
        let hdr10 = SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".to_owned(),
                max_bitrate_kbps: 8000,
                max_width: 1280,
                max_height: 720,
                tone_map: Some(ToneMapping::Tonemapx),
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        };
        let hlg = SessionSpec {
            source_range: Some(VideoRange::Hlg),
            source_range_base: Some(VideoRange::Hlg),
            ..hdr10.clone()
        };

        assert_ne!(hdr10.session_id(), hlg.session_id());
        assert_ne!(hdr10.plan_id(), hlg.plan_id());
    }

    /// A session that converts nothing keeps its address, whatever it is told
    /// about the source, so its segments already on disk are still found.
    #[test]
    fn leaves_the_address_of_a_session_that_converts_nothing_alone() {
        let told = SessionSpec {
            source_range: Some(VideoRange::Hlg),
            source_range_base: Some(VideoRange::Hlg),
            ..spec()
        };

        assert_eq!(spec().session_id(), told.session_id());
        assert_eq!(spec().plan_id(), told.plan_id());
    }

    /// An Intel encode made before its rate was steered as it is now must not be handed back as one
    /// made after, so a `VAAPI` or `QSV` encode carries the recipe in its address. Every other
    /// session's address, and the segments on disk under it, stay as they were.
    #[test]
    fn addresses_an_intel_encode_by_the_way_its_rate_is_steered() {
        let untouched = Sha256::new().finalize();
        let hashed = |encoder: &str| {
            let spec = SessionSpec {
                video: VideoAction::Encode {
                    encoder: encoder.to_owned(),
                    max_bitrate_kbps: 8000,
                    max_width: 1280,
                    max_height: 720,
                    tone_map: None,
                    deinterlace: false,
                    square_pixels: false,
                },
                ..spec()
            };
            let mut hasher = Sha256::new();

            spec.hash_intel_encode(&mut hasher);

            hasher.finalize()
        };

        for encoder in ["h264_vaapi", "hevc_vaapi", "h264_qsv", "hevc_qsv"] {
            assert_ne!(hashed(encoder), untouched, "{encoder}");
        }

        for encoder in ["libx264", "h264_nvenc", "h264_amf", "h264_videotoolbox"] {
            assert_eq!(hashed(encoder), untouched, "{encoder}");
        }

        let mut copied = Sha256::new();

        spec().hash_intel_encode(&mut copied);

        assert_eq!(copied.finalize(), untouched);
    }

    #[test]
    fn session_ids_are_filesystem_safe() {
        let id = spec().session_id();

        assert_eq!(id.len(), 32);
        assert!(id.chars().all(|c| c.is_ascii_hexdigit()));
    }

    fn copied_for(codec: &str, needs_idr_keyframes: bool) -> SessionSpec {
        SessionSpec {
            source_video_codec: Some(codec.to_owned()),
            needs_idr_keyframes,
            ..spec()
        }
    }

    #[test]
    fn a_client_needing_idr_keyframes_gets_its_own_hevc_session() {
        let needing = copied_for("hevc", true);
        let anybody = copied_for("hevc", false);

        assert_ne!(needing.session_id(), anybody.session_id());
        assert_ne!(needing.plan_id(), anybody.plan_id());
    }

    #[test]
    fn it_shares_every_other_codec_with_everybody_else() {
        assert_eq!(
            copied_for("h264", true).session_id(),
            copied_for("h264", false).session_id()
        );
        assert_eq!(
            copied_for("h264", true).plan_id(),
            copied_for("h264", false).plan_id()
        );
    }

    #[test]
    fn its_sound_is_shared_with_everybody_else() {
        let needing = copied_for("hevc", true);

        assert!(!needing.audio_alone(4).needs_idr_keyframes);
        assert_eq!(
            needing.audio_alone(4).plan_id(),
            copied_for("hevc", false).audio_alone(4).plan_id()
        );
    }

    #[test]
    fn a_spec_that_does_not_ask_reads_and_writes_as_before() {
        let written = serde_json::to_value(spec()).expect("a spec serialises");

        assert!(written.get("needsIdrKeyframes").is_none());

        let read: SessionSpec = serde_json::from_value(written).expect("and reads back");

        assert!(!read.needs_idr_keyframes);

        let asked = serde_json::to_value(SessionSpec {
            needs_idr_keyframes: true,
            ..spec()
        })
        .expect("a spec serialises");

        assert_eq!(asked["needsIdrKeyframes"], serde_json::json!(true));
    }

    #[test]
    fn falling_back_drops_hardware_and_swaps_the_encoder() {
        let hardware = SessionSpec {
            hardware_accel: HardwareAccel::VideoToolbox,
            video: VideoAction::Encode {
                encoder: "hevc_videotoolbox".into(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        };

        let fallback = hardware.without_hardware();

        assert_eq!(fallback.hardware_accel, HardwareAccel::None);
        assert_eq!(
            fallback.video,
            VideoAction::Encode {
                encoder: "libx265".into(),
                max_bitrate_kbps: 8000,
                max_width: 1920,
                max_height: 1080,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            }
        );
    }

    #[test]
    fn falling_back_leaves_a_stream_copy_alone() {
        let fallback = SessionSpec {
            hardware_accel: HardwareAccel::Nvenc,
            ..spec()
        }
        .without_hardware();

        assert_eq!(fallback.video, VideoAction::Copy);
    }

    #[test]
    fn maps_hardware_encoders_onto_software_ones() {
        assert_eq!(software_equivalent("hevc_nvenc"), "libx265");
        assert_eq!(software_equivalent("av1_qsv"), "libsvtav1");
        assert_eq!(software_equivalent("h264_vaapi"), "libx264");
    }

    #[test]
    fn reports_whether_hardware_is_requested() {
        assert!(!spec().uses_hardware());
        assert!(SessionSpec {
            hardware_accel: HardwareAccel::Qsv,
            ..spec()
        }
        .uses_hardware());
    }

    #[test]
    fn leaves_stream_selection_to_ffmpeg_when_no_track_was_chosen() {
        let args = plan(spec()).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument.starts_with("0:1")));
    }

    #[test]
    fn maps_the_audio_stream_a_viewer_chose() {
        let chosen = SessionSpec {
            audio_stream_index: Some(3),
            ..spec()
        };

        let args = plan(chosen).to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-map", "0:3"]));
        assert!(args.windows(2).any(|w| w == ["-map", "0:v:0"]));
    }

    #[test]
    fn choosing_a_different_track_is_a_different_session() {
        let first = SessionSpec {
            audio_stream_index: Some(1),
            ..spec()
        };
        let second = SessionSpec {
            audio_stream_index: Some(2),
            ..spec()
        };

        assert_ne!(first.session_id(), second.session_id());
    }

    /// The picture alone carries no sound, which travels in its own segments.
    #[test]
    fn leaves_the_sound_out_of_the_picture() {
        let args = plan(spec().video_alone()).to_ffmpeg_args();

        assert!(args.iter().any(|argument| argument == "-an"));
        assert!(!args.iter().any(|argument| argument == "-c:a"));
        assert!(args.windows(2).any(|w| w == ["-c:v", "copy"]));
    }

    /// The sound alone is the chosen track and nothing else.
    #[test]
    fn carries_only_the_chosen_sound() {
        let chosen = SessionSpec {
            audio_stream_index: Some(3),
            ..spec()
        };

        let args = plan(chosen.audio_alone(4)).to_ffmpeg_args();

        assert!(args.windows(2).any(|w| w == ["-map", "0:3"]));
        assert!(!args.windows(2).any(|w| w == ["-map", "0:v:0"]));
        assert!(args.iter().any(|argument| argument == "-vn"));
        assert!(args.iter().any(|argument| argument == "-sn"));
        assert!(args.windows(2).any(|w| w == ["-c:a", "copy"]));
        assert!(!args.iter().any(|argument| argument == "-c:v"));
    }

    /// A frame of priming timed before the film begins is dropped rather than
    /// written into an unsigned field as a number no browser will place.
    #[test]
    fn drops_sound_timed_before_the_film_begins() {
        let args = plan(spec().audio_alone(4)).to_ffmpeg_args();

        let input = args
            .iter()
            .position(|argument| argument == "-i")
            .expect("reads an input");
        let dropped = args
            .windows(2)
            .rposition(|w| w == ["-ss", "0"])
            .expect("drops what comes before nought");

        assert!(
            dropped > input,
            "an output option, after the input: {args:?}"
        );
    }

    /// Sound is decoded on the processor whatever the picture was going to use.
    #[test]
    fn never_asks_the_graphics_card_for_the_sound() {
        let args = plan(on_gpu(HardwareAccel::Vaapi).audio_alone(4)).to_ffmpeg_args();

        assert!(!args.iter().any(|argument| argument == "-hwaccel"));
        assert!(!args.iter().any(|argument| argument == "-init_hw_device"));
    }

    /// The sound is the same whatever the picture is doing, so every quality of a
    /// film shares one making of it.
    #[test]
    fn shares_the_sound_between_qualities_of_the_same_film() {
        let copied = spec();
        let encoded = SessionSpec {
            video: VideoAction::Encode {
                encoder: "libx264".into(),
                max_bitrate_kbps: 4_000,
                max_width: 1280,
                max_height: 720,
                tone_map: None,
                deinterlace: false,
                square_pixels: false,
            },
            ..spec()
        };

        assert_eq!(
            copied.audio_alone(4).plan_id(),
            encoded.audio_alone(4).plan_id()
        );
        assert_ne!(
            copied.video_alone().plan_id(),
            encoded.video_alone().plan_id()
        );
    }

    /// Splitting a session makes new addresses, and leaves the one a session
    /// carrying both already had, with the segments made for it, where it was.
    #[test]
    fn gives_each_part_of_a_split_session_an_address_of_its_own() {
        let both = spec();

        assert_eq!(both.track, Track::Both);
        assert_ne!(both.plan_id(), both.video_alone().plan_id());
        assert_ne!(both.plan_id(), both.audio_alone(4).plan_id());
        assert_ne!(both.video_alone().plan_id(), both.audio_alone(4).plan_id());
    }

    /// A caller that says nothing about tracks asks for both, as every caller did
    /// before sessions could be split.
    #[test]
    fn reads_a_spec_that_names_no_track_as_both() {
        let payload = serde_json::json!({
            "inputPath": "/media/film.mkv",
            "startSeconds": 0,
            "segmentSeconds": 4,
            "hardwareAccel": "none",
            "video": { "kind": "copy" },
            "audio": { "kind": "copy" },
        });

        let read: SessionSpec = serde_json::from_value(payload).expect("reads");

        assert_eq!(read.track, Track::Both);
    }

    #[test]
    fn amf_runs_on_windows_only() {
        assert!(HardwareAccel::Amf.runs_on(Platform::Windows));
        assert!(!HardwareAccel::Amf.runs_on(Platform::Unix));
        assert!(HardwareAccel::Vaapi.runs_on(Platform::Unix));
    }

    #[test]
    fn media_foundation_runs_on_windows_only() {
        assert!(HardwareAccel::MediaFoundation.runs_on(Platform::Windows));
        assert!(!HardwareAccel::MediaFoundation.runs_on(Platform::Unix));
    }

    /// The name the server sends and stores, which has to stay the one word it always was.
    #[test]
    fn names_media_foundation_on_the_wire() {
        assert_eq!(
            serde_json::to_value(HardwareAccel::MediaFoundation).expect("writes"),
            serde_json::json!("mediafoundation")
        );
        assert_eq!(HardwareAccel::MediaFoundation.word(), "Media Foundation");
        assert_eq!(
            HardwareAccel::MediaFoundation.ffmpeg_flag(),
            Some("d3d11va")
        );
    }
    fn on_the_second_card() -> TranscodePlan {
        TranscodePlan {
            device: "cuda:1".to_owned(),
            ..plan(SessionSpec {
                hardware_accel: HardwareAccel::Nvenc,
                video: VideoAction::Encode {
                    encoder: "h264_nvenc".to_owned(),
                    max_bitrate_kbps: 8000,
                    max_width: 1920,
                    max_height: 1080,
                    tone_map: None,
                    deinterlace: false,
                    square_pixels: false,
                },
                ..spec()
            })
        }
    }

    /// A card is named by its number, and a render node names none.
    #[test]
    fn reads_which_card_a_device_names() {
        assert_eq!(cuda_index("cuda:1"), Some(1));
        assert_eq!(cuda_index("/dev/dri/renderD128"), None);
        assert_eq!(cuda_index("cuda:"), None);
    }

    /// A session placed on the second NVIDIA card encodes there.
    #[test]
    fn encodes_on_the_card_a_session_was_placed_on() {
        let args = on_the_second_card().to_ffmpeg_args();

        assert!(args.windows(2).any(|pair| pair == ["-gpu", "1"]));
    }

    /// A session on the first card, or on a render node, is told nothing it was not before.
    #[test]
    fn says_nothing_more_to_a_session_on_the_configured_device() {
        let args = TranscodePlan {
            device: DEFAULT_DEVICE.to_owned(),
            ..on_the_second_card()
        }
        .to_ffmpeg_args();

        assert!(!args
            .iter()
            .any(|argument| argument == "-gpu" || argument == "-hwaccel_device"));
    }

    /// The decoder of a session on the second card reads there, so its frames are made where
    /// they are encoded.
    #[test]
    fn decodes_on_the_card_it_encodes_on() {
        assert_eq!(
            HardwareAccel::Nvenc.decoder_device_arguments("cuda:1"),
            ["-hwaccel_device", "1"]
        );
        assert_eq!(
            HardwareAccel::Vaapi.decoder_device_arguments("cuda:1"),
            Vec::<String>::new()
        );
    }

    /// A probe of the second card opens its filters there, not on the first.
    #[test]
    fn probes_the_card_it_was_pointed_at() {
        assert!(HardwareAccel::Nvenc
            .filter_device_arguments_on(Platform::Unix, "cuda:1")
            .iter()
            .any(|argument| argument == "cuda=cu:1"));
        assert!(HardwareAccel::Nvenc
            .filter_device_arguments_on(Platform::Unix, DEFAULT_DEVICE)
            .iter()
            .any(|argument| argument == "cuda=cu"));
    }
}
