use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

use serde::Serialize;
use thiserror::Error;
use tokio::process::Command;
use tokio::sync::{oneshot, watch, Mutex, Notify};

use crate::boundaries::ensure_boundaries;
use crate::capability::Capabilities;
use crate::devices::{DeviceReport, GraphicsDevice, Vendor};
use crate::media::VideoRange;
use crate::placement::{Candidate, Choice, Placement};
use crate::playlist::segment_at;
use crate::transcode_plan::{
    DeviceFilters, HardwareAccel, SegmentContainer, SegmentStart, SessionSpec, ToneMapping, Track,
    TranscodePlan, VideoAction, MANIFEST_NAME, RUN_PLAYLIST_NAME,
};

/// Written only when ffmpeg exits cleanly.
///
/// A finished playlist is not proof of a usable transcode: an interrupted run
/// can leave an `#EXT-X-ENDLIST` from a previous attempt beside a zero length
/// initialisation segment. Only the process's own exit status can say the
/// output is whole, so completion is recorded rather than inferred.
pub const COMPLETE_MARKER: &str = ".complete";

/// Written when the run a session holds reaches the end of the film and exits
/// cleanly, and removed whenever a run starts.
///
/// It is what vouches for the film's last segment. Every other segment is
/// known to be whole once the next one exists or the live run names it, but
/// the last has no next, and a directory whose run began part way in is never
/// [`COMPLETE_MARKER`]ed, so once that run had exited nothing could say its
/// last segment was whole and every request for it started the run again.
/// Removed at the start of every run because a run cut off while writing the
/// last segment leaves half of one behind.
pub const ENDED_MARKER: &str = ".ended";

/// Reports whether a session directory already holds a finished transcode.
///
/// Segments are content addressed, so the same request after a restart lands
/// on a directory that may already be complete. Re-running ffmpeg over it
/// wastes the work and truncates a playlist a client may be reading.
async fn is_already_complete(directory: &Path) -> bool {
    tokio::fs::try_exists(directory.join(COMPLETE_MARKER))
        .await
        .unwrap_or(false)
}

/// Which devices have played a transcode, and when each last did.
///
/// Kept beside the segments rather than in memory so it survives a restart:
/// the whole point is to know which transcode a device would come back to,
/// and a service that forgets that on every deploy would evict the one
/// directory somebody was about to resume.
pub const DEVICES_MARKER: &str = ".devices";

/// Records that a device has just played this transcode.
///
/// The device is not part of the session's address, deliberately. Two people
/// watching the same thing at the same quality should share one directory and
/// one encode — what differs is that each of them would resume it, so both are
/// written here and either keeps it alive.
async fn record_device(directory: &Path, device: &str) {
    let path = directory.join(DEVICES_MARKER);

    let mut devices: HashMap<String, u64> = tokio::fs::read_to_string(&path)
        .await
        .ok()
        .and_then(|found| serde_json::from_str(&found).ok())
        .unwrap_or_default();

    devices.insert(device.to_owned(), crate::queue::now_ms());

    if let Ok(payload) = serde_json::to_string(&devices) {
        if let Err(error) = tokio::fs::write(&path, payload).await {
            tracing::warn!(
                target: "session",
                %error,
                device = %device,
                "could not record that a device played this transcode"
            );
        }
    }
}

/// Records that a finished transcode has been wanted again.
///
/// Rewrites the completion marker, so its timestamp says when somebody last
/// played this rather than when it was made. Eviction reads that timestamp:
/// without this, an item replayed every night would age out while one watched
/// once survives for being newer, which is exactly backwards.
///
/// Failing to record it costs a replay of a transcode later, so a marker that
/// cannot be rewritten is not worth refusing to play over.
async fn mark_used(directory: &Path) {
    if let Err(error) = tokio::fs::write(directory.join(COMPLETE_MARKER), b"ok").await {
        tracing::warn!(
            target: "session",
            %error,
            path = %directory.display(),
            "could not record that a finished transcode was wanted again"
        );
    }
}

/// Why a session could not be started.
#[derive(Debug, Error)]
pub enum SessionError {
    #[error("could not create the session directory: {0}")]
    Directory(std::io::Error),
    #[error("could not start ffmpeg: {0}")]
    Spawn(std::io::Error),
    #[error("ffmpeg exited immediately with status {status}: {stderr}")]
    Rejected { status: i32, stderr: String },
    #[error("could not work out where {0} can be cut")]
    Boundaries(String),
}

/// Messages that mean the hardware encoder, rather than the file, is the
/// problem.
const HARDWARE_MARKERS: [&str; 7] = [
    "cannot load libcuda",
    "no device available",
    "device creation failed",
    "failed to initialise",
    "failed to initialize",
    "openencodesessionex failed",
    "impossible to convert between",
];

/// How a session ended.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ExitClass {
    /// Finished writing every segment.
    Completed,
    /// The hardware encoder failed. Worth one software retry.
    HardwareFailure,
    /// The input is unusable. Retrying changes nothing.
    InputError,
    /// ffmpeg died on its own — an assertion, a segfault, the OOM killer.
    ///
    /// Kept apart from `HardwareFailure` because the two want different
    /// messages. "The encoder would not open" is a configuration an operator
    /// can act on; "ffmpeg was killed by a signal" is a crash, and which one
    /// they are reading decides where they look next.
    Crashed,
    /// Stopped on request.
    Cancelled,
}

/// How many lines of ffmpeg's own output to print when a transcode fails.
///
/// The last ones: ffmpeg opens with pages of build configuration and closes
/// with the reason it gave up.
const FFMPEG_LINES: usize = 20;

/// The end of a block of output, which is where a failure explains itself.
fn tail_of(text: &str, lines: usize) -> String {
    let all: Vec<&str> = text.lines().collect();

    all[all.len().saturating_sub(lines)..].join("\n")
}

/// Classifies an ffmpeg exit.
///
/// Distinguishing hardware failure from a bad file is what makes the automatic
/// software retry safe: retrying a corrupt file in software just burns CPU and
/// fails again, while a busy or broken GPU is worth one more attempt.
///
/// No exit code means a signal killed the process, and that is a crash rather
/// than a cancellation — a cancelled attempt never reaches here, because
/// `run_attempt` takes it off the cancel channel before the process is waited
/// on. Reading a signal death as cancellation cost both the software retry and
/// the log entry, so an aborted transcode ended the session in silence. Seen on
/// an RX 580, where the on-device subtitle chain aborted inside the VAAPI
/// encoder about one run in eight. See VAL-112.
#[must_use]
pub fn classify_exit(status: Option<i32>, stderr: &str) -> ExitClass {
    if status == Some(0) {
        return ExitClass::Completed;
    }

    if status.is_none() {
        return ExitClass::Crashed;
    }

    let lowered = stderr.to_lowercase();

    if HARDWARE_MARKERS
        .iter()
        .any(|marker| lowered.contains(marker))
    {
        return ExitClass::HardwareFailure;
    }

    ExitClass::InputError
}

/// A running transcode.
#[derive(Debug)]
pub struct Session {
    pub id: String,
    pub directory: PathBuf,
    pub spec: SessionSpec,
    /// What a run of this session is built from.
    ///
    /// Kept because a run is started more than once: a viewer seeking away
    /// from where the transcode has got to is answered by stopping it and
    /// starting another at the segment they asked for, which is the same plan
    /// pointed somewhere else.
    plan: TranscodePlan,
    cancel: Option<oneshot::Sender<()>>,
    /// Which segment the live run was started at, if one is running.
    ///
    /// Where the run began rather than where it has got to: how far it has got
    /// is written in its own playlist, and a number held in memory would be a
    /// second answer to a question the disk already answers.
    running_from: Option<u64>,
    /// Which run is the live one, by the number it was given as it started.
    ///
    /// A session is addressed by what it produces, so one stopped and started
    /// again has the same id, and its new run can begin at the same segment as
    /// the old one did. Only a number of its own tells a run that has just
    /// ended apart from the one that replaced it.
    run: u64,
    /// Where the last run that failed on its own began, and when.
    ///
    /// A request for a segment that nothing is writing starts a run there, and
    /// a run that fails leaves nothing writing it, so without this the same
    /// failure was started again every tenth of a second for the whole wait.
    failed_start: Option<(u64, Instant)>,
    last_touched: Instant,
    /// The highest numbered segment this session has handed out.
    ///
    /// Shared with the transcode that is writing them, so it can tell how far
    /// ahead of the viewer it has got. Atomic rather than behind the registry's
    /// lock because the transcode reads it on a timer and the segment handler
    /// writes it on every fetch, and neither should wait on the other.
    reached: Arc<AtomicU64>,
    /// Told whenever a viewer asks for something.
    ///
    /// The throttle pauses a run that is further ahead than anyone is watching
    /// and looks again on a timer, so a viewer arriving at the edge of a paused
    /// transcode waited up to a whole interval for it to notice. A request is
    /// the news that the gap has closed, so it says so rather than letting the
    /// tick discover it.
    woken: Arc<Notify>,
    /// How many viewers are holding this session open.
    ///
    /// A session is addressed by what it produces, so everyone watching the
    /// same film at the same quality is holding the same one. Counting them is
    /// what stops one viewer closing their tab from taking the transcode away
    /// from the others.
    holders: usize,
    /// Which devices are holding this session open.
    ///
    /// Not the same question as how many holders there are. A player opening a
    /// stream asks for it twice on its own — that is what `starting` exists to
    /// absorb — so a second request is far more often the same viewer arriving
    /// than a different one, and only the device can tell those apart.
    ///
    /// Counted per device rather than held as a set, because a device leaves as
    /// well as arrives: one that stopped watching is not somebody the next
    /// joiner is sharing with, and a set could only ever grow.
    ///
    /// A player's two opening requests leave it holding twice and stopping
    /// once, so a device outlives its own stop here exactly as it does in
    /// `holders`. Idle collection is what ends that, as it always was.
    devices: HashMap<String, usize>,
    /// What this session found already made when it was started.
    ///
    /// Kept so that the same viewer asking twice is told the same thing twice.
    /// Their second request joins their own first one, and answering it as
    /// though somebody else were watching would be false on the common path.
    reuse: Reuse,
    /// Where every segment of this film begins and ends.
    lengths: Arc<Vec<f64>>,
    groups: Arc<Vec<u32>>,
    seeks_forward: bool,
    /// The segment most recently asked for.
    ///
    /// Which viewer the transcode is for. A request that has been abandoned —
    /// the viewer scrubbed on, but its wait has not run out — must not drag
    /// the run back to where it was: two requests far apart otherwise restart
    /// each other for as long as they both last. Measured in one scrubbing
    /// session: 1750 runs, the last dozen alternating between segment 355 and
    /// segment 570, with both requests refused in the end.
    last_wanted: u64,
    /// The other half of a session whose picture and sound are sent apart.
    ///
    /// Either half being used keeps both, so one is never collected as idle
    /// while a viewer is still playing the other.
    companion: Option<String>,
    /// The other qualities of the same film, each its own session, that a
    /// player may switch to without asking for a new one.
    ///
    /// Held by the session a ladder was started from. Using it keeps every
    /// rung, so a quality the player has not reached for yet is still there
    /// when it does.
    variants: Vec<String>,
    /// The session a rung of a ladder belongs to, which using the rung keeps.
    ladder_root: Option<String>,
    /// The graphics device it was placed on, where sessions are being spread across devices.
    placed_on: Option<GraphicsDevice>,
    /// Whether it encodes because its client needs IDR keyframes the source
    /// does not have, as [`startable`] decided when it began.
    encoded_for_keyframes: bool,
}

/// Every session that using this one keeps: itself, its other half, the rungs
/// of a ladder it was started from, and — for a rung — the session it belongs
/// to and that session's other half.
fn kept_with(sessions: &HashMap<String, Session>, id: &str) -> Vec<String> {
    let mut kept = vec![id.to_owned()];
    let Some(session) = sessions.get(id) else {
        return kept;
    };

    kept.extend(session.companion.iter().cloned());
    kept.extend(session.variants.iter().cloned());

    if let Some(root) = &session.ladder_root {
        kept.push(root.clone());
        kept.extend(sessions.get(root).and_then(|root| root.companion.clone()));
    }

    kept.sort();
    kept.dedup();

    kept
}

impl Session {
    /// The device this session encodes on, as the server is told it, while it is still on one.
    ///
    /// A session whose card failed it is encoding in software from then on, and is not on the
    /// device any longer whatever it was placed on.
    fn placed_hardware(&self) -> Option<crate::placement::PlacedHardware> {
        let device = self.placed_on.as_ref()?;

        self.plan
            .spec
            .uses_hardware()
            .then(|| crate::placement::PlacedHardware {
                device_id: device.id.clone(),
                device_name: device.name.clone(),
                accel: self.plan.spec.hardware_accel,
            })
    }

    /// The manifest this session serves.
    #[must_use]
    pub fn manifest_path(&self) -> PathBuf {
        self.directory.join(MANIFEST_NAME)
    }

    /// Marks the session as recently used, delaying idle collection.
    pub fn touch(&mut self) {
        self.last_touched = Instant::now();
    }

    /// Marks the session as recently used.
    ///
    /// The heartbeat, not segment fetching, is the authoritative liveness
    /// signal: it arrives on a fixed interval regardless of play state, so a
    /// paused-but-open tab keeps a session alive the same way a playing one
    /// does. Play state itself is presence's concern now, not the
    /// transcoder's — accepted here only to keep the wire format the client
    /// already sends, and otherwise unused.
    pub fn heartbeat(&mut self, _is_playing: bool) {
        self.last_touched = Instant::now();
    }

    /// How long since anything asked for this session.
    #[must_use]
    pub fn idle_for(&self) -> Duration {
        self.last_touched.elapsed()
    }

    /// Stops the transcode, if it is still running.
    ///
    /// An ffmpeg process outliving the client that asked for it is the classic
    /// resource leak in this kind of software, so sessions are cancelled
    /// explicitly rather than left to finish.
    pub fn stop(&mut self) {
        self.running_from = None;

        if let Some(cancel) = self.cancel.take() {
            if cancel.send(()).is_err() {
                tracing::debug!(
                    target: "session",
                    session_id = %self.id,
                    "nothing to cancel, the transcode had already ended"
                );
            }
        }
    }
}

/// What to encode with when a source cannot be copied after all.
///
/// H.264 because every browser plays it and the client was never asked which
/// codec it would prefer for a stream nobody expected to encode. Which H.264
/// encoder is the machine's business: capabilities are listed hardware first
/// and verified by running a frame through them, so the best one this box can
/// actually drive is the first that matches.
///
/// `libx264` only when nothing was verified, which is a build with no working
/// encoder at all — the transcode will fail either way, and failing on the
/// encoder ffmpeg always ships is the clearer failure.
fn fallback_encoder(capabilities: &crate::capability::Capabilities) -> (String, HardwareAccel) {
    capabilities
        .encoders
        .iter()
        .find(|found| found.codec == "h264" && found.verified)
        .map_or_else(
            || ("libx264".to_owned(), HardwareAccel::None),
            |found| (found.encoder.clone(), found.accel),
        )
}

/// The spec that can actually be delivered.
///
/// The keyframes have just been read, and if they say this source cannot be cut
/// into segments a player will take then copying it is not an option, however
/// it was asked for. Encoding puts a keyframe on every boundary, so the
/// segments come out the length that was asked for and every one of them is a
/// place a decoder can start.
async fn deliverable(config: &SessionConfig, spec: SessionSpec, can_copy: bool) -> SessionSpec {
    if can_copy {
        return spec;
    }

    encoded(config, spec).await
}

/// The spec a session is cut for, before its boundaries are worked out.
///
/// A client that starts a picture only from an IDR keyframe cannot be handed a
/// copy whose keyframes are something else: every segment after the first is
/// thrown away. See [`crate::idr_keyframes`]. So such a copy is encoded unless
/// the source is known to open only on IDR pictures; one whose keyframes could
/// not be read in time is encoded too, since the copy it would otherwise get
/// freezes for good if they are not. Decided before the boundaries, unlike
/// [`deliverable`], because a copy is cut where the source's keyframes fall and
/// an encode in equal lengths, and a playlist describing the one while the
/// other is written stalls the player at the first segment where they part.
///
/// Says alongside whether it turned a copy into an encode because the source's
/// keyframes were found not to be IDR pictures, so the caller can tell a viewer
/// why; an encode for keyframes that could not be read claims nothing.
async fn startable(config: &SessionConfig, spec: SessionSpec) -> (SessionSpec, bool) {
    let found = match idr_keyframes_of(config, &spec).await {
        IdrKeyframes::NotAsked | IdrKeyframes::Only => return (spec, false),
        IdrKeyframes::Not => true,
        IdrKeyframes::Unknown => false,
    };

    let spec = encoded(config, spec).await;
    let encodes = matches!(spec.video, VideoAction::Encode { .. });

    (spec, encodes && found)
}

/// The same picture encoded rather than copied.
///
/// A source that cannot be probed a second time is left as it was asked for.
/// That is the state Valence was in before any of this, so it is no worse, and
/// refusing to play over it would be.
async fn encoded(config: &SessionConfig, spec: SessionSpec) -> SessionSpec {
    let Ok(probe) = crate::probe::probe_media(&config.ffprobe, Path::new(&spec.input_path)).await
    else {
        return spec;
    };

    let capabilities = crate::capability::detect_capabilities(&config.ffmpeg, &config.device).await;

    encode_instead(spec, &probe, &capabilities)
}

/// What is known of a source's keyframes, for a copy whose client starts only
/// from an IDR.
enum IdrKeyframes {
    /// Nothing to ask: the client takes any keyframe, the picture is being
    /// encoded already, or its codec always opens on an IDR.
    NotAsked,
    /// Every keyframe read is an IDR picture.
    Only,
    /// A keyframe is something else.
    Not,
    /// They could not be read in time.
    Unknown,
}

/// What is known of the keyframes a copy asked for by a client that starts
/// only from IDR keyframes would hand it.
async fn idr_keyframes_of(config: &SessionConfig, spec: &SessionSpec) -> IdrKeyframes {
    if !spec.needs_idr_keyframes
        || !matches!(spec.video, VideoAction::Copy)
        || spec.track == Track::Audio
    {
        return IdrKeyframes::NotAsked;
    }

    let Some(codec) = spec
        .source_video_codec
        .as_deref()
        .filter(|codec| crate::idr_keyframes::applies_to(codec))
    else {
        return IdrKeyframes::NotAsked;
    };

    match crate::idr_keyframes::opens_only_on_idr(
        &config.ffmpeg,
        &config.artefact_root,
        Path::new(&spec.input_path),
        codec,
    )
    .await
    {
        Some(true) => IdrKeyframes::Only,
        Some(false) => IdrKeyframes::Not,
        None => IdrKeyframes::Unknown,
    }
}

/// Whether a session converts its picture's HDR to SDR.
fn tone_maps(spec: &SessionSpec) -> bool {
    matches!(
        spec.video,
        VideoAction::Encode {
            tone_map: Some(_),
            ..
        }
    )
}

/// Turns a copy into an encode of the same picture.
///
/// Only reached when the source's own keyframes cannot produce deliverable
/// segments. The size is taken from the source, which is safe because the
/// server only asked for a copy after deciding the source already satisfied
/// the client. The bitrate is the server's figure for an encode where it sent
/// one, since an H.264 encode at an HEVC source's own bitrate starves every
/// demanding scene, and the source's own where it did not.
///
/// Its range is the exception. The encode is H.264, which carries eight bits,
/// and an HDR picture squeezed into eight bits under its own transfer curve
/// bands across every gradient. So an HDR source is tone mapped to SDR, as
/// every other picture Valence encodes for a browser is, wherever this build
/// can; one that cannot is left as it was, and says so by reporting no tone
/// mapping.
///
/// The session keeps the id it was addressed by. The request has not changed —
/// only what has to be done to answer it — and the substitution is the same
/// every time, so the directory stays stable across restarts.
fn encode_instead(
    spec: SessionSpec,
    probe: &crate::media::MediaProbe,
    capabilities: &crate::capability::Capabilities,
) -> SessionSpec {
    let video = probe.video.as_ref();
    let (encoder, accel) = fallback_encoder(capabilities);

    let (max_width, max_height) = spec
        .source_size
        .or_else(|| video.map(|stream| (stream.width, stream.height)))
        .unwrap_or((1920, 1080));

    let max_bitrate_kbps = spec
        .fallback_bitrate_kbps
        .or_else(|| video.and_then(|stream| stream.bitrate_kbps))
        .or(probe.bitrate_kbps)
        .unwrap_or(8_000);

    let range = video.map_or(VideoRange::Sdr, |stream| stream.range);
    let tone_map = (range != VideoRange::Sdr
        && capabilities.tone_mapping != ToneMapping::Unavailable)
        .then_some(capabilities.tone_mapping);
    let (source_range, source_range_base) = if tone_map.is_some() {
        (
            spec.source_range.or(Some(range)),
            spec.source_range_base
                .or_else(|| video.map(|stream| stream.range_base)),
        )
    } else {
        (spec.source_range, spec.source_range_base)
    };

    SessionSpec {
        hardware_accel: accel,
        video: VideoAction::Encode {
            encoder,
            max_bitrate_kbps,
            max_width,
            max_height,
            tone_map,
            deinterlace: video.is_some_and(|stream| stream.is_interlaced),
            square_pixels: video.is_some_and(|stream| stream.pixel_aspect.is_some()),
        },
        source_range,
        source_range_base,
        ..spec
    }
}

/// What a session found already made when it started.
///
/// A directory is addressed by the plan that produced it, so a request for a
/// treatment somebody has already had done finds the work waiting. Which of
/// these it found decides whether anything is being encoded for this viewer at
/// all, and that is not something the caller can work out for itself.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Reuse {
    /// Nothing was there. This transcode is being made now.
    None,
    /// Segments from an earlier session were on disk, and the run resumed
    /// where they stopped rather than encoding them again.
    Partial,
    /// The whole transcode was finished already. No ffmpeg runs for this.
    Whole,
    /// Another viewer's transcode of exactly this was already running, and
    /// both of them are now holding it. One ffmpeg, two viewers.
    Shared,
}

/// What a session that had to be made found waiting for it.
///
/// Only for a directory nothing was already serving — joining a live session is
/// its own answer, and a finished directory is the same answer however it was
/// reached.
///
/// `resumed` is whether the run actually starts later than the viewer asked
/// for, rather than whether the directory holds segments at all. Those come
/// apart: a directory holding somebody else's twenty-minute mark has segments
/// on it, and a viewer starting from the beginning skips none of them. Calling
/// that a resumed session would promise saved work to an operator whose
/// encoder is doing the whole film.
#[must_use]
pub fn classify_reuse(is_complete: bool, resumed: bool) -> Reuse {
    if is_complete {
        return Reuse::Whole;
    }

    if resumed {
        return Reuse::Partial;
    }

    Reuse::None
}

/// Whether a request to join a session is a viewer the session does not have.
///
/// A player asks for a stream twice as it opens one, so the second request is
/// usually the same viewer rather than a new one — and telling somebody their
/// transcode is shared with another person when it is their own second request
/// is a specific claim about somebody who is not there.
///
/// A request that names no device cannot be told apart from either, so it is
/// not treated as a new viewer. The cost of that is a genuinely shared session
/// reported as whatever it was made as; the cost the other way is inventing a
/// viewer, which is worse.
///
/// Reads only devices that are still holding the session. A viewer who has
/// stopped is nobody to share with, which is what [`release_device`] is for.
///
/// Asks whether anyone *other than* the joiner is holding it, rather than
/// whether the joiner is absent from the map. Those differ on the second of a
/// joiner's own two opening requests, by which point it is in the map itself:
/// reading its own presence as "not new" told a genuinely sharing viewer
/// `Shared` once and `None` once, which is the very split this exists to stop.
#[must_use]
pub fn is_another_viewer<S: std::hash::BuildHasher>(
    devices: &HashMap<String, usize, S>,
    joining: Option<&str>,
) -> bool {
    joining.is_some_and(|joining| devices.keys().any(|holding| holding != joining))
}

/// Gives up one of a device's holds on a session, forgetting it at the last.
///
/// A device still in the map is somebody the next joiner is sharing with, so a
/// viewer who has gone has to leave it — otherwise the map only grows, and a
/// tab that closed goes on standing in for a viewer who is not there.
pub fn release_device<S: std::hash::BuildHasher>(
    devices: &mut HashMap<String, usize, S>,
    leaving: Option<&str>,
) {
    let Some(leaving) = leaving else {
        return;
    };

    let Some(holds) = devices.get_mut(leaving) else {
        return;
    };

    *holds = holds.saturating_sub(1);

    if *holds == 0 {
        devices.remove(leaving);
    }
}

/// Whether a stop is one viewer leaving, and so may take a hold off the count.
///
/// The count of holders is what decides whether the transcode ends, so it may
/// only be lowered by a stop that can be attributed to somebody holding it. A
/// named device that is holding the session is one viewer leaving. A stop
/// naming somebody who is not holding it is nobody leaving.
///
/// A stop naming no device could be the only viewer or a stranger, and the same
/// reasoning as [`is_another_viewer`] applies in reverse: inventing a departure
/// is the worse mistake, so the count is left alone unless no device is being
/// tracked at all — a session nothing named a device for, where the caller is
/// the only holder there can be.
#[must_use]
pub fn releases_a_hold<S: std::hash::BuildHasher>(
    devices: &HashMap<String, usize, S>,
    leaving: Option<&str>,
) -> bool {
    match leaving {
        Some(leaving) => devices.contains_key(leaving),
        None => devices.is_empty(),
    }
}

/// A session that is now serving, and what it turned out to be doing.
#[derive(Debug, Clone)]
pub struct Started {
    pub id: String,
    /// Whether the video is being encoded, whatever the caller asked for.
    ///
    /// A copy is refused when the source's own keyframes cannot produce
    /// deliverable segments, and the caller has to be told: it decided to copy,
    /// it will report that decision to a viewer, and it would otherwise report
    /// something that is not happening.
    pub encodes_video: bool,
    /// Whether that encode is because the client starts only from IDR
    /// keyframes and the source has others, rather than because it cannot be
    /// cut at all. Said apart because the caller tells a viewer why.
    pub encoded_for_keyframes: bool,
    /// Whether the picture is being tone mapped to SDR, so the caller says the
    /// range that is really delivered rather than the source's.
    pub tone_maps: bool,
    /// What this session found already made when it started.
    pub reuse: Reuse,
    /// The device it was placed on, where devices are being spread across.
    pub hardware: Option<crate::placement::PlacedHardware>,
}

/// Where a run of the transcode began and how far it has got.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RunPosition {
    /// The segment the run was started at.
    pub from: u64,
    /// The last segment it has finished, if it has finished any.
    pub head: Option<u64>,
}

impl RunPosition {
    /// The furthest segment this run can be said to have reached.
    ///
    /// A run that has written nothing yet is treated as being where it began,
    /// so the segment it was started for is waited for rather than taken as a
    /// reason to start the run over.
    #[must_use]
    fn reached(self) -> u64 {
        self.head.unwrap_or(self.from)
    }
}

/// What to do about a segment somebody has asked for.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SegmentPlan {
    /// It is on disk and whole.
    Serve,
    /// A run is coming to it. Ask again shortly.
    Wait,
    /// Nothing is going to produce it. Start a run there.
    StartAt(u64),
}

/// How far ahead of the transcode a viewer may ask before it is restarted.
///
/// Jellyfin's number, in seconds of film rather than segments so that it means
/// the same thing whatever length was asked for. Nearer than this and waiting
/// is quicker than starting again; further, and the transcode would have to
/// walk through everything in between to reach what was asked for.
const RESTART_AHEAD_SECONDS: u64 = 24;

/// How many segments ahead that is.
fn restart_gap(segment_seconds: u32) -> u64 {
    (RESTART_AHEAD_SECONDS / u64::from(segment_seconds.max(1))).max(1)
}

/// Decides how a request for a segment is answered.
///
/// This is `DynamicHlsController`'s rule and it is the whole delivery model:
/// one transcode walks forward through the film, a viewer near it waits, and a
/// viewer who has gone somewhere else gets a run started where they are. A
/// segment is never produced on its own, and a seek is never a new session.
#[must_use]
pub fn resolve_segment(
    is_ready: bool,
    run: Option<RunPosition>,
    wanted: u64,
    segment_seconds: u32,
) -> SegmentPlan {
    if is_ready {
        return SegmentPlan::Serve;
    }

    let Some(run) = run else {
        return SegmentPlan::StartAt(wanted);
    };

    if wanted < run.from || wanted > run.reached() + restart_gap(segment_seconds) {
        return SegmentPlan::StartAt(wanted);
    }

    SegmentPlan::Wait
}

/// Where to start a run for a segment nothing is going to reach.
///
/// One segment early where the one before it is not on disk. A player that
/// asks for a place often asks next for the segment just behind it, as a
/// watch party lines it up or a seek settles, and a run begun one segment
/// late would be stopped and started again for it: a second cold start, and
/// a player holding segments from two runs side by side. Never over a
/// segment already written, because a run clears from where it starts and
/// that segment may be on its way to somebody.
#[must_use]
pub fn run_start_for(wanted: u64, is_behind_on_disk: bool) -> u64 {
    if is_behind_on_disk {
        wanted
    } else {
        wanted.saturating_sub(1)
    }
}

/// Whether the run that is writing has said this segment is whole.
///
/// ffmpeg names a segment in its own playlist only once it has closed it, so
/// being named there is the muxer's own word that nothing more is coming. That
/// is exactly as strong a guarantee as waiting for the next segment to appear,
/// and it arrives one whole segment sooner — up to 10.4 seconds on a copied
/// stream, which is a long time to hold a draining buffer at the live edge.
///
/// Only for a run that began at or before the segment. A run restarted further
/// on has a playlist that names none of what came before it, and its head says
/// nothing about a file some earlier run left behind.
#[must_use]
pub fn run_has_closed(run: Option<RunPosition>, wanted: u64) -> bool {
    run.is_some_and(|run| run.from <= wanted && run.head.is_some_and(|head| head >= wanted))
}

/// The one segment the live run has open for writing right now.
///
/// ffmpeg writes them in order and names each in its own playlist as it closes
/// it, so everything up to `head` is whole and the file after it is half of
/// one. A run that has written nothing yet has the segment it began at open.
///
/// This is what stops a restart over a half-finished directory serving a
/// truncated segment. The directory an abandoned session left behind keeps its
/// segments — the boundaries beside them are still good, so nothing discards
/// them — and a run started over it reopens the first one and truncates it
/// while the second is still there from before. Without this, "the next
/// segment exists, so this one is whole" reads that as proof and hands the
/// player the piece ffmpeg is midway through writing.
#[must_use]
pub fn run_is_writing(run: Option<RunPosition>, wanted: u64) -> bool {
    run.is_some_and(|run| wanted == run.head.map_or(run.from, |head| head.saturating_add(1)))
}

/// Whether a segment can be served.
///
/// Existing is not enough, and this is the piece Valence has never had: ffmpeg is
/// writing the segment it is on, so a file that exists may be half of one. It
/// is whole once the run that is writing it has named it, once the next one has
/// been started, or once the run that was writing it has finished the film.
///
/// Serving a partial segment is not an error anything reports. The player gets
/// fewer frames than the playlist promised and stalls at the boundary, which
/// is what a viewer sees as a stutter every ten seconds.
///
/// The film's last segment has no next one, so it is vouched for by a run
/// that reached the end and exited cleanly ([`ENDED_MARKER`]) instead.
///
/// The next segment existing stays as the fallback, because a run's playlist is
/// deleted when the next run starts and the segments it left behind are still
/// perfectly good — every one of them except the one the live run has open,
/// which the fallback cannot tell from a finished file and which
/// [`run_is_writing`] is there to take back out.
async fn is_segment_ready(
    directory: &Path,
    wanted: u64,
    is_complete: bool,
    run: Option<RunPosition>,
    container: SegmentContainer,
    is_last: bool,
) -> bool {
    if !tokio::fs::try_exists(
        directory.join(crate::playlist::segment_name(index_of(wanted), container)),
    )
    .await
    .unwrap_or(false)
    {
        return false;
    }

    if is_complete || run_has_closed(run, wanted) {
        return true;
    }

    if run_is_writing(run, wanted) {
        return false;
    }

    if is_last {
        return run.is_none()
            && tokio::fs::try_exists(directory.join(ENDED_MARKER))
                .await
                .unwrap_or(false);
    }

    tokio::fs::try_exists(directory.join(crate::playlist::segment_name(
        index_of(wanted.saturating_add(1)),
        container,
    )))
    .await
    .unwrap_or(false)
}

/// Where a session's run starts, and what it found already made.
///
/// One reading rather than two, because the answers are the same question: a
/// finished directory has nothing left to run, and anything reused is exactly
/// the distance between where the viewer asked to begin and where the run
/// actually has to.
async fn plan_the_run(
    directory: &Path,
    spec: &SessionSpec,
    lengths: &[f64],
    is_complete: bool,
) -> (u64, Reuse) {
    let opening = segment_at(lengths, f64::from(spec.start_seconds))
        .and_then(|index| u64::try_from(index).ok())
        .unwrap_or(0);

    let resume = if is_complete {
        opening
    } else {
        resume_from(directory, opening, lengths.len(), spec.container).await
    };

    (resume, classify_reuse(is_complete, resume > opening))
}

/// Where a run has to start, given what an earlier one left behind.
///
/// A directory addressed by this plan already holds segments this plan would
/// produce: the boundaries beside them were checked before any of this ran,
/// and anything that would change them discards them on the way past. So a run
/// started at the beginning re-encodes files that are already good — work
/// nobody asked for, with a viewer waiting behind it for their own segments to
/// be made a second time.
///
/// Walks forward over what is whole and starts where that stops. The last
/// segment an abandoned run wrote does not count as whole: nothing follows it
/// to vouch for it, and it is the one ffmpeg had open when it was taken away.
///
/// Never past the film's last segment, so a directory holding files beyond the
/// end of it cannot send a run somewhere the film does not go — and a
/// directory that holds every segment without ever having been marked complete
/// still gets a run, rather than a session with nothing writing for it.
async fn resume_from(
    directory: &Path,
    opening: u64,
    segments: usize,
    container: SegmentContainer,
) -> u64 {
    let last = u64::try_from(segments.saturating_sub(1)).unwrap_or(u64::MAX);
    let mut at = opening;

    while at < last && is_segment_ready(directory, at, false, None, container, false).await {
        at = at.saturating_add(1);
    }

    at
}

/// A segment number as the playlist counts them.
#[allow(
    clippy::cast_possible_truncation,
    reason = "a film with more segments than a usize can count does not exist"
)]
fn index_of(number: u64) -> usize {
    number as usize
}

/// How far the running transcode has got, from its own playlist.
///
/// ffmpeg names a segment there once it has closed it, so the last name in the
/// file is the last segment that is whole. Read from disk rather than tracked
/// in memory because the process writing it is the only thing that knows.
async fn head_of_run(directory: &Path) -> Option<u64> {
    let playlist = tokio::fs::read_to_string(directory.join(RUN_PLAYLIST_NAME))
        .await
        .ok()?;

    playlist.lines().filter_map(segment_number).max()
}

/// Where sessions live and how long they survive unused.
#[derive(Debug, Clone)]
pub struct SessionConfig {
    pub ffmpeg: String,
    /// How the source's own keyframes are read.
    ///
    /// The segment boundaries of a copied stream are the source's, so a
    /// session cannot describe the film it is about to serve without asking.
    pub ffprobe: String,
    /// The render node VAAPI and QSV are opened on.
    ///
    /// A machine with two cards has a `renderD129` as well, and the one Valence
    /// should use is not something to guess at. Configurable for the same
    /// reason Jellyfin asks for it rather than detecting it: the admin knows
    /// which card is theirs to spend.
    pub device: String,
    /// Where a session's segments are written, which is scratch.
    ///
    /// Disposable by design and swept on a timer. ADR-0006 calls this mount
    /// tmpfs-capable, and it means it.
    pub cache_root: PathBuf,
    /// Where previews and thumbnail sheets are kept, which is not scratch.
    ///
    /// Held apart from the segment scratch because the two want opposite
    /// things from a disk. Segments are written while somebody is watching and
    /// thrown away behind them, so they want the fastest disk in the machine.
    /// Sheets cost minutes of decoding a film each and are read for as long as
    /// the film is in the library, so they want a disk that is kept — which on
    /// a lot of machines is a larger, slower, network-attached one. Sharing a
    /// root forced one answer for both.
    pub artefact_root: PathBuf,
    pub idle_timeout: Duration,
    /// How long a request for a session waits for ffmpeg to write a manifest.
    ///
    /// Twenty seconds is what a viewer will sit through, and it is generous
    /// against the thing being waited for: one segment, on a machine that has
    /// already proved it can encode. Settable because "already proved it" is
    /// doing a lot of work in that sentence — a cold container, a network
    /// filesystem and a 4K source between them can put the first segment past
    /// any figure chosen here, and an operator who knows their box is slow
    /// should be able to say so rather than be told the transcode failed.
    pub manifest_timeout: Duration,
    /// How long a viewer waits for keyframes before the session starts as an encode.
    ///
    /// Reading a copied stream's keyframes is what lets Valence avoid transcoding, but it is also
    /// the slowest cold-start step for large remuxes and remote storage. A short deadline favours
    /// "start the film now" and lets the keyframe index finish for the next viewer in the
    /// background.
    pub keyframe_deadline: Duration,
    /// Whether a session's sound is sent apart from its picture where it can be.
    ///
    /// On unless an operator turns it off, which is the way back to one set of
    /// segments carrying both should a client turn out not to take them apart.
    /// See VAL-307.
    pub split_audio: bool,
}

impl Default for SessionConfig {
    fn default() -> Self {
        Self {
            ffmpeg: "ffmpeg".to_owned(),
            ffprobe: "ffprobe".to_owned(),
            device: crate::transcode_plan::DEFAULT_DEVICE.to_owned(),
            cache_root: std::env::temp_dir().join("valence-transcodes"),
            artefact_root: std::env::temp_dir().join("valence-artefacts"),
            idle_timeout: Duration::from_secs(90),
            manifest_timeout: Duration::from_secs(20),
            keyframe_deadline: crate::boundaries::DEFAULT_KEYFRAME_DEADLINE,
            split_audio: true,
        }
    }
}

/// The set of live sessions.
#[derive(Debug, Clone)]
pub struct SessionRegistry {
    config: SessionConfig,
    sessions: Arc<Mutex<HashMap<String, Session>>>,
    /// Which plans are being started right now.
    ///
    /// Working out where a film can be cut takes a moment, and a session is
    /// only in the map once that is done — so two viewers pressing play
    /// together both found nothing, both started a transcode, and two ffmpegs
    /// wrote over each other's segments in one directory. A player opening a
    /// stream asks twice on its own, so this is the common case rather than
    /// the rare one.
    starting: Arc<Mutex<std::collections::HashSet<String>>>,
    /// The live channels being made into HLS, which share this registry's
    /// tools and scratch but none of a film's planning.
    live: crate::live::LiveRegistry,
    /// Held while a session is picked up again after a restart.
    ///
    /// A player asks for several segments at once, and each of them finding
    /// nothing would start the session again, each counting as another
    /// viewer holding it.
    reviving: Arc<Mutex<()>>,
    /// The last run started in each session directory, by a signal that closes
    /// once its ffmpeg, and every ffmpeg before it there, has exited.
    ///
    /// Stopping a run only asks it to stop, so a run started again at once
    /// waits on this before it launches its own ffmpeg: the old one, still
    /// alive, could put back a segment just cleared, or write a playlist
    /// claiming segments the new run has not made.
    writers: Arc<std::sync::Mutex<HashMap<String, watch::Receiver<()>>>>,
    /// When somebody last pressed play, so background work that would compete
    /// with the start can hold off while the first segment is made.
    last_asked_to_start: Arc<std::sync::Mutex<Option<Instant>>>,
    /// Every graphics device on this machine, found once the configured one has been probed.
    devices: Arc<tokio::sync::OnceCell<Vec<GraphicsDevice>>>,
    /// How sessions are spread across those devices, as the server last said, or not at all.
    placement: Arc<std::sync::RwLock<Option<Placement>>>,
    /// Rungs of a ladder offered to the player but not started, by the address
    /// each will have, with the session it belongs to and what starts it.
    ///
    /// The SDR picture beside an HDR copy is only wanted by a player that cannot
    /// show HDR, and one that can never asks for it, so it costs nothing until
    /// somebody does.
    deferred: Arc<Mutex<HashMap<String, (String, SessionSpec)>>>,
}

impl SessionRegistry {
    #[must_use]
    pub fn new(config: SessionConfig) -> Self {
        let live = crate::live::LiveRegistry::new(
            config.ffmpeg.clone(),
            config.ffprobe.clone(),
            config.cache_root.join("live"),
        );

        Self {
            config,
            sessions: Arc::new(Mutex::new(HashMap::new())),
            starting: Arc::new(Mutex::new(std::collections::HashSet::new())),
            live,
            reviving: Arc::new(Mutex::new(())),
            writers: Arc::new(std::sync::Mutex::new(HashMap::new())),
            last_asked_to_start: Arc::new(std::sync::Mutex::new(None)),
            devices: Arc::new(tokio::sync::OnceCell::new()),
            placement: Arc::new(std::sync::RwLock::new(None)),
            deferred: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    /// Every graphics device on this machine, found the first time anything asks.
    pub async fn devices(&self) -> Vec<GraphicsDevice> {
        self.devices
            .get_or_init(|| async {
                let capabilities = crate::capability::detect_capabilities(
                    &self.config.ffmpeg,
                    &self.config.device,
                )
                .await;

                crate::devices::discover(&capabilities, &self.config.device).await
            })
            .await
            .clone()
    }

    /// How sessions are spread across devices right now, if they are.
    #[must_use]
    pub fn placement(&self) -> Option<Placement> {
        self.placement
            .read()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .clone()
    }

    /// Takes how sessions are to be spread across devices, or that they are not to be.
    ///
    /// The devices it names are checked in the background the first time, one after another,
    /// since checking one opens sessions on it until it refuses. A session that starts before
    /// a device has been checked is not given that device.
    pub fn set_placement(&self, placement: Option<Placement>) {
        let changed = {
            let mut held = self
                .placement
                .write()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            let changed = *held != placement;

            held.clone_from(&placement);

            changed
        };

        let Some(placement) = placement.filter(|_| changed) else {
            return;
        };

        let registry = self.clone();

        tokio::spawn(async move {
            for device in registry.devices().await {
                if placement.devices.iter().any(|rule| rule.id == device.id) {
                    let started = Instant::now();
                    let found = crate::capability::detect_device_capabilities(
                        &registry.config.ffmpeg,
                        &device,
                    )
                    .await;

                    tracing::info!(
                        target: "capability",
                        device = %device.id,
                        elapsed_ms = started.elapsed().as_millis(),
                        encoders = found.encoders.len(),
                        concurrent_renders = found.concurrent_renders,
                        "checked {}",
                        device.name
                    );
                }
            }
        });
    }

    /// How many sessions placed on each device are encoding now, by the device's id.
    async fn streams_on(&self) -> HashMap<String, u32> {
        let sessions = self.sessions.lock().await;
        let mut streams = HashMap::new();

        for session in sessions.values() {
            if let Some(device) = &session.placed_on {
                if session.cancel.is_some() && session.plan.spec.uses_hardware() {
                    *streams.entry(device.id.clone()).or_insert(0) += 1;
                }
            }
        }

        streams
    }

    /// Every device, with what it was found to do, what it carries and how busy it is.
    pub async fn device_reports(&self) -> Vec<DeviceReport> {
        let devices = self.devices().await;
        let streams = self.streams_on().await;
        let readings = crate::devices::read_use(&devices).await;

        devices
            .into_iter()
            .map(|device| {
                let found = crate::capability::probed_device_capabilities(&device.id);

                DeviceReport {
                    probed: found.is_some(),
                    encoders: found.as_ref().map_or_else(Vec::new, |found| {
                        found
                            .encoders
                            .iter()
                            .filter(|encoder| encoder.accel != HardwareAccel::None)
                            .map(|encoder| encoder.encoder.clone())
                            .collect()
                    }),
                    capacity: found.map_or(0, |found| found.concurrent_renders),
                    streams: streams.get(&device.id).copied().unwrap_or(0),
                    busy_percent: readings
                        .iter()
                        .find(|(id, _)| *id == device.id)
                        .map(|(_, busy)| *busy),
                    device,
                }
            })
            .collect()
    }

    /// Who made the card a session runs on: the device it was placed on, or the configured node's
    /// card where it was not placed.
    async fn vendor_for(&self, placed_on: Option<&GraphicsDevice>, accel: HardwareAccel) -> Vendor {
        match placed_on {
            Some(device) => device.vendor,
            None => self.configured_vendor(accel).await,
        }
    }

    /// Who made the card on the configured node, as the backend asked for drives it, and nobody in
    /// particular where that is not known.
    ///
    /// The node may be configured by a link to it, such as one under `/dev/dri/by-path`, so it is
    /// matched on where it leads as well as on how it is written.
    pub async fn configured_vendor(&self, accel: HardwareAccel) -> Vendor {
        let configured = &self.config.device;
        let leads_to = tokio::fs::canonicalize(configured).await.ok();

        for device in self.devices().await {
            if !device.accels.contains(&accel) {
                continue;
            }

            let same = device.node == *configured
                || (leads_to.is_some()
                    && tokio::fs::canonicalize(&device.node).await.ok() == leads_to);

            if same {
                return device.vendor;
            }
        }

        Vendor::Other
    }

    /// Where a session about to start goes, and which of its chain's filters that device has:
    /// the placed device's own findings, or the configured device's where it was not placed.
    async fn place_with_filters(
        &self,
        spec: SessionSpec,
    ) -> (SessionSpec, Option<GraphicsDevice>, DeviceFilters) {
        let (mut spec, placed_on) = self.place(spec).await;

        if let Some((device, found)) = placed_on {
            let filters = crate::capability::filters_from(&found, spec.hardware_accel);

            spec.decoded_on = Some(device.node.clone());

            return (spec, Some(device), filters);
        }

        spec.decoded_on = Some(self.config.device.clone());

        let filters = crate::capability::device_filters_for(
            &self.config.ffmpeg,
            &self.config.device,
            spec.hardware_accel,
        )
        .await;

        (spec, None, filters)
    }

    /// Where a session about to start goes, where sessions are being spread across devices:
    /// the session as it will run there, and the device, or the session as it was asked for.
    async fn place(
        &self,
        spec: SessionSpec,
    ) -> (SessionSpec, Option<(GraphicsDevice, Capabilities)>) {
        let Some(placement) = self.placement() else {
            return (spec, None);
        };

        let streams = self.streams_on().await;
        let checked: Vec<(GraphicsDevice, Capabilities)> = self
            .devices()
            .await
            .into_iter()
            .filter_map(|device| {
                crate::capability::probed_device_capabilities(&device.id)
                    .map(|found| (device, found))
            })
            .collect();
        let candidates: Vec<Candidate<'_>> = checked
            .iter()
            .map(|(device, capabilities)| Candidate {
                device,
                capabilities,
                streams: streams.get(&device.id).copied().unwrap_or(0),
            })
            .collect();

        match crate::placement::choose(&spec, &placement, &candidates) {
            Choice::On {
                device,
                accel,
                encoder,
            } => {
                let found = checked
                    .iter()
                    .find(|(checked, _)| checked.id == device.id)
                    .map(|(_, found)| found.clone());
                let placed = crate::placement::on_device(&spec, accel, &encoder);

                (placed, found.map(|found| (device, found)))
            }
            Choice::Software => (spec.without_hardware(), None),
            Choice::Unchanged => (spec, None),
        }
    }

    /// Whether a session is being started right now, before it is in the
    /// registry: while where its film can be cut is still being worked out.
    pub async fn is_starting(&self) -> bool {
        !self.starting.lock().await.is_empty()
    }

    /// Whether somebody pressed play within the last `window`.
    ///
    /// The first segment is what a viewer waits for, and on a spinning disk a
    /// thumbnail render started at the same moment reads the same file from
    /// the other end of it. Work that can wait asks this first.
    #[must_use]
    pub fn is_starting_a_play(&self, window: Duration) -> bool {
        self.last_asked_to_start
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .is_some_and(|asked| asked.elapsed() < window)
    }

    /// The live channels being made into HLS.
    #[must_use]
    pub fn live(&self) -> &crate::live::LiveRegistry {
        &self.live
    }

    #[must_use]
    pub fn config(&self) -> &SessionConfig {
        &self.config
    }

    /// Starts a session, or joins the one already serving this treatment.
    ///
    /// Addressed by the plan rather than by where playback began, so everybody
    /// watching the same film at the same quality shares one directory and one
    /// transcode however differently they joined it. Where a viewer joins
    /// decides where the run starts, not which session they are in.
    ///
    /// # Errors
    ///
    /// Returns [`SessionError`] when the directory cannot be made or the
    /// source cannot be read well enough to say where its segments fall.
    pub async fn start(
        &self,
        spec: SessionSpec,
        device: Option<&str>,
    ) -> Result<Started, SessionError> {
        *self
            .last_asked_to_start
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner) = Some(Instant::now());

        let id = spec.plan_id();
        let deadline = Instant::now() + STARTING_TIMEOUT;

        loop {
            if let Some(joined) = self.join(&id, device).await {
                return Ok(joined);
            }

            {
                let mut starting = self.starting.lock().await;

                if starting.insert(id.clone()) || Instant::now() >= deadline {
                    break;
                }
            }

            tokio::time::sleep(SEGMENT_POLL).await;
        }

        let outcome = self.begin(&id, spec, device).await;

        self.starting.lock().await.remove(&id);

        outcome
    }

    /// Joins the session for a plan, if there is one.
    ///
    /// Counts the joiner as a holder, so the transcode outlives whichever of
    /// them stops first.
    async fn join(&self, id: &str, device: Option<&str>) -> Option<Started> {
        let mut sessions = self.sessions.lock().await;
        let existing = sessions.get_mut(id)?;

        existing.touch();
        existing.holders += 1;

        let is_another_viewer = is_another_viewer(&existing.devices, device);

        if let Some(device) = device {
            *existing.devices.entry(device.to_owned()).or_insert(0) += 1;
        }

        let directory = existing.directory.clone();
        let encodes_video = matches!(existing.spec.video, VideoAction::Encode { .. });
        let encoded_for_keyframes = existing.encoded_for_keyframes;
        let tone_maps = tone_maps(&existing.spec);
        let found = existing.reuse;
        let hardware = existing.placed_hardware();

        drop(sessions);

        if let Some(device) = device {
            record_device(&directory, device).await;
        }

        Some(Started {
            id: id.to_owned(),
            encodes_video,
            encoded_for_keyframes,
            tone_maps,
            reuse: if is_already_complete(&directory).await {
                Reuse::Whole
            } else if is_another_viewer {
                Reuse::Shared
            } else {
                found
            },
            hardware,
        })
    }

    /// Makes the session for a plan nothing is serving yet.
    async fn begin(
        &self,
        id: &str,
        spec: SessionSpec,
        device: Option<&str>,
    ) -> Result<Started, SessionError> {
        let id = id.to_owned();

        self.collect_idle().await;

        let directory = self.config.cache_root.join(&id);

        tokio::fs::create_dir_all(&directory)
            .await
            .map_err(SessionError::Directory)?;

        if let Some(device) = device {
            record_device(&directory, device).await;
        }

        let (spec, encoded_for_keyframes) = startable(&self.config, spec).await;
        let boundary_started = Instant::now();
        let boundaries = ensure_boundaries(
            &self.config.ffprobe,
            &self.config.artefact_root,
            &directory,
            &spec,
            self.config.keyframe_deadline,
        )
        .await;
        let boundary_elapsed = boundary_started.elapsed();

        if boundary_elapsed > Duration::from_millis(250) {
            tracing::info!(
                target: "session",
                session_id = %id,
                elapsed_ms = boundary_elapsed.as_millis(),
                "worked out segment boundaries"
            );
        }

        if boundaries.is_empty() {
            return Err(SessionError::Boundaries(spec.input_path.clone()));
        }

        let spec = deliverable(&self.config, spec, boundaries.can_copy).await;
        let (spec, placed_on, device_filters) = self.place_with_filters(spec).await;
        let vendor = self
            .vendor_for(placed_on.as_ref(), spec.hardware_accel)
            .await;

        let plan = TranscodePlan {
            spec: spec.clone(),
            output_directory: directory.to_string_lossy().into_owned(),
            device: placed_on
                .as_ref()
                .map_or_else(|| self.config.device.clone(), |device| device.node.clone()),
            vendor,
            device_filters,
            start_at: SegmentStart::default(),
            cut_seconds: boundaries.cut_seconds,
        };

        let is_complete = is_already_complete(&directory).await;

        let (resume, reuse) =
            plan_the_run(&directory, &spec, &boundaries.lengths, is_complete).await;

        let mut session = Session {
            id: id.clone(),
            directory,
            spec,
            plan,
            cancel: None,
            running_from: None,
            run: 0,
            last_touched: Instant::now(),
            reached: Arc::new(AtomicU64::new(0)),
            woken: Arc::new(Notify::new()),
            holders: 1,
            devices: device
                .map(|device| (device.to_owned(), 1))
                .into_iter()
                .collect(),
            reuse,
            groups: Arc::new(boundaries.grouping()),
            lengths: Arc::new(boundaries.lengths),
            seeks_forward: boundaries.seeks_forward,
            last_wanted: 0,
            failed_start: None,
            companion: None,
            variants: Vec::new(),
            ladder_root: None,
            placed_on,
            encoded_for_keyframes,
        };

        if is_complete {
            mark_used(&session.directory).await;
        } else {
            self.begin_run(&mut session, resume).await;
        }

        let encodes_video = matches!(session.spec.video, VideoAction::Encode { .. });
        let tone_maps = tone_maps(&session.spec);
        let hardware = session.placed_hardware();

        let mut sessions = self.sessions.lock().await;

        sessions.insert(id.clone(), session);

        Ok(Started {
            id,
            encodes_video,
            encoded_for_keyframes,
            tone_maps,
            reuse,
            hardware,
        })
    }

    /// Starts a run at a segment, stopping whatever was running before.
    ///
    /// A seek that lands outside what the transcode is about to produce is
    /// answered here: the run walking through the wrong part of the film is
    /// stopped and another is started at the segment asked for. Nothing
    /// already on disk is thrown away, so a viewer who seeks back into it
    /// waits for nothing at all.
    ///
    /// `false` means there is no such session.
    pub async fn restart_at(&self, id: &str, wanted: u64) -> bool {
        let mut sessions = self.sessions.lock().await;

        let Some(session) = sessions.get_mut(id) else {
            return false;
        };

        if session.running_from == Some(wanted) {
            return true;
        }

        if session
            .failed_start
            .is_some_and(|(from, at)| from == wanted && at.elapsed() < FAILED_START_BACKOFF)
        {
            return false;
        }

        session.stop();

        self.begin_run(session, wanted).await;

        true
    }

    /// Records a run starting in a session's directory, and hands back the run
    /// before it there, for the new run to wait on before it launches ffmpeg.
    ///
    /// The run keeps the sender until its ffmpeg and its predecessor's have
    /// both exited, so a run started after one that would not die still holds
    /// up the next.
    fn follow_the_last_writer(&self, id: &str) -> (Option<watch::Receiver<()>>, watch::Sender<()>) {
        let (gone, still_writing) = watch::channel(());
        let mut writers = self
            .writers
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);

        writers.retain(|_, writer| writer.has_changed().is_ok());

        (writers.insert(id.to_owned(), still_writing), gone)
    }

    /// Starts a run at a segment, recording it as the live one.
    async fn begin_run(&self, session: &mut Session, wanted: u64) {
        begin_run_inner(self, session, wanted).await;
    }

    /// Records that a run has ended, however it ended.
    ///
    /// Only if it is still the run the session holds. A restart, or a stop and
    /// a start of the same thing, has already replaced it, and the run being
    /// replaced must not clear the record of the one that replaced it. Matched
    /// on where the run began, an old run ending late cleared a new one that
    /// began at the same segment and dropped what stops it, which stopped it:
    /// the viewer who had just started was left waiting for a playlist that
    /// would never be written.
    ///
    /// A run that fell back to software leaves the session in software. Every
    /// later run, after a seek or a resume, would otherwise try the card again,
    /// fail again, and put the two encoders' segments in one directory.
    ///
    /// A run that reached the end of the film vouches for its last segment
    /// here, under the same lock a new run's start takes, so a run replaced as
    /// it finished never vouches for a segment its replacement has reopened.
    async fn run_ended(&self, id: &str, run: u64, ended: RunEnding) {
        let mut sessions = self.sessions.lock().await;

        if let Some(session) = sessions.get_mut(id) {
            if ended.fell_back {
                session.plan = TranscodePlan {
                    spec: session.plan.spec.without_hardware(),
                    device_filters: DeviceFilters::default(),
                    ..session.plan.clone()
                };
            }

            if session.run == run {
                if ended.failed {
                    session.failed_start = session.running_from.map(|from| (from, Instant::now()));
                }

                if ended.reached_end {
                    if let Err(error) =
                        tokio::fs::write(session.directory.join(ENDED_MARKER), b"ok").await
                    {
                        tracing::warn!(
                            target: "transcode",
                            session_id = %session.id,
                            %error,
                            "could not record that the run reached the end of the film"
                        );
                    }
                }

                session.running_from = None;
                session.cancel = None;
            }
        }
    }

    /// Where the running transcode is, and where every segment falls.
    ///
    /// One reading rather than four calls, because deciding what to do about a
    /// segment request needs all of it and the answers have to describe the
    /// same moment.
    pub async fn segment_view(&self, id: &str) -> Option<SegmentView> {
        let sessions = self.sessions.lock().await;
        let session = sessions.get(id)?;

        Some(SegmentView {
            directory: session.directory.clone(),
            segment_seconds: session.spec.segment_seconds,
            container: session.spec.container,
            lengths: Arc::clone(&session.lengths),
            groups: Arc::clone(&session.groups),
            running_from: session.running_from,
        })
    }

    /// Reports the directory of a session and marks it as used.
    ///
    /// Everything that session keeps is marked too: the other half of a film
    /// sent as picture and sound apart, and every rung of a ladder.
    #[must_use]
    pub async fn touch(&self, id: &str) -> Option<PathBuf> {
        let mut sessions = self.sessions.lock().await;
        let directory = sessions.get(id)?.directory.clone();

        for kept in kept_with(&sessions, id) {
            if let Some(session) = sessions.get_mut(&kept) {
                session.touch();
            }
        }

        Some(directory)
    }

    /// Ties the rungs of a ladder to the session it was started from, so that
    /// using any of them keeps all of them.
    pub async fn bind_ladder(&self, root: &str, variants: &[String]) {
        let mut sessions = self.sessions.lock().await;

        if let Some(session) = sessions.get_mut(root) {
            for variant in variants {
                if !session.variants.contains(variant) {
                    session.variants.push(variant.clone());
                }
            }
        }

        for variant in variants {
            if let Some(session) = sessions.get_mut(variant) {
                session.ladder_root = Some(root.to_owned());
            }
        }
    }

    /// The rungs of the ladder a session was started from.
    pub async fn variants_of(&self, id: &str) -> Vec<String> {
        self.sessions
            .lock()
            .await
            .get(id)
            .map(|session| session.variants.clone())
            .unwrap_or_default()
    }

    /// Pairs a session's picture with its sound, so that using either keeps both.
    pub async fn link(&self, video: &str, audio: &str) {
        let mut sessions = self.sessions.lock().await;

        if let Some(session) = sessions.get_mut(video) {
            session.companion = Some(audio.to_owned());
        }

        if let Some(session) = sessions.get_mut(audio) {
            session.companion = Some(video.to_owned());
        }
    }

    /// The other half of a session sent as picture and sound apart, if it is.
    pub async fn companion_of(&self, id: &str) -> Option<String> {
        self.sessions.lock().await.get(id)?.companion.clone()
    }

    /// Records which segment a viewer has just been given.
    ///
    /// This is how a transcode knows where the viewer has got to. It serves
    /// the segments itself, so nobody has to be told — the number is in the
    /// name of the file that was asked for.
    ///
    /// The highest ever asked for rather than the latest, because a viewer
    /// skipping backwards inside what is already encoded is not a reason to
    /// start encoding again.
    pub async fn reached(&self, id: &str, name: &str) {
        let Some(number) = segment_number(name) else {
            return;
        };

        self.wants(id, number).await;
    }

    /// Records which segment a viewer is asking for.
    ///
    /// Asking counts, not only being served. The throttle pauses a transcode
    /// that is further ahead than anyone is watching, and it reads this — so a
    /// viewer waiting for a segment beyond a paused run would wait for a
    /// process that only a served segment could restart, and only that segment
    /// could serve. Measured: a run restarted at segment 397 produced to 435,
    /// paused, and a request for 439 waited the full timeout and was refused.
    async fn wants(&self, id: &str, number: u64) {
        let mut sessions = self.sessions.lock().await;

        if let Some(session) = sessions.get_mut(id) {
            session.reached.fetch_max(number, Ordering::Relaxed);
            session.last_wanted = number;
            session.woken.notify_one();
        }
    }

    /// Whether this request is the one the transcode is being steered by.
    ///
    /// The most recent asker steers. Anything earlier waits for what it can
    /// get and gives up if it cannot, rather than pulling the run back to
    /// itself and starting the fight again.
    async fn steers(&self, id: &str, wanted: u64) -> bool {
        let sessions = self.sessions.lock().await;

        sessions
            .get(id)
            .is_some_and(|session| session.last_wanted == wanted)
    }

    /// Records a player's heartbeat: alive, and playing or paused.
    ///
    /// `false` means no such session — the caller should stop sending
    /// heartbeats for an id the server no longer recognises.
    pub async fn heartbeat(&self, id: &str, is_playing: bool) -> bool {
        let mut sessions = self.sessions.lock().await;

        let Some(session) = sessions.get_mut(id) else {
            return false;
        };

        session.heartbeat(is_playing);

        for kept in kept_with(&sessions, id) {
            if let Some(other) = sessions.get_mut(&kept) {
                other.heartbeat(is_playing);
            }
        }

        true
    }

    /// Lets go of a session, stopping the transcode when the last viewer does.
    ///
    /// Everybody watching the same film shares one session, so stopping it
    /// unconditionally is one viewer closing a tab and taking the transcode
    /// away from everyone else — demonstrated against the running service,
    /// where the second viewer's manifest went missing the moment the first
    /// stopped.
    ///
    /// The segments stay on disk either way. What ends is the process writing
    /// more of them.
    ///
    /// The count follows the same attribution the device map does, by
    /// [`releases_a_hold`]. Lowered by every stop whatever it named, it would
    /// leave the guard on the map deciding nothing: repeating a stop that
    /// belonged to nobody would reach zero holders and take the transcode from
    /// the viewers still watching it.
    pub async fn stop(&self, id: &str, device: Option<&str>) -> bool {
        let mut sessions = self.sessions.lock().await;

        let Some(session) = sessions.get_mut(id) else {
            return false;
        };

        let releases = releases_a_hold(&session.devices, device);

        release_device(&mut session.devices, device);

        if releases {
            session.holders = session.holders.saturating_sub(1);
        }

        if session.holders == 0 {
            if let Some(mut last) = sessions.remove(id) {
                last.stop();
            }
        }

        true
    }

    /// Waits until a segment can be served, producing it if nothing will.
    ///
    /// The whole of the delivery model is here: a segment already written is
    /// served at once, one the transcode is coming to is waited for, and one
    /// nothing is going to reach starts a run where the viewer is, a segment
    /// early where nothing is written there ([`run_start_for`]).
    ///
    /// `false` means the wait ran out, which is a transcode that has stopped
    /// making progress rather than a segment that does not exist.
    pub async fn await_segment(&self, id: &str, wanted: u64, timeout: Duration) -> bool {
        let deadline = Instant::now() + timeout;

        self.wants(id, wanted).await;

        loop {
            let Some(view) = self.segment_view(id).await else {
                return false;
            };

            let is_complete = is_already_complete(&view.directory).await;
            let run = view.run().await;
            let is_last = usize::try_from(wanted).is_ok_and(|index| index + 1 == view.segments());
            let is_ready = is_segment_ready(
                &view.directory,
                wanted,
                is_complete,
                run,
                view.container,
                is_last,
            )
            .await;

            match resolve_segment(is_ready, run, wanted, view.segment_seconds) {
                SegmentPlan::Serve => return true,
                SegmentPlan::StartAt(index) => {
                    let is_behind_on_disk = match index.checked_sub(1) {
                        Some(behind) => tokio::fs::try_exists(view.directory.join(
                            crate::playlist::segment_name(index_of(behind), view.container),
                        ))
                        .await
                        .unwrap_or(true),
                        None => true,
                    };

                    if self.steers(id, wanted).await
                        && !self
                            .restart_at(id, run_start_for(index, is_behind_on_disk))
                            .await
                    {
                        return false;
                    }
                }
                SegmentPlan::Wait => {}
            }

            if Instant::now() >= deadline {
                return false;
            }

            tokio::time::sleep(SEGMENT_POLL).await;
        }
    }

    /// Whether a session is being held, without marking it as used.
    pub async fn holds(&self, id: &str) -> bool {
        self.sessions.lock().await.contains_key(id)
    }

    /// Offers a rung of a session's ladder without starting it, and says the
    /// address it will have once a player asks for it.
    pub async fn defer(&self, root: &str, spec: SessionSpec) -> String {
        let id = spec.plan_id();

        self.deferred
            .lock()
            .await
            .insert(id.clone(), (root.to_owned(), spec));

        id
    }

    /// The session a rung was offered beside and what starts it, where it was
    /// offered without being started.
    pub async fn deferred(&self, id: &str) -> Option<(String, SessionSpec)> {
        self.deferred.lock().await.get(id).cloned()
    }

    /// The addresses of the rungs offered beside a session and not started.
    pub async fn deferred_of(&self, root: &str) -> Vec<String> {
        self.deferred
            .lock()
            .await
            .iter()
            .filter(|(_, (offered_beside, _))| offered_beside == root)
            .map(|(id, _)| id.clone())
            .collect()
    }

    /// Forgets the rungs offered beside a session, once it has gone.
    pub async fn forget_deferred_of(&self, root: &str) {
        self.deferred
            .lock()
            .await
            .retain(|_, (offered_beside, _)| offered_beside != root);
    }

    /// Waits for the turn to pick a session up again after a restart, which is
    /// one at a time.
    pub async fn turn_to_revive(&self) -> tokio::sync::MutexGuard<'_, ()> {
        self.reviving.lock().await
    }

    /// How many sessions are currently tracked.
    pub async fn len(&self) -> usize {
        self.sessions.lock().await.len()
    }

    /// Whether no sessions are tracked.
    pub async fn is_empty(&self) -> bool {
        self.len().await == 0
    }

    /// Stops sessions nothing has asked about for longer than the timeout.
    ///
    /// A browser tab closed mid-playback sends no notification, so idle
    /// collection is the backstop that keeps a closed tab from holding a
    /// transcode open indefinitely.
    pub async fn collect_idle(&self) -> usize {
        let timeout = self.config.idle_timeout;
        let mut sessions = self.sessions.lock().await;

        let stale: Vec<String> = sessions
            .iter()
            .filter(|(_, session)| session.idle_for() > timeout)
            .map(|(id, _)| id.clone())
            .collect();

        for id in &stale {
            if let Some(mut session) = sessions.remove(id) {
                session.stop();
            }
        }

        stale.len()
    }

    /// The ids of every session that exists right now.
    ///
    /// A session id is also the name of its directory, so this is what a sweep
    /// needs to know which directories are being watched. Read from the
    /// registry rather than from the disk, because only the registry can tell
    /// a finished transcode somebody is playing from one nobody has opened in
    /// a week.
    pub async fn live_ids(&self) -> std::collections::HashSet<String> {
        self.sessions.lock().await.keys().cloned().collect()
    }

    /// Stops every session and every live channel.
    pub async fn stop_all(&self) {
        {
            let mut sessions = self.sessions.lock().await;

            for session in sessions.values_mut() {
                session.stop();
            }

            sessions.clear();
        }

        self.live().stop_all().await;
    }
}

/// What deciding about a segment request needs to know.
#[derive(Debug)]
pub struct SegmentView {
    directory: PathBuf,
    segment_seconds: u32,
    container: SegmentContainer,
    lengths: Arc<Vec<f64>>,
    groups: Arc<Vec<u32>>,
    running_from: Option<u64>,
}

impl SegmentView {
    /// How many segments the film has.
    #[must_use]
    pub fn segments(&self) -> usize {
        self.lengths.len()
    }

    /// What the muxer calls its own segment at this index.
    #[must_use]
    pub fn segment_name(&self, index: u64) -> String {
        crate::playlist::segment_name(index_of(index), self.container)
    }

    /// Which of the muxer's segments the playlist's `offered` one is made of.
    ///
    /// Both ends inclusive, and the same number twice where a segment stands
    /// on its own — which is almost all of them.
    #[must_use]
    pub fn span_of(&self, offered: u64) -> Option<(u64, u64)> {
        crate::keyframes::group_span(&self.groups, usize::try_from(offered).ok()?)
    }

    /// Where the live run is, if one is running.
    async fn run(&self) -> Option<RunPosition> {
        let from = self.running_from?;

        Some(RunPosition {
            from,
            head: head_of_run(&self.directory).await,
        })
    }
}

/// Numbers every run this process starts, from one, so that a run that has
/// ended can tell whether it is still the one its session holds. Nought is no
/// run at all.
static RUNS: AtomicU64 = AtomicU64::new(1);

/// Starts a run at a segment and records that it is the live one.
///
/// The run's own playlist is removed first. It is how far the transcode has
/// got, and one left behind by the run being replaced would say the new one
/// had already reached somewhere it has not started.
///
/// The registry is told when the run ends, whether it finished the film or
/// died on its own. Without that a session goes on believing a transcode is
/// coming: every request for a segment the dead run never wrote waits the
/// full timeout and is then refused, which a viewer sees as the stream
/// stopping for good after a scrub. Measured in a scrubbing session — twenty
/// one runs, and segment 237 waited 30 seconds for a run that had already
/// exited.
#[allow(
    clippy::used_underscore_items,
    reason = "the free function is the body of the method beside it"
)]
async fn begin_run_inner(registry: &SessionRegistry, session: &mut Session, wanted: u64) {
    let (before, gone) = registry.follow_the_last_writer(&session.id);

    let start_at = SegmentStart {
        index: u32::try_from(wanted).unwrap_or(u32::MAX),
        seconds: if session.plan.spec.starts_where_sought() {
            crate::keyframes::start_of(&session.lengths, index_of(wanted))
        } else {
            crate::keyframes::seek_into(&session.lengths, index_of(wanted), session.seeks_forward)
        },
    };

    clear_for_a_run(&session.directory, wanted, session.plan.spec.container).await;
    let _ = tokio::fs::remove_file(session.directory.join(RUN_PLAYLIST_NAME))
        .await
        .inspect_err(|error| {
            tracing::debug!(
                target: "session",
                session_id = %session.id,
                %error,
                "no previous run playlist to remove"
            );
        });

    let plan = TranscodePlan {
        start_at,
        ..session.plan.clone()
    };

    let (cancel_tx, mut cancel_rx) = oneshot::channel();
    let supervised = plan.clone();
    let config = registry.config.clone();
    let watched = Arc::clone(&session.reached);
    let woken = Arc::clone(&session.woken);
    let ending = registry.clone();
    let id = session.id.clone();
    let run = RUNS.fetch_add(1, Ordering::Relaxed);
    let segments = session.lengths.len();
    let directory = session.directory.clone();
    let container = session.plan.spec.container;

    session.reached.store(wanted, Ordering::Relaxed);

    tokio::spawn(async move {
        let ended = tokio::select! {
            biased;

            _ = &mut cancel_rx => RunEnding::default(),

            () = outlive(before.clone(), &id) => {
                clear_for_a_run(&directory, wanted, container).await;
                let _ = tokio::fs::remove_file(directory.join(RUN_PLAYLIST_NAME)).await;

                supervise(config, supervised, segments, cancel_rx, watched, woken).await
            }
        };

        if let Some(mut before) = before {
            let _ = before.changed().await;
        }

        drop(gone);

        ending.run_ended(&id, run, ended).await;
    });

    session.plan = plan;
    session.cancel = Some(cancel_tx);
    session.running_from = Some(wanted);
    session.run = run;
}

/// Waits for the run before this one in a directory to have exited, for as
/// long as is reasonable.
///
/// Bounded, since an ffmpeg stuck in the kernel can outlive any signal, and a
/// viewer would otherwise wait for it for good. A run that is not out in time
/// is logged and this one starts beside it.
async fn outlive(before: Option<watch::Receiver<()>>, id: &str) {
    let Some(mut before) = before else {
        return;
    };

    if tokio::time::timeout(STOPPED_RUN_EXITS_WITHIN, before.changed())
        .await
        .is_err()
    {
        tracing::warn!(
            target: "session",
            session_id = %id,
            "a stopped run had still not exited after {}s, starting the next beside it",
            STOPPED_RUN_EXITS_WITHIN.as_secs()
        );
    }
}

/// Runs one ffmpeg attempt to completion, or until cancelled.
async fn run_attempt(
    ffmpeg: &str,
    plan: &TranscodePlan,
    cancel: &mut oneshot::Receiver<()>,
    reached: &Arc<AtomicU64>,
    woken: &Arc<Notify>,
) -> ExitClass {
    let Ok(child) = spawn_ffmpeg(ffmpeg, plan) else {
        return ExitClass::InputError;
    };

    let pid = child.id();
    let directory = PathBuf::from(&plan.output_directory);
    let segment_seconds = plan.spec.segment_seconds;
    let started_at = u64::from(plan.start_at.index);

    let waiting = child.wait_with_output();
    tokio::pin!(waiting);

    let mut ticker = tokio::time::interval(THROTTLE_INTERVAL);
    let mut paused = false;

    let outcome = loop {
        tokio::select! {
            biased;

            _ = &mut *cancel => {
                end_at_once(pid);
                paused = false;

                let _ = (&mut waiting).await;

                break ExitClass::Cancelled;
            }

            () = woken.notified() => {
                follow_the_viewer(
                    pid,
                    &directory,
                    started_at,
                    segment_seconds,
                    reached,
                    &mut paused,
                )
                .await;
            }

            _ = ticker.tick() => {
                follow_the_viewer(
                    pid,
                    &directory,
                    started_at,
                    segment_seconds,
                    reached,
                    &mut paused,
                )
                .await;
            }

            finished = &mut waiting => break match finished {
            Err(_) => ExitClass::InputError,
            Ok(output) => {
                let stderr = String::from_utf8_lossy(&output.stderr);
                let class = classify_exit(output.status.code(), &stderr);

                if !matches!(class, ExitClass::Completed | ExitClass::Cancelled) {
                    tracing::error!(
                        target: "transcode",
                        session_id = %plan.spec.session_id(),
                        "failed ({class:?}{}) for {}:\n{}",
                        describe_signal(output.status),
                        plan.spec.input_path,
                        tail_of(&stderr, FFMPEG_LINES)
                    );
                }

                class
            }
        },
        }
    };

    release_if_paused(pid, paused);

    outcome
}

/// Pauses or resumes the run to match how far ahead of the viewer it has got.
///
/// Called both on the throttle's own tick and the moment a request tells the
/// session where a viewer is. The tick alone meant a viewer arriving at the
/// edge of a paused transcode waited up to `THROTTLE_INTERVAL` for it to
/// notice, which is long enough to empty a small buffer.
async fn follow_the_viewer(
    pid: Option<u32>,
    directory: &Path,
    started_at: u64,
    segment_seconds: u32,
    reached: &Arc<AtomicU64>,
    paused: &mut bool,
) {
    let Some(pid) = pid else {
        return;
    };

    let head = head_of_run(directory).await.unwrap_or(started_at);
    let wanted = is_too_far_ahead(head, reached.load(Ordering::Relaxed), segment_seconds);

    if wanted != *paused {
        set_paused(pid, wanted);
        *paused = wanted;
    }
}

/// Lets a paused transcode run again before it is taken away.
///
/// Not what makes cancellation work — a stopped process can still be killed.
/// It is here so that nothing afterwards can leave ffmpeg stopped for good,
/// holding its output directory and its place in the film with nobody left to
/// resume it.
fn release_if_paused(pid: Option<u32>, paused: bool) {
    if !paused {
        return;
    }

    if let Some(pid) = pid {
        set_paused(pid, false);
    }
}

/// Names the signal that killed a process, for the log.
///
/// Empty for an ordinary exit, so the caller can always interpolate it. The
/// number rather than a name: `libc` is not a dependency here, and an operator
/// reading "signal 6" can look it up, where a wrong name would mislead.
#[cfg(unix)]
fn describe_signal(status: std::process::ExitStatus) -> String {
    use std::os::unix::process::ExitStatusExt as _;

    match status.signal() {
        Some(signal) => format!(", killed by signal {signal}"),
        None => String::new(),
    }
}

#[cfg(not(unix))]
fn describe_signal(_status: std::process::ExitStatus) -> String {
    String::new()
}

/// Whether a failed attempt is worth trying again without hardware.
///
/// Any hardware encode that did not finish is retried in software, whatever
/// the error said. Matching the error against phrases in ffmpeg's output would
/// read a failure phrased any other way as a bad file and never retry it — an
/// encoder rejecting a source's caption SEI would kill the stream outright, and
/// the viewer would be told their browser cannot play it.
///
/// A retry that turns out to be pointless costs one attempt. A retry that
/// should have happened costs the stream, so the doubt is spent on trying.
///
/// A cancelled attempt is nobody asking any more, so it stops.
#[must_use]
pub fn should_retry_in_software(outcome: ExitClass, uses_hardware: bool) -> bool {
    uses_hardware && !matches!(outcome, ExitClass::Completed | ExitClass::Cancelled)
}

/// How far ahead of the viewer a transcode is allowed to get.
///
/// Past this it is paused until they catch up. Sixty seconds is Jellyfin's
/// floor and is chosen for the same reason: far enough that a viewer skipping
/// about inside what is already encoded never waits, close enough that a
/// session abandoned mid-film has done a minute of work rather than an hour of
/// it.
const THROTTLE_AHEAD_SECONDS: u64 = 60;

/// How often the gap is measured.
///
/// Cheap — one small file and a signal — so this can be frequent enough that
/// resuming feels immediate when a viewer reaches the end of what has been
/// encoded.
const THROTTLE_INTERVAL: Duration = Duration::from_secs(2);

/// How long to wait for another viewer's start of the same plan.
///
/// Long enough to cover reading a large film's keyframes, which is the slow
/// part of starting and is paid once per plan. Past it the wait is treated as
/// a start that will never finish rather than one still working.
const STARTING_TIMEOUT: Duration = Duration::from_secs(60);

/// How often a segment that is not ready yet is looked at again.
///
/// Short enough that a viewer waiting on the transcode is not made to wait
/// noticeably longer than it takes, and long enough that a hundred of them
/// waiting is not a hundred directory reads a second.
const SEGMENT_POLL: Duration = Duration::from_millis(100);

/// The segment number out of a name ffmpeg wrote.
///
/// Names come from `-hls_segment_filename segment%05d.m4s`, so the digits are
/// the segment's position in the film. Anything else — the playlist, the
/// initialisation segment — is not a position and returns nothing.
#[must_use]
pub fn segment_number(name: &str) -> Option<u64> {
    let digits: String = name
        .strip_prefix("segment")?
        .chars()
        .take_while(char::is_ascii_digit)
        .collect();

    digits.parse().ok()
}

/// Stops or restarts a transcode that is too far ahead of the viewer.
///
/// A paused process is not a stopped one: it holds its place, its open files
/// and its position in the film, and carries on the moment it is told to. That
/// is the whole point — the alternative to pausing is either doing work nobody
/// asked for or throwing away the work already done.
///
/// `SIGSTOP` rather than writing to ffmpeg's stdin, which is how Jellyfin does
/// it: Valence passes `-nostdin`, and a signal needs nothing of the process it is
/// aimed at.
fn set_paused(pid: u32, paused: bool) {
    use sysinfo::{Pid, ProcessesToUpdate, Signal, System};

    let mut system = System::new();
    let pid = Pid::from_u32(pid);

    system.refresh_processes(ProcessesToUpdate::Some(&[pid]), true);

    if let Some(process) = system.process(pid) {
        process.kill_with(if paused {
            Signal::Stop
        } else {
            Signal::Continue
        });
    }
}

/// Kills a run's ffmpeg, paused or not, so the run can wait for it to exit.
///
/// Dropping the process would kill it too, but without waiting: the run
/// would end, and the next one start, while the old ffmpeg was still writing.
fn end_at_once(pid: Option<u32>) {
    use sysinfo::{Pid, ProcessesToUpdate, Signal, System};

    let Some(pid) = pid else {
        return;
    };

    let mut system = System::new();
    let pid = Pid::from_u32(pid);

    system.refresh_processes(ProcessesToUpdate::Some(&[pid]), true);

    if let Some(process) = system.process(pid) {
        process.kill_with(Signal::Kill);
    }
}

/// Whether a transcode should be paused, given where it and the viewer are.
///
/// Both are segment numbers in the film's own numbering and converted here, so
/// the decision is about seconds of film rather than a count of files whose
/// length depends on how the session was configured.
#[must_use]
pub fn is_too_far_ahead(head: u64, reached: u64, segment_seconds: u32) -> bool {
    let ahead = head.saturating_sub(reached) * u64::from(segment_seconds.max(1));

    ahead > THROTTLE_AHEAD_SECONDS
}

/// How long a run being started waits for a stopped one to exit.
const STOPPED_RUN_EXITS_WITHIN: Duration = Duration::from_secs(5);

/// How long a start that failed is refused before it may be tried again.
const FAILED_START_BACKOFF: Duration = Duration::from_secs(10);

/// How a run ended, as far as what comes after it cares.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct RunEnding {
    /// It stopped without finishing the film, and not because it was asked to.
    pub failed: bool,
    /// It reached the end of the film and exited cleanly, so the last segment
    /// it wrote is whole.
    pub reached_end: bool,
    /// Its hardware encoder failed and it carried on in software.
    pub fell_back: bool,
}

/// Whether every segment a playlist names is in a directory.
async fn every_segment_is_there(
    directory: &Path,
    segments: usize,
    container: SegmentContainer,
) -> bool {
    for index in 0..segments {
        let name = crate::playlist::segment_name(index, container);

        if !tokio::fs::try_exists(directory.join(name))
            .await
            .unwrap_or(false)
        {
            return false;
        }
    }

    true
}

/// Clears what a run about to start at a segment must not find there: the mark
/// that a run reached the end, which only the new run may write again, and the
/// segment it starts at, which only the new run may make again.
async fn clear_for_a_run(directory: &Path, wanted: u64, container: SegmentContainer) {
    let _ = tokio::fs::remove_file(directory.join(ENDED_MARKER)).await;
    let _ = tokio::fs::remove_file(
        directory.join(crate::playlist::segment_name(index_of(wanted), container)),
    )
    .await;
}

/// Whether a run that finished made the file of the segment it was started for.
///
/// ffmpeg opens that file before it has anything to put in it, so one that
/// did not was given nothing it could begin from at all. The file is removed
/// as the run starts, so one an earlier run left there never answers for it. Started again it
/// exits again at once, and a session taking that as a clean finish would
/// start it again every time it looked. Counted as a failed start, it is
/// refused for a while instead.
async fn wrote_its_start(directory: &Path, plan: &TranscodePlan) -> bool {
    let name = crate::playlist::segment_name(
        index_of(u64::from(plan.start_at.index)),
        plan.spec.container,
    );

    tokio::fs::try_exists(directory.join(name))
        .await
        .unwrap_or(false)
}

/// Supervises a transcode from start to finish.
///
/// A hardware encoder that fails is retried once in software. A busy or broken
/// GPU should mean a slower film, not a dead player.
///
/// A run that reaches the end of the film has finished the directory only if
/// every segment is in it. One started part way in, by a seek or a resume,
/// leaves the segments before it unmade, and marking that directory complete
/// told every later viewer there was nothing left to encode and every later
/// run that its half-written segments were whole.
async fn supervise(
    config: SessionConfig,
    plan: TranscodePlan,
    segments: usize,
    mut cancel: oneshot::Receiver<()>,
    reached: Arc<AtomicU64>,
    woken: Arc<Notify>,
) -> RunEnding {
    let directory = PathBuf::from(&plan.output_directory);
    let mut attempt = plan;
    let mut fell_back = false;

    for _ in 0..2 {
        let outcome = run_attempt(&config.ffmpeg, &attempt, &mut cancel, &reached, &woken).await;

        if outcome == ExitClass::Completed {
            if !wrote_its_start(&directory, &attempt).await {
                tracing::warn!(
                    target: "transcode",
                    session_id = %attempt.spec.session_id(),
                    "a run from segment {} of {} finished without writing it",
                    attempt.start_at.index,
                    attempt.spec.input_path
                );

                return RunEnding {
                    reached_end: false,
                    failed: true,
                    fell_back,
                };
            }

            if !every_segment_is_there(&directory, segments, attempt.spec.container).await {
                return RunEnding {
                    failed: false,
                    reached_end: true,
                    fell_back,
                };
            }

            if let Err(error) = tokio::fs::write(directory.join(COMPLETE_MARKER), b"ok").await {
                tracing::warn!(
                    target: "transcode",
                    session_id = %attempt.spec.session_id(),
                    %error,
                    "could not mark the transcode complete"
                );
            }

            return RunEnding {
                failed: false,
                reached_end: true,
                fell_back,
            };
        }

        if !should_retry_in_software(outcome, attempt.spec.uses_hardware()) {
            return RunEnding {
                reached_end: false,
                failed: outcome != ExitClass::Cancelled,
                fell_back,
            };
        }

        tracing::warn!(
            target: "transcode",
            session_id = %attempt.spec.session_id(),
            "hardware encode of {} failed ({outcome:?}), retrying in software",
            attempt.spec.input_path
        );

        attempt = TranscodePlan {
            spec: attempt.spec.without_hardware(),
            output_directory: attempt.output_directory,
            device: attempt.device,
            vendor: attempt.vendor,
            device_filters: DeviceFilters::default(),
            start_at: attempt.start_at,
            cut_seconds: attempt.cut_seconds,
        };
        fell_back = true;
    }

    RunEnding {
        reached_end: false,
        failed: true,
        fell_back,
    }
}

fn spawn_ffmpeg(ffmpeg: &str, plan: &TranscodePlan) -> Result<tokio::process::Child, SessionError> {
    let arguments = plan.to_ffmpeg_args();

    tracing::info!(
        target: "transcode",
        session_id = %plan.spec.session_id(),
        "{} -> {}\n  ffmpeg {}",
        plan.spec.input_path,
        plan.output_directory,
        arguments.join(" ")
    );

    let child = Command::new(ffmpeg)
        .args(arguments)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(SessionError::Spawn)?;

    Ok(child)
}

/// Waits for a run to prove that it started.
///
/// The playlist Valence serves is written before any transcoding happens, so
/// waiting for that would prove nothing: it is there whether ffmpeg works or
/// not. ffmpeg's own playlist is the evidence, and a session that never
/// produces one is a session whose viewer should be told rather than left
/// polling a manifest whose segments will never arrive.
///
/// A directory that already holds the finished film has nothing to run, and is
/// ready by definition.
#[must_use]
pub async fn await_run(directory: &Path, timeout: Duration) -> bool {
    let deadline = Instant::now() + timeout;

    loop {
        for name in [RUN_PLAYLIST_NAME, COMPLETE_MARKER] {
            if tokio::fs::try_exists(directory.join(name))
                .await
                .unwrap_or(false)
            {
                return true;
            }
        }

        if Instant::now() >= deadline {
            return false;
        }

        tokio::time::sleep(Duration::from_millis(50)).await;
    }
}

#[cfg(test)]
mod tests {
    use super::{
        classify_exit, classify_reuse, encode_instead, every_segment_is_there, is_another_viewer,
        is_segment_ready, kept_with, release_device, releases_a_hold, resolve_segment, resume_from,
        run_has_closed, run_is_writing, should_retry_in_software, ExitClass, Reuse, RunEnding,
        RunPosition, SegmentPlan, Session, SessionConfig, SessionRegistry, COMPLETE_MARKER,
        ENDED_MARKER,
    };
    use crate::boundaries::{Boundaries, LAYOUT, LENGTHS_NAME};
    use crate::capability::Capabilities;
    use crate::media::{Container, MediaProbe};
    use crate::transcode_plan::{
        AudioAction, HardwareAccel, SegmentContainer, SessionSpec, SubtitleAction, Track,
        VideoAction,
    };
    use crate::transcode_plan::{DeviceFilters, SegmentStart, TranscodePlan};
    use std::collections::HashMap;
    use std::sync::atomic::AtomicU64;
    use std::sync::Arc;
    use std::time::Instant;
    use tokio::sync::{oneshot, Notify};

    fn run(from: u64, head: Option<u64>) -> RunPosition {
        RunPosition { from, head }
    }

    fn copying(fallback_bitrate_kbps: Option<u32>) -> SessionSpec {
        SessionSpec {
            input_path: "/media/film.mkv".to_owned(),
            start_seconds: 0,
            segment_seconds: 2,
            hardware_accel: HardwareAccel::None,
            video: VideoAction::Copy,
            audio: AudioAction::Copy,
            audio_stream_index: None,
            subtitles: SubtitleAction::None,
            source_size: Some((1920, 800)),
            container: SegmentContainer::Fmp4,
            source_video_codec: Some("hevc".to_owned()),
            source_pixel_format: None,
            decoded_on: None,
            fallback_bitrate_kbps,
            track: Track::Both,
            source_range: None,
            source_range_base: None,
            needs_idr_keyframes: false,
        }
    }

    fn probed_at(bitrate_kbps: u32) -> MediaProbe {
        MediaProbe {
            container: Container::Mkv,
            duration_seconds: 7404.0,
            bitrate_kbps: Some(bitrate_kbps),
            video: None,
            audio_streams: Vec::new(),
            subtitle_streams: Vec::new(),
            chapters: Vec::new(),
            can_copy_segments: Some(false),
        }
    }

    fn encode_ceiling(spec: &SessionSpec) -> Option<u32> {
        match &spec.video {
            VideoAction::Encode {
                max_bitrate_kbps, ..
            } => Some(*max_bitrate_kbps),
            VideoAction::Copy => None,
        }
    }

    /// An HEVC film encoded as H.264 at its own bitrate has about three fifths of the bits it
    /// needs, so the server's figure for the encode is used where it sent one.
    #[test]
    fn encodes_a_film_that_cannot_be_copied_at_the_servers_figure() {
        let spec = encode_instead(
            copying(Some(8_068)),
            &probed_at(4_841),
            &Capabilities::default(),
        );

        assert_eq!(encode_ceiling(&spec), Some(8_068));
    }

    /// A server that does not send a figure gets what it always did.
    #[test]
    fn encodes_at_the_sources_own_bitrate_where_the_server_sent_no_figure() {
        let spec = encode_instead(copying(None), &probed_at(4_841), &Capabilities::default());

        assert_eq!(encode_ceiling(&spec), Some(4_841));
    }

    /// The muxer has named it, so it is whole and need not be waited on.
    #[test]
    fn takes_the_muxers_word_that_a_segment_is_closed() {
        assert!(run_has_closed(Some(run(0, Some(9))), 9));
        assert!(run_has_closed(Some(run(0, Some(9))), 4));
    }

    /// The segment the run is writing right now is not named yet.
    #[test]
    fn does_not_take_the_segment_still_being_written() {
        assert!(!run_has_closed(Some(run(0, Some(9))), 10));
    }

    /// A run that has written nothing has said nothing.
    #[test]
    fn takes_no_word_from_a_run_that_has_written_nothing() {
        assert!(!run_has_closed(Some(run(300, None)), 300));
    }

    /// A run's playlist names what that run wrote, and nothing before it.
    ///
    /// A run restarted at 300 says nothing about segment 12, which some earlier
    /// run left on disk — its own playlist was deleted when this one started.
    #[test]
    fn takes_no_word_about_a_segment_an_earlier_run_left() {
        assert!(!run_has_closed(Some(run(300, Some(320))), 12));
    }

    /// Nothing is running, so nobody has said anything.
    #[test]
    fn takes_no_word_when_nothing_is_running() {
        assert!(!run_has_closed(None, 4));
    }

    /// The file after the last one named is the one ffmpeg has open.
    #[test]
    fn finds_the_segment_the_run_is_writing() {
        assert!(run_is_writing(Some(run(0, Some(9))), 10));
    }

    /// A run that has written nothing has the segment it began at open.
    #[test]
    fn finds_a_run_that_has_written_nothing_writing_where_it_began() {
        assert!(run_is_writing(Some(run(300, None)), 300));
    }

    /// Everything the run has already named is finished with.
    #[test]
    fn leaves_alone_what_the_run_has_already_closed() {
        assert!(!run_is_writing(Some(run(0, Some(9))), 9));
    }

    /// A segment before the run began is one an earlier run left, and this run
    /// will never touch it — which is the reuse the fallback exists to serve.
    #[test]
    fn leaves_alone_a_segment_from_before_the_run_began() {
        assert!(!run_is_writing(Some(run(300, Some(320))), 12));
    }

    /// A forward seek lands beyond the run, on files an earlier one left.
    /// Those are whole, and refusing them would throw the reuse away.
    #[test]
    fn leaves_alone_a_segment_the_run_has_not_reached() {
        assert!(!run_is_writing(Some(run(300, Some(320))), 400));
    }

    /// Nothing is running, so nothing is being written.
    #[test]
    fn writes_nothing_when_nothing_is_running() {
        assert!(!run_is_writing(None, 4));
    }

    /// A finished directory is the whole transcode, whatever else is beside it.
    #[test]
    fn reads_a_finished_directory_as_the_whole_transcode() {
        assert_eq!(classify_reuse(true, true), Reuse::Whole);
        assert_eq!(classify_reuse(true, false), Reuse::Whole);
    }

    /// A run that starts later than the viewer asked for skipped work.
    #[test]
    fn reads_a_resumed_run_as_part_of_a_transcode_reused() {
        assert_eq!(classify_reuse(false, true), Reuse::Partial);
    }

    /// A run starting where the viewer asked skipped nothing, whatever else is
    /// lying about the directory.
    #[test]
    fn reads_a_run_that_skipped_nothing_as_nothing_reused() {
        assert_eq!(classify_reuse(false, false), Reuse::None);
    }

    fn holding(devices: &[&str]) -> std::collections::HashMap<String, usize> {
        devices
            .iter()
            .map(|device| ((*device).to_owned(), 1))
            .collect()
    }

    /// The common path, and the one this exists for: a player asks for its
    /// stream twice as it opens it, and the second request is not a stranger.
    #[test]
    fn does_not_take_a_viewers_own_second_request_for_somebody_else() {
        assert!(!is_another_viewer(&holding(&["tab-1"]), Some("tab-1")));
    }

    /// A different tab, phone or television is genuinely sharing the transcode.
    #[test]
    fn takes_a_device_the_session_does_not_have_for_another_viewer() {
        assert!(is_another_viewer(&holding(&["tab-1"]), Some("tab-2")));
    }

    /// The second viewer asks twice as well, and by its second request it is
    /// in the map itself. Reading its own presence as "not new" told one
    /// person Shared and None about the same session.
    #[test]
    fn still_sees_another_viewer_once_the_joiner_is_holding_it_too() {
        assert!(is_another_viewer(
            &holding(&["tab-1", "tab-2"]),
            Some("tab-2")
        ));
    }

    /// Nobody is holding it, so there is nobody to share it with.
    #[test]
    fn finds_no_other_viewer_where_the_session_has_no_devices() {
        assert!(!is_another_viewer(&holding(&[]), Some("tab-1")));
    }

    /// A caller that names no device could be either, and inventing a viewer
    /// is the worse of the two mistakes.
    #[test]
    fn claims_no_other_viewer_for_a_request_that_names_no_device() {
        assert!(!is_another_viewer(&holding(&["tab-1"]), None));
    }

    /// A viewer who has stopped is not somebody the next one is sharing with.
    #[test]
    fn forgets_a_device_once_it_has_given_up_its_last_hold() {
        let mut devices = holding(&["tab-1"]);

        release_device(&mut devices, Some("tab-1"));

        assert!(!is_another_viewer(&devices, Some("tab-2")));
    }

    /// A player holds twice as it opens a stream, so one stop is not a viewer
    /// leaving — and somebody arriving is still sharing with them.
    #[test]
    fn keeps_a_device_that_still_holds_the_session_after_one_stop() {
        let mut devices = holding(&[]);

        devices.insert("tab-1".to_owned(), 2);
        release_device(&mut devices, Some("tab-1"));

        assert!(is_another_viewer(&devices, Some("tab-2")));
    }

    /// A stop that names nobody, or names somebody who was never here, must
    /// not take a hold away from whoever is.
    #[test]
    fn leaves_the_others_alone_for_a_stop_it_cannot_attribute() {
        let mut devices = holding(&["tab-1"]);

        release_device(&mut devices, None);
        release_device(&mut devices, Some("never-here"));

        assert!(is_another_viewer(&devices, Some("tab-2")));
    }

    /// One viewer leaving, which is the stop the count exists to follow.
    #[test]
    fn takes_a_hold_off_for_a_device_that_is_holding_the_session() {
        assert!(releases_a_hold(&holding(&["tab-1"]), Some("tab-1")));
    }

    /// Somebody naming a device that is not holding it is nobody leaving, so
    /// repeating it cannot count the holders down to none.
    #[test]
    fn takes_no_hold_off_for_a_device_that_never_held_it() {
        assert!(!releases_a_hold(&holding(&["tab-1"]), Some("tab-2")));
    }

    /// The stop that took the transcode from everyone: naming no device while
    /// somebody is holding it.
    #[test]
    fn takes_no_hold_off_for_a_stop_it_cannot_attribute() {
        assert!(!releases_a_hold(&holding(&["tab-1"]), None));
    }

    /// A session nothing named a device for still has to be stoppable, or it
    /// would be left to idle collection.
    #[test]
    fn takes_a_hold_off_for_a_session_tracking_no_devices() {
        assert!(releases_a_hold(&holding(&[]), None));
    }

    /// A directory as a finished transcode leaves it, so a session can be
    /// started over it without ffmpeg: the lengths are cached, which is what
    /// `ensure_boundaries` answers from, and the film is marked whole, which is
    /// what sends `begin` past starting a run at all.
    fn finished(name: &str) -> (std::path::PathBuf, SessionSpec) {
        let root = std::env::temp_dir().join(format!("valence-holders-{name}"));

        std::fs::remove_dir_all(&root).ok();

        let spec = SessionSpec {
            input_path: format!("/media/{name}.mkv"),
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
        };

        let directory = root.join(spec.plan_id());

        std::fs::create_dir_all(&directory).expect("the directory can be made");

        let boundaries = Boundaries {
            layout: LAYOUT,
            lengths: vec![4.0],
            cut_seconds: 4.0,
            seeks_forward: false,
            can_copy: true,
            groups: Vec::new(),
            provisional: false,
            cut_for_an_encode: None,
        };

        std::fs::write(
            directory.join(LENGTHS_NAME),
            serde_json::to_string(&boundaries).expect("the boundaries serialise"),
        )
        .expect("the lengths are written");

        std::fs::write(directory.join(COMPLETE_MARKER), b"ok").expect("the marker is written");

        (root, spec)
    }

    /// The bug this exists to stop, against the registry rather than the rule:
    /// repeating a stop that belongs to nobody counted the holders down to none
    /// and took the transcode away from the viewers who were still watching.
    #[tokio::test]
    async fn keeps_a_session_through_stops_that_belong_to_nobody() {
        let (root, spec) = finished("nobody");

        let registry = SessionRegistry::new(SessionConfig {
            cache_root: root.clone(),
            ..SessionConfig::default()
        });

        let id = spec.plan_id();

        registry
            .start(spec.clone(), Some("tab-1"))
            .await
            .expect("the first viewer starts it");
        registry
            .start(spec.clone(), Some("tab-2"))
            .await
            .expect("the second viewer joins it");

        assert!(registry.stop(&id, None).await);
        assert!(registry.stop(&id, None).await);
        assert!(registry.stop(&id, Some("never-here")).await);

        assert_eq!(
            registry.len().await,
            1,
            "nobody who was holding it let go, so nothing may end"
        );

        std::fs::remove_dir_all(&root).ok();
    }

    /// And the counting it must still do, or a transcode would outlive every
    /// viewer of it.
    #[tokio::test]
    async fn ends_a_session_once_every_device_holding_it_has_let_go() {
        let (root, spec) = finished("everyone");

        let registry = SessionRegistry::new(SessionConfig {
            cache_root: root.clone(),
            ..SessionConfig::default()
        });

        let id = spec.plan_id();

        registry
            .start(spec.clone(), Some("tab-1"))
            .await
            .expect("the first viewer starts it");
        registry
            .start(spec.clone(), Some("tab-2"))
            .await
            .expect("the second viewer joins it");

        assert!(registry.stop(&id, Some("tab-1")).await);
        assert_eq!(registry.len().await, 1, "one of two viewers has left");

        assert!(registry.stop(&id, Some("tab-2")).await);
        assert!(registry.is_empty().await, "both viewers have left");

        std::fs::remove_dir_all(&root).ok();
    }

    /// A segment that is whole is served, whatever the transcode is doing.
    #[test]
    fn serves_a_segment_that_is_ready() {
        assert_eq!(
            resolve_segment(true, Some(run(300, Some(302))), 0, 4),
            SegmentPlan::Serve
        );
    }

    /// Nothing is running, so nothing is going to write it.
    #[test]
    fn starts_a_run_when_none_is_running() {
        assert_eq!(
            resolve_segment(false, None, 42, 4),
            SegmentPlan::StartAt(42)
        );
    }

    /// The transcode is about to reach it, and waiting beats starting again.
    #[test]
    fn waits_for_a_transcode_that_is_coming_to_it() {
        assert_eq!(
            resolve_segment(false, Some(run(0, Some(9))), 10, 4),
            SegmentPlan::Wait
        );
    }

    /// A run that has written nothing yet is still on its way to its own
    /// first segment. Restarting it there would restart it forever.
    #[test]
    fn waits_for_a_run_that_has_not_written_anything_yet() {
        assert_eq!(
            resolve_segment(false, Some(run(300, None)), 300, 4),
            SegmentPlan::Wait
        );
    }

    /// Seeking back to something never produced: the run ahead will never
    /// come back for it.
    #[test]
    fn starts_a_run_behind_the_one_that_is_running() {
        assert_eq!(
            resolve_segment(false, Some(run(300, Some(320))), 12, 4),
            SegmentPlan::StartAt(12)
        );
    }

    /// Seeking forty minutes on: waiting would mean transcoding everything in
    /// between first.
    #[test]
    fn starts_a_run_where_a_viewer_has_seeked_to() {
        assert_eq!(
            resolve_segment(false, Some(run(0, Some(3))), 300, 4),
            SegmentPlan::StartAt(300)
        );
    }

    /// A run for a place nothing reaches begins a segment early, so the
    /// segment just behind it is the same run's rather than another start.
    #[test]
    fn starts_a_run_one_segment_before_where_it_was_asked() {
        assert_eq!(super::run_start_for(861, false), 860);
    }

    /// The segment behind is already written and may be on its way to
    /// somebody, so the run begins where it was asked and leaves it alone.
    #[test]
    fn starts_where_asked_when_the_segment_behind_is_written() {
        assert_eq!(super::run_start_for(861, true), 861);
    }

    /// The film's first segment has nothing behind it.
    #[test]
    fn starts_the_first_segment_where_asked() {
        assert_eq!(super::run_start_for(0, false), 0);
    }

    /// Asked for the segment just behind a run that began a segment early,
    /// the run is waited for rather than started over.
    #[test]
    fn waits_for_the_segment_behind_where_it_was_asked() {
        let from = super::run_start_for(861, false);

        assert_eq!(
            resolve_segment(false, Some(run(from, None)), 860, 2),
            SegmentPlan::Wait
        );
        assert_eq!(
            resolve_segment(false, Some(run(from, None)), 861, 2),
            SegmentPlan::Wait
        );
    }

    /// The line between waiting and starting again is seconds of film, so a
    /// long segment reaches it in fewer of them.
    #[test]
    fn measures_the_gap_in_seconds_of_film() {
        assert_eq!(
            resolve_segment(false, Some(run(0, Some(0))), 6, 4),
            SegmentPlan::Wait
        );
        assert_eq!(
            resolve_segment(false, Some(run(0, Some(0))), 7, 4),
            SegmentPlan::StartAt(7)
        );
    }

    /// The number in the name is the position in the film, and the head is
    /// read out of the playlist ffmpeg keeps as it goes.
    #[test]
    fn reads_the_head_of_a_run_out_of_its_playlist() {
        let playlist = concat!(
            "#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-MAP:URI=\"init.mp4\"\n",
            "#EXTINF:13.055000,\nsegment00300.m4s\n",
            "#EXTINF:10.427000,\nsegment00301.m4s\n"
        );

        let head = playlist.lines().filter_map(super::segment_number).max();

        assert_eq!(head, Some(301));
    }

    /// The number in the name is the viewer's place in the film.
    #[test]
    fn reads_the_segment_number_out_of_the_name() {
        assert_eq!(super::segment_number("segment00042.m4s"), Some(42));
        assert_eq!(super::segment_number("segment00000.m4s"), Some(0));
    }

    /// Everything else in the directory is not a position.
    #[test]
    fn ignores_names_that_are_not_segments() {
        assert_eq!(super::segment_number("index.m3u8"), None);
        assert_eq!(super::segment_number("init.mp4"), None);
        assert_eq!(super::segment_number(".complete"), None);
    }

    /// A minute ahead is the point, so a minute exactly is not too far.
    #[test]
    fn lets_a_transcode_stay_a_minute_ahead() {
        assert!(!super::is_too_far_ahead(15, 0, 4));
    }

    #[test]
    fn pauses_a_transcode_that_has_run_away() {
        assert!(super::is_too_far_ahead(900, 3, 4));
    }

    /// The gap is seconds of film, not a count of files.
    ///
    /// Ten segments ahead is forty seconds at four second segments and a
    /// hundred at ten, and only one of those is worth pausing for.
    #[test]
    fn measures_the_gap_in_seconds_rather_than_segments() {
        assert!(!super::is_too_far_ahead(10, 0, 4));
        assert!(super::is_too_far_ahead(10, 0, 10));
    }

    /// A viewer ahead of the encoder is not a reason to pause it.
    #[test]
    fn never_pauses_a_transcode_the_viewer_has_caught_up_with() {
        assert!(!super::is_too_far_ahead(3, 900, 4));
    }

    #[test]
    fn a_clean_exit_is_completion() {
        assert_eq!(classify_exit(Some(0), ""), ExitClass::Completed);
    }

    /// A signal death is a crash, and a crash is worth another go.
    ///
    /// This asserted `Cancelled` for as long as the transcoder existed, which
    /// meant an aborted ffmpeg took the session down with no retry and no log
    /// — the cancellation path never reaches `classify_exit` at all, so the
    /// branch only ever saw crashes. See VAL-112.
    #[test]
    fn no_status_means_it_crashed_rather_than_that_it_was_cancelled() {
        assert_eq!(classify_exit(None, ""), ExitClass::Crashed);
    }

    #[test]
    fn a_crash_is_retried_in_software() {
        assert!(should_retry_in_software(ExitClass::Crashed, true));
    }

    /// Nobody is waiting for a cancelled session, so it stops.
    #[test]
    fn a_cancellation_is_not_retried() {
        assert!(!should_retry_in_software(ExitClass::Cancelled, true));
    }

    #[test]
    fn recognises_a_missing_hardware_device() {
        assert_eq!(
            classify_exit(Some(1), "No device available for encoder"),
            ExitClass::HardwareFailure
        );
    }

    #[test]
    fn recognises_a_failed_hardware_context() {
        assert_eq!(
            classify_exit(Some(1), "Device creation failed: -12"),
            ExitClass::HardwareFailure
        );
    }

    #[test]
    fn treats_an_unreadable_file_as_an_input_error() {
        assert_eq!(
            classify_exit(Some(1), "moov atom not found"),
            ExitClass::InputError
        );
    }

    #[test]
    fn matches_hardware_markers_regardless_of_case() {
        assert_eq!(
            classify_exit(Some(1), "CANNOT LOAD LIBCUDA.SO.1"),
            ExitClass::HardwareFailure
        );
    }

    #[test]
    fn retries_a_hardware_failure_in_software() {
        assert!(should_retry_in_software(ExitClass::HardwareFailure, true));
    }

    #[test]
    fn retries_a_failure_no_marker_recognised() {
        let outcome = classify_exit(Some(1), "Unexpected end of SEI NAL Unit parsing size.");

        assert_eq!(outcome, ExitClass::InputError);
        assert!(should_retry_in_software(outcome, true));
    }

    #[test]
    fn does_not_retry_what_already_ran_in_software() {
        assert!(!should_retry_in_software(ExitClass::InputError, false));
    }

    #[test]
    fn does_not_retry_a_cancelled_attempt() {
        assert!(!should_retry_in_software(ExitClass::Cancelled, true));
    }

    #[test]
    fn does_not_retry_something_that_worked() {
        assert!(!should_retry_in_software(ExitClass::Completed, true));
    }

    /// A ladder: the session it was started from, that session's sound, and
    /// two rungs, held as the registry holds them.
    fn a_ladder() -> HashMap<String, Session> {
        let mut sessions = HashMap::new();

        for id in ["root", "sound", "rung-720", "rung-480", "other"] {
            let (mut session, _stopped) = a_session_running(1);

            session.id = id.to_owned();
            sessions.insert(id.to_owned(), session);
        }

        if let Some(root) = sessions.get_mut("root") {
            root.companion = Some("sound".to_owned());
            root.variants = vec!["rung-720".to_owned(), "rung-480".to_owned()];
        }

        if let Some(sound) = sessions.get_mut("sound") {
            sound.companion = Some("root".to_owned());
        }

        for rung in ["rung-720", "rung-480"] {
            if let Some(session) = sessions.get_mut(rung) {
                session.ladder_root = Some("root".to_owned());
            }
        }

        sessions
    }

    /// Using the session a ladder was started from keeps every rung, so a
    /// quality the player has not reached for is there when it does. VAL-363.
    #[test]
    fn using_a_ladder_keeps_every_rung_and_the_sound() {
        assert_eq!(
            kept_with(&a_ladder(), "root"),
            ["root", "rung-480", "rung-720", "sound"]
        );
    }

    /// Using one rung keeps the session it belongs to and that session's
    /// sound, which is what the player is listening to alongside it.
    #[test]
    fn using_a_rung_keeps_what_it_belongs_to() {
        assert_eq!(
            kept_with(&a_ladder(), "rung-480"),
            ["root", "rung-480", "sound"]
        );
    }

    /// A session outside any ladder keeps only itself.
    #[test]
    fn a_session_on_its_own_keeps_only_itself() {
        assert_eq!(kept_with(&a_ladder(), "other"), ["other"]);
        assert_eq!(kept_with(&a_ladder(), "gone"), ["gone"]);
    }

    #[tokio::test]
    async fn a_run_that_finished_without_writing_its_start_did_not_write_it() {
        let (session, _stopped) = a_session_running(0);
        let directory = std::env::temp_dir().join("valence-wrote-its-start");
        let _ = tokio::fs::remove_dir_all(&directory).await;
        tokio::fs::create_dir_all(&directory)
            .await
            .expect("makes the directory");

        let plan = TranscodePlan {
            start_at: SegmentStart {
                index: 12,
                seconds: 48.0,
            },
            ..session.plan
        };

        assert!(!super::wrote_its_start(&directory, &plan).await);

        tokio::fs::write(
            directory.join(crate::playlist::segment_name(12, plan.spec.container)),
            b"segment",
        )
        .await
        .expect("writes the segment");

        assert!(super::wrote_its_start(&directory, &plan).await);
    }

    /// A session whose live run is `run`, begun at the first segment, as the
    /// registry holds one between a start and a stop, with what stops the run.
    fn a_session_running(run: u64) -> (Session, oneshot::Receiver<()>) {
        let spec = SessionSpec {
            input_path: "/media/film.mkv".to_owned(),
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
        };
        let (cancel, stopped) = oneshot::channel();

        let session = Session {
            id: "film".to_owned(),
            directory: std::env::temp_dir().join("valence-run-ended"),
            spec: spec.clone(),
            plan: TranscodePlan {
                spec,
                output_directory: String::new(),
                device: String::new(),
                vendor: crate::devices::Vendor::Other,
                device_filters: DeviceFilters::default(),
                start_at: SegmentStart::default(),
                cut_seconds: 4.0,
            },
            cancel: Some(cancel),
            running_from: Some(0),
            run,
            last_touched: Instant::now(),
            reached: Arc::new(AtomicU64::new(0)),
            woken: Arc::new(Notify::new()),
            holders: 1,
            devices: HashMap::new(),
            reuse: Reuse::None,
            groups: Arc::new(Vec::new()),
            lengths: Arc::new(vec![4.0]),
            seeks_forward: false,
            last_wanted: 0,
            failed_start: None,
            companion: None,
            variants: Vec::new(),
            ladder_root: None,
            placed_on: None,
            encoded_for_keyframes: false,
        };

        (session, stopped)
    }

    /// A path as a shell script reads it whatever is in it, for the stand-in
    /// ffmpegs the tests write.
    fn quoted_for_the_shell(path: &std::path::Path) -> String {
        format!("'{}'", path.display().to_string().replace('\'', "'\\''"))
    }

    /// A path with quotes and spaces in it is still one word to the shell.
    #[test]
    fn quotes_a_path_with_quotes_and_spaces_in_it() {
        assert_eq!(
            quoted_for_the_shell(std::path::Path::new("/tmp/it's here")),
            "'/tmp/it'\\''s here'"
        );
    }

    /// A run hands the next the run before it, and only for its own directory.
    #[test]
    fn hands_each_run_the_one_before_it_in_the_same_directory() {
        let registry = SessionRegistry::new(SessionConfig::default());
        let (none, first) = registry.follow_the_last_writer("film");
        let (before, _second) = registry.follow_the_last_writer("film");
        let (other, _third) = registry.follow_the_last_writer("other");

        assert!(none.is_none(), "the first run waits for nobody");
        assert!(
            other.is_none(),
            "another directory's runs are never waited on"
        );

        let before = before.expect("the second run waits for the first");

        assert!(before.has_changed().is_ok(), "the first is still writing");

        drop(first);

        assert!(before.has_changed().is_err(), "and then it has gone");
    }

    /// A run started again at once, as a seek does, launches its ffmpeg only
    /// once the one it replaced has exited, paused or not, so nothing the old
    /// one writes lands among the new run's segments.
    #[cfg(unix)]
    #[allow(unsafe_code, reason = "asking whether a process exists is a libc call")]
    #[tokio::test]
    async fn a_run_started_again_begins_once_the_stopped_ffmpeg_has_exited() {
        use std::os::unix::fs::PermissionsExt;

        let directory = std::env::temp_dir().join("valence-started-again");
        let _ = tokio::fs::remove_dir_all(&directory).await;
        tokio::fs::create_dir_all(&directory)
            .await
            .expect("makes the directory");

        let ffmpeg = directory.join("ffmpeg");
        let pid_file = directory.join("pid");
        tokio::fs::write(
            &ffmpeg,
            format!(
                "#!/bin/sh\necho $$ > {}\nexec sleep 30\n",
                quoted_for_the_shell(&pid_file)
            ),
        )
        .await
        .expect("writes the stand-in ffmpeg");
        tokio::fs::set_permissions(&ffmpeg, std::fs::Permissions::from_mode(0o755))
            .await
            .expect("makes it runnable");

        let registry = SessionRegistry::new(SessionConfig {
            ffmpeg: ffmpeg.to_string_lossy().into_owned(),
            ..SessionConfig::default()
        });
        let (running, _stopped) = a_session_running(0);
        let mut session = Session {
            directory: directory.clone(),
            plan: TranscodePlan {
                output_directory: directory.to_string_lossy().into_owned(),
                ..running.plan.clone()
            },
            cancel: None,
            running_from: None,
            ..running
        };

        let launched = |other: Option<i32>| {
            let pid_file = pid_file.clone();

            async move {
                for _ in 0..500 {
                    if let Ok(written) = tokio::fs::read_to_string(&pid_file).await {
                        if let Ok(pid) = written.trim().parse::<i32>() {
                            if Some(pid) != other {
                                return pid;
                            }
                        }
                    }

                    tokio::time::sleep(std::time::Duration::from_millis(10)).await;
                }

                panic!("the stand-in ffmpeg never started");
            }
        };

        registry.begin_run(&mut session, 0).await;

        let first = launched(None).await;

        super::set_paused(first.unsigned_abs(), true);
        session.stop();
        registry.begin_run(&mut session, 0).await;

        let second = launched(Some(first)).await;

        // SAFETY: signal 0 only asks whether the process exists; nothing is sent.
        let is_alive = unsafe { libc::kill(first, 0) } == 0;

        assert!(
            !is_alive,
            "the stopped ffmpeg had exited before the next was launched"
        );

        session.stop();

        for _ in 0..500 {
            // SAFETY: signal 0 only asks whether the process exists; nothing is sent.
            if unsafe { libc::kill(second, 0) } != 0 {
                break;
            }

            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        }

        let _ = tokio::fs::remove_dir_all(&directory).await;
    }

    /// A run does not launch its ffmpeg while the run before it in the
    /// directory is still writing, and launches it the moment that one goes.
    #[cfg(unix)]
    #[tokio::test]
    async fn launches_nothing_while_the_run_before_is_still_writing() {
        use std::os::unix::fs::PermissionsExt;

        let directory = std::env::temp_dir().join("valence-waits-its-turn");
        let _ = tokio::fs::remove_dir_all(&directory).await;
        tokio::fs::create_dir_all(&directory)
            .await
            .expect("makes the directory");

        let ffmpeg = directory.join("ffmpeg");
        let launched = directory.join("launched");
        tokio::fs::write(
            &ffmpeg,
            format!(
                "#!/bin/sh\ntouch {}\nexec sleep 30\n",
                quoted_for_the_shell(&launched)
            ),
        )
        .await
        .expect("writes the stand-in ffmpeg");
        tokio::fs::set_permissions(&ffmpeg, std::fs::Permissions::from_mode(0o755))
            .await
            .expect("makes it runnable");

        let registry = SessionRegistry::new(SessionConfig {
            ffmpeg: ffmpeg.to_string_lossy().into_owned(),
            ..SessionConfig::default()
        });
        let (running, _stopped) = a_session_running(0);
        let mut session = Session {
            directory: directory.clone(),
            plan: TranscodePlan {
                output_directory: directory.to_string_lossy().into_owned(),
                ..running.plan.clone()
            },
            cancel: None,
            running_from: None,
            ..running
        };
        let (_, still_writing) = registry.follow_the_last_writer("film");

        registry.begin_run(&mut session, 0).await;
        tokio::time::sleep(std::time::Duration::from_millis(200)).await;

        assert!(
            !tokio::fs::try_exists(&launched).await.unwrap_or(true),
            "nothing is launched while the run before is writing"
        );

        drop(still_writing);

        let mut has_launched = false;

        for _ in 0..500 {
            if tokio::fs::try_exists(&launched).await.unwrap_or(false) {
                has_launched = true;
                break;
            }

            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        }

        assert!(has_launched, "it launches once the run before has gone");

        session.stop();
        tokio::time::sleep(std::time::Duration::from_millis(100)).await;

        let _ = tokio::fs::remove_dir_all(&directory).await;
    }

    /// The race behind a session that never started: stopped, and started
    /// again at the same segment before the stopped run had finished ending.
    /// The stopped run ending late must leave the new one running.
    #[tokio::test]
    async fn keeps_the_live_run_when_one_it_replaced_ends_late() {
        let registry = SessionRegistry::new(SessionConfig::default());
        let (session, mut stopped) = a_session_running(2);

        registry
            .sessions
            .lock()
            .await
            .insert("film".to_owned(), session);
        registry.run_ended("film", 1, RunEnding::default()).await;

        let sessions = registry.sessions.lock().await;
        let held = sessions.get("film").expect("the session is still held");

        assert_eq!(held.running_from, Some(0));
        assert!(held.cancel.is_some(), "the live run can still be stopped");
        assert!(
            matches!(stopped.try_recv(), Err(oneshot::error::TryRecvError::Empty)),
            "nothing told the live run to stop"
        );
    }

    /// And the live run ending is still recorded, or a session would believe in
    /// a run that is gone and never start another.
    #[tokio::test]
    async fn records_the_live_run_ending() {
        let registry = SessionRegistry::new(SessionConfig::default());
        let (session, _stopped) = a_session_running(2);

        registry
            .sessions
            .lock()
            .await
            .insert("film".to_owned(), session);
        registry.run_ended("film", 2, RunEnding::default()).await;

        let sessions = registry.sessions.lock().await;
        let held = sessions.get("film").expect("the session is still held");

        assert_eq!(held.running_from, None);
        assert!(held.cancel.is_none());
    }

    /// A run that failed on its own is not started again at once at the same
    /// place, which spawned the same failure every tenth of a second.
    #[tokio::test]
    async fn refuses_to_start_again_at_once_where_a_run_just_failed() {
        let registry = SessionRegistry::new(SessionConfig::default());
        let (session, _stopped) = a_session_running(2);

        registry
            .sessions
            .lock()
            .await
            .insert("film".to_owned(), session);
        registry
            .run_ended(
                "film",
                2,
                RunEnding {
                    reached_end: false,
                    failed: true,
                    fell_back: false,
                },
            )
            .await;

        assert!(!registry.restart_at("film", 0).await);
    }

    /// A run starting at a segment finds neither an earlier run's mark that the
    /// film was finished nor that run's file for the segment, so whatever it
    /// leaves there is its own.
    #[tokio::test]
    async fn clears_the_end_mark_and_the_start_segment_before_a_run() {
        let directory = abandoned("cleared");

        std::fs::write(directory.join(ENDED_MARKER), b"ok").expect("the marker is written");

        super::clear_for_a_run(&directory, 1, SegmentContainer::Fmp4).await;

        assert!(!directory.join(ENDED_MARKER).exists());
        assert!(!directory
            .join(crate::playlist::segment_name(1, SegmentContainer::Fmp4))
            .exists());
        assert!(directory
            .join(crate::playlist::segment_name(0, SegmentContainer::Fmp4))
            .exists());
    }

    /// The run a session holds vouches for the last segment when it reaches the
    /// end; one already replaced does not, since its replacement may have
    /// reopened that segment.
    #[tokio::test]
    async fn marks_the_end_reached_only_for_the_run_the_session_holds() {
        let registry = SessionRegistry::new(SessionConfig::default());
        let (mut session, _stopped) = a_session_running(2);
        let directory = std::env::temp_dir().join("valence-end-reached");

        let _ = std::fs::remove_dir_all(&directory);
        std::fs::create_dir_all(&directory).expect("makes the directory");
        session.directory.clone_from(&directory);
        registry
            .sessions
            .lock()
            .await
            .insert("film".to_owned(), session);

        let reached = RunEnding {
            failed: false,
            reached_end: true,
            fell_back: false,
        };

        registry.run_ended("film", 1, reached).await;

        assert!(!directory.join(ENDED_MARKER).exists());

        registry.run_ended("film", 2, reached).await;

        assert!(directory.join(ENDED_MARKER).exists());
    }

    /// Once the card has failed a session, its later runs stay in software.
    #[tokio::test]
    async fn keeps_a_session_in_software_once_a_run_fell_back() {
        let registry = SessionRegistry::new(SessionConfig::default());
        let (mut session, _stopped) = a_session_running(2);

        session.plan.spec.hardware_accel = HardwareAccel::Vaapi;
        registry
            .sessions
            .lock()
            .await
            .insert("film".to_owned(), session);
        registry
            .run_ended(
                "film",
                2,
                RunEnding {
                    reached_end: false,
                    failed: false,
                    fell_back: true,
                },
            )
            .await;

        let sessions = registry.sessions.lock().await;
        let held = sessions.get("film").expect("the session is still held");

        assert_eq!(held.plan.spec.hardware_accel, HardwareAccel::None);
    }

    #[tokio::test]
    async fn a_new_registry_has_no_sessions() {
        let registry = SessionRegistry::new(SessionConfig::default());

        assert!(registry.is_empty().await);
    }

    #[tokio::test]
    async fn stopping_an_unknown_session_reports_nothing_to_stop() {
        let registry = SessionRegistry::new(SessionConfig::default());

        assert!(!registry.stop("does-not-exist", None).await);
    }

    #[tokio::test]
    async fn touching_an_unknown_session_reports_nothing() {
        let registry = SessionRegistry::new(SessionConfig::default());

        assert!(registry.touch("does-not-exist").await.is_none());
    }

    #[tokio::test]
    async fn heartbeating_an_unknown_session_reports_nothing() {
        let registry = SessionRegistry::new(SessionConfig::default());

        assert!(!registry.heartbeat("does-not-exist", true).await);
    }

    #[test]
    fn keeps_a_session_alive_through_three_missed_heartbeats_worth_of_idle_time() {
        assert_eq!(SessionConfig::default().idle_timeout.as_secs(), 90);
    }

    #[test]
    fn waits_for_a_manifest_as_long_as_a_viewer_will() {
        assert_eq!(SessionConfig::default().manifest_timeout.as_secs(), 20);
    }

    /// A directory as an abandoned session leaves it: two segments, and no
    /// marker to say the film was finished.
    fn abandoned(name: &str) -> std::path::PathBuf {
        let path = std::env::temp_dir().join(format!("valence-readiness-{name}"));

        std::fs::remove_dir_all(&path).ok();
        std::fs::create_dir_all(&path).expect("the directory can be made");

        for index in 0..2_usize {
            std::fs::write(
                path.join(crate::playlist::segment_name(index, SegmentContainer::Fmp4)),
                b"stale",
            )
            .expect("the segment is written");
        }

        path
    }

    /// The one a run has open is half a segment, whatever lies beside it.
    ///
    /// This is the case the next-segment fallback got wrong: a run started over
    /// a directory an earlier session abandoned has truncated the first segment
    /// and the second is still there from before, so the fallback read a file
    /// being written as a file that was finished.
    #[tokio::test]
    async fn refuses_the_segment_the_run_has_open_however_many_lie_beyond_it() {
        let directory = abandoned("open");

        assert!(
            !is_segment_ready(
                &directory,
                0,
                false,
                Some(run(0, None)),
                SegmentContainer::Fmp4,
                false
            )
            .await
        );
    }

    /// A run working elsewhere will never touch this, so what an earlier run
    /// left is whole — which is the reuse a viewer seeking about depends on.
    #[tokio::test]
    async fn serves_what_an_earlier_run_left_where_this_one_is_elsewhere() {
        let directory = abandoned("elsewhere");

        assert!(
            is_segment_ready(
                &directory,
                0,
                false,
                Some(run(5, Some(9))),
                SegmentContainer::Fmp4,
                false
            )
            .await
        );
    }

    /// Nothing is writing, so nothing can be half written.
    #[tokio::test]
    async fn serves_what_is_on_disk_when_no_run_is_live() {
        let directory = abandoned("idle");

        assert!(is_segment_ready(&directory, 0, false, None, SegmentContainer::Fmp4, false).await);
    }

    /// A finished film is finished, whatever a run believes it is doing.
    #[tokio::test]
    async fn serves_from_a_finished_directory_whatever_a_run_says() {
        let directory = abandoned("finished");

        assert!(
            is_segment_ready(
                &directory,
                0,
                true,
                Some(run(0, None)),
                SegmentContainer::Fmp4,
                false
            )
            .await
        );
    }

    /// A segment nothing has written is not there to serve.
    #[tokio::test]
    async fn refuses_a_segment_that_does_not_exist() {
        let directory = abandoned("absent");

        assert!(
            !is_segment_ready(&directory, 40, false, None, SegmentContainer::Fmp4, false).await
        );
    }

    /// The last segment has no next one to vouch for it, so a run that
    /// finished the film has to: without that, a run begun part way in left a
    /// last segment nothing would ever serve, and every request for it started
    /// the run again.
    #[tokio::test]
    async fn serves_the_last_segment_once_a_run_has_finished_the_film() {
        let directory = abandoned("ended");

        assert!(!is_segment_ready(&directory, 1, false, None, SegmentContainer::Fmp4, true).await);

        std::fs::write(directory.join(ENDED_MARKER), b"ok").expect("the marker is written");

        assert!(is_segment_ready(&directory, 1, false, None, SegmentContainer::Fmp4, true).await);
    }

    /// A run that is live may be about to write the last segment over again,
    /// so what an earlier run left there is not vouched for while it runs.
    #[tokio::test]
    async fn does_not_vouch_for_the_last_segment_while_a_run_is_coming_to_it() {
        let directory = abandoned("ended-running");

        std::fs::write(directory.join(ENDED_MARKER), b"ok").expect("the marker is written");

        assert!(
            !is_segment_ready(
                &directory,
                1,
                false,
                Some(run(0, None)),
                SegmentContainer::Fmp4,
                true
            )
            .await
        );
    }

    /// A directory holding the first `count` segments of a film, and no marker.
    fn holding_segments(name: &str, count: usize) -> std::path::PathBuf {
        let path = std::env::temp_dir().join(format!("valence-resume-{name}"));

        std::fs::remove_dir_all(&path).ok();
        std::fs::create_dir_all(&path).expect("the directory can be made");

        for index in 0..count {
            std::fs::write(
                path.join(crate::playlist::segment_name(index, SegmentContainer::Fmp4)),
                b"stale",
            )
            .expect("the segment is written");
        }

        path
    }

    /// A run that seeks to the middle and reaches the end has not finished the
    /// directory, since the segments before where it began were never made.
    #[tokio::test]
    async fn finds_a_directory_unfinished_until_every_segment_is_in_it() {
        let partial = holding_segments("unfinished-partial", 3);

        std::fs::remove_file(
            partial.join(crate::playlist::segment_name(1, SegmentContainer::Fmp4)),
        )
        .expect("a segment can be removed");

        assert!(!every_segment_is_there(&partial, 3, SegmentContainer::Fmp4).await);
        assert!(
            every_segment_is_there(
                &holding_segments("unfinished-whole", 3),
                3,
                SegmentContainer::Fmp4
            )
            .await
        );
    }

    /// Nothing on disk, so the run starts where the viewer asked to.
    #[tokio::test]
    async fn starts_a_run_where_the_viewer_is_when_nothing_was_left_behind() {
        let directory = holding_segments("empty", 0);

        assert_eq!(
            resume_from(&directory, 0, 100, SegmentContainer::Fmp4).await,
            0
        );
    }

    /// The work an abandoned run finished is not done again. Three segments
    /// exist, the first two are vouched for by the one after them, and the
    /// third is where ffmpeg was interrupted — so that is where this run goes.
    #[tokio::test]
    async fn resumes_where_the_abandoned_run_stopped_being_trustworthy() {
        let directory = holding_segments("partial", 3);

        assert_eq!(
            resume_from(&directory, 0, 100, SegmentContainer::Fmp4).await,
            2
        );
    }

    /// A viewer starting past everything on disk is not walked backwards.
    #[tokio::test]
    async fn starts_where_the_viewer_asked_when_that_is_past_what_is_there() {
        let directory = holding_segments("ahead", 3);

        assert_eq!(
            resume_from(&directory, 40, 100, SegmentContainer::Fmp4).await,
            40
        );
    }

    /// A directory holding the whole film without ever having been marked
    /// complete still gets a run, on its last segment, rather than a session
    /// with nothing writing for it and a final segment nothing vouches for.
    #[tokio::test]
    async fn never_walks_past_the_last_segment_of_the_film() {
        let directory = holding_segments("whole", 6);

        assert_eq!(
            resume_from(&directory, 0, 6, SegmentContainer::Fmp4).await,
            5
        );
    }
    /// Who made the configured card is read from the device on its node that the backend drives,
    /// reached by its own path or by a link to it, and is nobody in particular otherwise: Intel's
    /// rate is steered apart from AMD's on the same `VAAPI`.
    #[cfg(unix)]
    #[tokio::test]
    async fn finds_who_made_the_configured_card_by_its_node_or_a_link_to_it() {
        use crate::devices::{GraphicsDevice, Vendor};
        use crate::transcode_plan::HardwareAccel;

        let directory =
            std::env::temp_dir().join(format!("valence-configured-vendor-{}", std::process::id()));
        let node = directory.join("renderD129");
        let link = directory.join("by-path-card");

        tokio::fs::create_dir_all(&directory)
            .await
            .expect("makes the directory");
        tokio::fs::write(&node, b"").await.expect("makes the node");
        let _ = tokio::fs::remove_file(&link).await;
        tokio::fs::symlink(&node, &link)
            .await
            .expect("links to the node");

        let configured_on = |device: &std::path::Path| {
            let registry = SessionRegistry::new(SessionConfig {
                device: device.to_string_lossy().into_owned(),
                ..SessionConfig::default()
            });

            registry
                .devices
                .set(vec![GraphicsDevice {
                    id: "pci:0000:03:00.0".to_owned(),
                    name: "AMD graphics".to_owned(),
                    vendor: Vendor::Amd,
                    node: node.to_string_lossy().into_owned(),
                    accels: vec![HardwareAccel::Vaapi],
                }])
                .expect("seeds the devices");

            registry
        };

        assert_eq!(
            configured_on(&node)
                .configured_vendor(HardwareAccel::Vaapi)
                .await,
            Vendor::Amd
        );
        assert_eq!(
            configured_on(&link)
                .configured_vendor(HardwareAccel::Vaapi)
                .await,
            Vendor::Amd
        );
        assert_eq!(
            configured_on(&node)
                .configured_vendor(HardwareAccel::Qsv)
                .await,
            Vendor::Other
        );
        assert_eq!(
            configured_on(&directory.join("renderD200"))
                .configured_vendor(HardwareAccel::Vaapi)
                .await,
            Vendor::Other
        );

        let _ = tokio::fs::remove_file(&link).await;
        let _ = tokio::fs::remove_file(&node).await;
        let _ = tokio::fs::remove_dir(&directory).await;
    }
}
