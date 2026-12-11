//! Live channels: a stream that never ends, made into a rolling HLS playlist.
//!
//! A film is a file with a length, cut into segments planned from its
//! keyframes. A live channel is neither: it has no length and no keyframe
//! index, and it cannot be seeked. So it gets its own path — one `ffmpeg` per
//! channel reading the stream as it arrives and writing the last few segments
//! of it, shared by everybody watching that channel, and stopped once nobody
//! has asked for a segment in a while.

use std::collections::HashMap;
use std::fmt::Write;
use std::path::{Component, Path, PathBuf};
use std::process::Stdio;
use std::sync::Arc;
use std::time::{Duration, Instant};

use sha2::{Digest, Sha256};
use tokio::process::{Child, Command};
use tokio::sync::Mutex;

/// The address schemes a channel may stream from.
///
/// Only network streams. `ffmpeg` will read a local path just as happily as a
/// URL, and this service has no authentication of its own, so an address that
/// named a file would be a way to read it.
const SCHEMES: [&str; 6] = [
    "http://", "https://", "rtsp://", "rtmp://", "udp://", "rtp://",
];

/// The protocols `ffmpeg` may open while reading a stream, which keeps a playlist from sending it
/// to a local file or any other protocol it knows.
const PROTOCOLS: &str = "http,https,httpproxy,tls,tcp,crypto,rtsp,rtp,udp,rtmp,rtmps";

/// How long a channel nobody is watching keeps running.
const IDLE_FOR: Duration = Duration::from_secs(60);

/// How long a recording being caught up on is kept once nobody reads it, so a viewer who pauses it
/// for a while finds it still there.
const RECORDING_IDLE_FOR: Duration = Duration::from_secs(15 * 60);

/// How long since a viewer last asked for a channel's playlist before it counts as left, when room
/// is made for another channel from the same provider. A player asks every segment or so.
const LEFT_AFTER: Duration = Duration::from_secs(10);

/// How long a viewer waits for the channel to be ready before it is said to have failed.
const READY_WITHIN: Duration = Duration::from_secs(25);

/// How many seconds of a channel a playlist lists before a player is pointed at it: three of its
/// two-second segments, since HLS asks players not to start less than three segments from the live
/// end and one played on the first segment alone runs out before the next is written, and stalls.
/// Counted in seconds rather than segments, because copied video is only cut on the source's
/// keyframes, and a channel that sends one every ten seconds would otherwise wait thirty.
const READY_WITH_SECONDS: f64 = 6.0;

/// How long the stream is given to say what it carries.
const PROBE_WITHIN: Duration = Duration::from_secs(15);

/// How much of a stream `ffmpeg` reads before it starts, in microseconds: the three seconds
/// Jellyfin gives a live stream, enough to find a sound track that starts a little late, and no
/// more, since a live stream arrives no faster than it plays and every second read is a second the
/// viewer waits.
const ANALYSES_FOR_US: &str = "3000000";

/// How much of a stream the codec check reads, in microseconds. A transport stream names its codecs
/// in its first packets, and a check that misses the name only means the video is encoded rather
/// than copied.
const CODEC_CHECK_ANALYSES_FOR_US: &str = "500000";

/// Why a channel could not be started.
#[derive(Debug, thiserror::Error)]
pub enum LiveError {
    #[error("the address is not a network stream")]
    NotAStream,
    #[error("could not prepare the channel's directory: {0}")]
    Directory(#[from] std::io::Error),
    #[error("ffmpeg stopped before the channel started")]
    Stopped,
    #[error("the channel did not start in time")]
    TooSlow,
}

/// How much of a channel its playlist keeps.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum Keeping {
    /// The last half minute, for a channel watched as it happens.
    #[default]
    Rolling,
    /// Every segment from the first, for a recording caught up on, so it plays from its start and
    /// can be sought through.
    Everything,
}

#[derive(Debug)]
struct Channel {
    directory: PathBuf,
    child: Child,
    last_read: Instant,
    host: String,
    keeping: Keeping,
    readers: HashMap<String, Instant>,
}

impl Channel {
    /// Whether its `ffmpeg` is still reading.
    fn is_running(&mut self) -> bool {
        matches!(self.child.try_wait(), Ok(None))
    }

    /// Whether anybody but the viewer given has read it lately, so it is still being watched.
    fn is_watched_by_others(&self, viewer: Option<&str>) -> bool {
        self.readers
            .iter()
            .any(|(reader, at)| Some(reader.as_str()) != viewer && at.elapsed() <= LEFT_AFTER)
    }

    /// Whether its `ffmpeg` finished on its own and wrote the playlist's end, so all of it is there.
    fn has_ended_whole(&mut self) -> bool {
        matches!(self.child.try_wait(), Ok(Some(status)) if status.success())
            && std::fs::read_to_string(self.directory.join("index.m3u8"))
                .is_ok_and(|playlist| playlist.contains("#EXT-X-ENDLIST"))
    }

    /// Whether nobody needs it any more. A live channel is done once it is unread for a while or has
    /// ended. A recording still being made is done once nobody has read it for as long, so one
    /// somebody left stops reading from its provider; a whole one outlives its `ffmpeg`, kept as long
    /// as recordings are for coming back to; and one whose `ffmpeg` stopped part-way is done at once,
    /// so asking for it again makes it afresh rather than playing what was cut off.
    fn is_done(&mut self) -> bool {
        let unread = self.last_read.elapsed();

        let is_running = self.is_running();

        match self.keeping {
            Keeping::Rolling => unread > IDLE_FOR || !is_running,
            Keeping::Everything if is_running => unread > IDLE_FOR,
            Keeping::Everything => !self.has_ended_whole() || unread > RECORDING_IDLE_FOR,
        }
    }
}

/// What joining a channel found: the channel, where it is already running, and otherwise how many
/// other channels are running from the same host.
#[derive(Debug, PartialEq, Eq)]
pub struct Joined {
    pub id: Option<String>,
    pub others: usize,
}

/// The channels being made into HLS right now.
#[derive(Debug, Clone)]
pub struct LiveRegistry {
    ffmpeg: String,
    ffprobe: String,
    root: PathBuf,
    channels: Arc<Mutex<HashMap<String, Channel>>>,
}

/// Whether a channel's playlist is ready to be played: it lists enough of the channel to stay ahead
/// of the player, or the stream has ended with less.
fn is_ready(playlist: &str) -> bool {
    playlist.contains("#EXT-X-ENDLIST")
        || playlist
            .lines()
            .filter_map(|line| line.strip_prefix("#EXTINF:"))
            .filter_map(|rest| rest.split(',').next()?.trim().parse::<f64>().ok())
            .sum::<f64>()
            >= READY_WITH_SECONDS
}

/// Whether a name is one file in a channel's directory, and nothing that climbs out of it.
fn is_one_file(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 64
        && Path::new(name).components().count() == 1
        && Path::new(name)
            .components()
            .all(|component| matches!(component, Component::Normal(_)))
}

/// The id a channel is kept under, made from where it streams from, so everybody watching one stream shares it.
fn id_of(address: &str) -> String {
    let digest = Sha256::digest(address.as_bytes());

    digest.iter().take(12).fold(String::new(), |mut id, byte| {
        let _ = write!(id, "{byte:02x}");

        id
    })
}

/// The host a stream comes from, without its scheme, any account in it, or its path, so two
/// channels from one provider are known to be from one provider.
fn host_of(address: &str) -> String {
    let after_scheme = address.split_once("://").map_or(address, |(_, rest)| rest);
    let authority = after_scheme
        .split(['/', '?', '#'])
        .next()
        .unwrap_or_default();

    authority
        .rsplit_once('@')
        .map_or(authority, |(_, host)| host)
        .to_ascii_lowercase()
}

/// Whether `ffprobe` named the video H.264. A transport stream lists its video once under its
/// program and once on its own, so only the first name counts.
fn names_h264(said: &str) -> bool {
    said.lines().next().map(str::trim) == Some("h264")
}

/// What a stream insists on being asked with, as its playlist said.
#[derive(Debug, Clone, Default)]
pub struct Asking {
    pub user_agent: Option<String>,
    pub referrer: Option<String>,
    /// An HTTP proxy to fetch through, such as a VPN's, so a stream blocked
    /// in this server's country can be read from another.
    pub proxy: Option<String>,
}

/// The options that make a stream read over HTTP survive a hiccup rather
/// than end the channel, and ask for it with the user agent and referrer it
/// insists on.
fn reading_options(address: &str, asking: &Asking) -> Vec<String> {
    let mut options = vec![
        "-protocol_whitelist".into(),
        PROTOCOLS.into(),
        "-fflags".into(),
        "+genpts+discardcorrupt".into(),
    ];

    if let Some(user_agent) = &asking.user_agent {
        options.extend(["-user_agent".into(), user_agent.clone()]);
    }

    if let Some(referrer) = &asking.referrer {
        options.extend(["-referer".into(), referrer.clone()]);
    }

    if let Some(proxy) = asking
        .proxy
        .as_ref()
        .filter(|_| address.starts_with("http://") || address.starts_with("https://"))
    {
        options.extend(["-http_proxy".into(), proxy.clone()]);
    }

    if address.starts_with("http://") || address.starts_with("https://") {
        options.extend(
            [
                "-reconnect",
                "1",
                "-reconnect_streamed",
                "1",
                "-reconnect_delay_max",
                "5",
                "-rw_timeout",
                "15000000",
            ]
            .map(String::from),
        );
    }

    if address.starts_with("rtsp://") {
        options.extend(["-rtsp_transport", "tcp"].map(String::from));
    }

    options
}

/// The arguments for `ffmpeg`: the video copied where it is already H.264,
/// which every browser plays, and otherwise encoded to it — deinterlaced
/// where it is interlaced, as a tuner's broadcast MPEG-2 usually is — and the
/// sound always made AAC, written as a rolling playlist of the last few
/// segments.
fn ffmpeg_arguments(
    address: &str,
    asking: &Asking,
    directory: &Path,
    copies_video: bool,
    keeping: Keeping,
) -> Vec<String> {
    let mut arguments: Vec<String> = ["-hide_banner", "-loglevel", "error", "-nostdin"]
        .map(String::from)
        .to_vec();

    arguments.extend(reading_options(address, asking));
    arguments.extend(["-analyzeduration".into(), ANALYSES_FOR_US.into()]);
    arguments.extend(["-i".into(), address.into()]);
    arguments.extend(["-map", "0:v:0?", "-map", "0:a:0?"].map(String::from));

    if copies_video {
        arguments.extend(["-c:v", "copy"].map(String::from));
    } else {
        arguments.extend(
            [
                "-vf",
                "yadif=0:-1:1,format=yuv420p",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "21",
                "-maxrate",
                "8M",
                "-bufsize",
                "16M",
                "-g",
                "50",
                "-sc_threshold",
                "0",
            ]
            .map(String::from),
        );
    }

    arguments.extend(
        [
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-ac",
            "2",
            "-f",
            "hls",
            "-hls_time",
            "2",
        ]
        .map(String::from),
    );
    arguments.extend(
        match keeping {
            Keeping::Rolling => [
                "-hls_list_size",
                "16",
                "-hls_flags",
                "delete_segments+independent_segments+omit_endlist",
            ]
            .as_slice(),
            Keeping::Everything => [
                "-hls_list_size",
                "0",
                "-hls_playlist_type",
                "event",
                "-hls_flags",
                "independent_segments",
            ]
            .as_slice(),
        }
        .iter()
        .map(|argument| (*argument).to_owned()),
    );
    arguments.push("-hls_segment_filename".into());
    arguments.push(
        directory
            .join("segment%06d.ts")
            .to_string_lossy()
            .into_owned(),
    );
    arguments.push(directory.join("index.m3u8").to_string_lossy().into_owned());

    arguments
}

impl LiveRegistry {
    #[must_use]
    pub fn new(ffmpeg: String, ffprobe: String, root: PathBuf) -> Self {
        Self {
            ffmpeg,
            ffprobe,
            root,
            channels: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    /// Whether the stream's video is already H.264, asked of the stream itself.
    async fn is_h264(&self, address: &str, asking: &Asking) -> bool {
        let mut command = Command::new(&self.ffprobe);

        command
            .args(["-v", "error"])
            .args(reading_options(address, asking))
            .args(["-analyzeduration", CODEC_CHECK_ANALYSES_FOR_US])
            .args([
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=codec_name",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
            ])
            .arg(address)
            .stdin(Stdio::null())
            .stderr(Stdio::null())
            .kill_on_drop(true);

        let Ok(Ok(output)) = tokio::time::timeout(PROBE_WITHIN, command.output()).await else {
            return false;
        };

        names_h264(&String::from_utf8_lossy(&output.stdout))
    }

    /// Joins a channel where it is already running, without asking its stream for anything, so a
    /// second viewer never costs the provider a second connection; and otherwise counts the
    /// channels running from the same host, since a provider that refuses another stream while
    /// some are running is most likely at its limit.
    ///
    /// Given how many streams the provider allows, it first makes room where that many are running:
    /// a channel from the same host that nobody has asked for lately is stopped, as one is when
    /// somebody changes channel, rather than holding its stream for the minute it would otherwise
    /// take to be swept away. The channel the viewer is leaving, where they say, is stopped at once,
    /// since they stopped asking for it only a moment ago and are the one who needs its stream.
    pub async fn join(
        &self,
        address: &str,
        room_for: Option<usize>,
        leaving: Option<&str>,
        viewer: Option<&str>,
    ) -> Joined {
        self.sweep().await;

        let id = id_of(address);
        let host = host_of(address);
        let left: Vec<String> = {
            let mut channels = self.channels.lock().await;

            if let Some(channel) = channels.get_mut(&id) {
                channel.last_read = Instant::now();

                if let Some(viewer) = viewer {
                    channel.readers.insert(viewer.to_owned(), Instant::now());
                }

                return Joined {
                    id: Some(id),
                    others: 0,
                };
            }

            let from_host: Vec<(&String, &Channel)> = channels
                .iter()
                .filter(|(_, channel)| channel.host == host)
                .collect();

            match room_for {
                Some(allowed) if allowed > 0 && from_host.len() >= allowed => from_host
                    .into_iter()
                    .filter(|(id, channel)| {
                        channel.last_read.elapsed() > LEFT_AFTER
                            || (leaving.is_some_and(|left| **id == id_of(left))
                                && !channel.is_watched_by_others(viewer))
                    })
                    .map(|(id, _)| id.clone())
                    .collect(),
                _ => Vec::new(),
            }
        };

        for gone in left {
            self.stop(&gone).await;
        }

        Joined {
            id: None,
            others: self
                .channels
                .lock()
                .await
                .values()
                .filter(|channel| channel.host == host)
                .count(),
        }
    }

    /// Starts a channel, or joins it where it is already running.
    ///
    /// # Errors
    ///
    /// Returns [`LiveError`] when the address is not a network stream, or the
    /// stream does not give enough segments to play in time.
    pub async fn start(
        &self,
        address: &str,
        asking: &Asking,
        keeping: Keeping,
    ) -> Result<String, LiveError> {
        if !SCHEMES.iter().any(|scheme| address.starts_with(scheme)) {
            return Err(LiveError::NotAStream);
        }

        self.sweep().await;

        let id = id_of(address);

        {
            let mut channels = self.channels.lock().await;

            if let Some(channel) = channels.get_mut(&id) {
                if channel.keeping == Keeping::Everything || channel.is_running() {
                    channel.last_read = Instant::now();

                    return Ok(id);
                }

                channels.remove(&id);
            }
        }

        let directory = self.root.join(&id);
        let _ = tokio::fs::remove_dir_all(&directory).await;

        tokio::fs::create_dir_all(&directory).await?;

        let copies_video = self.is_h264(address, asking).await;
        let child = Command::new(&self.ffmpeg)
            .args(ffmpeg_arguments(
                address,
                asking,
                &directory,
                copies_video,
                keeping,
            ))
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .kill_on_drop(true)
            .spawn()?;

        self.channels.lock().await.insert(
            id.clone(),
            Channel {
                directory: directory.clone(),
                child,
                last_read: Instant::now(),
                host: host_of(address),
                keeping,
                readers: HashMap::new(),
            },
        );

        let deadline = Instant::now() + READY_WITHIN;

        loop {
            if tokio::fs::read_to_string(directory.join("index.m3u8"))
                .await
                .is_ok_and(|playlist| is_ready(&playlist))
            {
                return Ok(id);
            }

            {
                let mut channels = self.channels.lock().await;
                let has_stopped = channels
                    .get_mut(&id)
                    .is_none_or(|channel| !matches!(channel.child.try_wait(), Ok(None)));

                if has_stopped {
                    channels.remove(&id);

                    return Err(LiveError::Stopped);
                }
            }

            if Instant::now() >= deadline {
                self.stop(&id).await;

                return Err(LiveError::TooSlow);
            }

            tokio::time::sleep(Duration::from_millis(250)).await;
        }
    }

    /// Where one of a running channel's files is, marking the channel as still watched, and by whom
    /// where the asker says.
    pub async fn file(&self, id: &str, name: &str, viewer: Option<&str>) -> Option<PathBuf> {
        if !is_one_file(name) {
            return None;
        }

        let mut channels = self.channels.lock().await;
        let channel = channels.get_mut(id)?;

        channel.last_read = Instant::now();

        if let Some(viewer) = viewer {
            channel.readers.insert(viewer.to_owned(), Instant::now());
        }

        Some(channel.directory.join(name))
    }

    /// Stops every channel, so none is left reading from its provider once the service has gone.
    pub async fn stop_all(&self) {
        let ids: Vec<String> = self.channels.lock().await.keys().cloned().collect();

        for id in ids {
            self.stop(&id).await;
        }
    }

    /// Stops one channel and clears away what it wrote.
    async fn stop(&self, id: &str) {
        let removed = self.channels.lock().await.remove(id);

        if let Some(mut channel) = removed {
            let _ = channel.child.kill().await;
            let _ = tokio::fs::remove_dir_all(&channel.directory).await;
        }
    }

    /// Stops every channel nobody has asked for a segment of lately, and any live one whose `ffmpeg`
    /// has ended.
    pub async fn sweep(&self) {
        let idle: Vec<String> = {
            let mut channels = self.channels.lock().await;
            let mut idle = Vec::new();

            for (id, channel) in channels.iter_mut() {
                if channel.is_done() {
                    idle.push(id.clone());
                }
            }

            idle
        };

        for id in idle {
            self.stop(&id).await;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        ffmpeg_arguments, host_of, id_of, is_one_file, is_ready, names_h264, Asking, Channel,
        Joined, Keeping, LiveRegistry,
    };
    use std::path::{Path, PathBuf};
    use std::time::{Duration, Instant};
    use tokio::process::Command;

    #[test]
    fn waits_for_three_segments_before_a_live_channel_is_played() {
        let one = "#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2.000000,\nsegment000000.ts\n";
        let two = format!("{one}#EXTINF:2.000000,\nsegment000001.ts\n");
        let three = format!("{two}#EXTINF:2.000000,\nsegment000002.ts\n");

        assert!(!is_ready("#EXTM3U\n"));
        assert!(!is_ready(one));
        assert!(!is_ready(&two));
        assert!(is_ready(&three));
    }

    #[test]
    fn plays_a_channel_cut_on_far_apart_keyframes_once_one_long_segment_is_written() {
        assert!(is_ready(
            "#EXTM3U\n#EXT-X-TARGETDURATION:10\n#EXTINF:10.010000,\nsegment000000.ts\n"
        ));
        assert!(!is_ready(
            "#EXTM3U\n#EXT-X-TARGETDURATION:4\n#EXTINF:4.000000,\nsegment000000.ts\n"
        ));
    }

    #[test]
    fn plays_a_stream_that_ended_with_fewer_segments() {
        assert!(is_ready(
            "#EXTM3U\n#EXTINF:1.200000,\nsegment000000.ts\n#EXT-X-ENDLIST\n"
        ));
    }

    /// Puts a channel in the registry as if it had started, run by a process that waits a while.
    async fn running(registry: &LiveRegistry, address: &str) {
        held(registry, address, Duration::ZERO, Keeping::Rolling, "30").await;
    }

    /// Puts a channel in the registry last read a while ago, kept as asked, run by a process that
    /// waits as long as asked; one asked to wait no time has ended before it is put there, since a
    /// process can take seconds to start and stop on Windows.
    async fn held(
        registry: &LiveRegistry,
        address: &str,
        unread_for: Duration,
        keeping: Keeping,
        lasting: &str,
    ) {
        held_in(
            registry,
            address,
            unread_for,
            keeping,
            lasting,
            PathBuf::from("/nonexistent/valence-live-test"),
        )
        .await;
    }

    /// A directory of its own for a test's channel to write into, empty to begin with.
    fn a_directory(name: &str) -> PathBuf {
        let directory =
            std::env::temp_dir().join(format!("valence-live-test-{name}-{}", std::process::id()));

        let _ = std::fs::remove_dir_all(&directory);
        std::fs::create_dir_all(&directory).expect("a directory");

        directory
    }

    /// A process that runs for the seconds given and does nothing else, standing in for ffmpeg.
    /// Windows has no `sleep` of its own, and the one Git brings crashes on some runners, so there
    /// it pings this machine once a second instead.
    fn waiting_for(seconds: &str) -> Command {
        if cfg!(windows) {
            let pings = seconds.parse::<u32>().unwrap_or(0) + 1;
            let mut command = Command::new("ping");

            command.args(["-n", &pings.to_string(), "127.0.0.1"]);

            command
        } else {
            let mut command = Command::new("sleep");

            command.arg(seconds);

            command
        }
    }

    /// Puts a channel in the registry as [`held`] does, writing into the directory given.
    async fn held_in(
        registry: &LiveRegistry,
        address: &str,
        unread_for: Duration,
        keeping: Keeping,
        lasting: &str,
        directory: PathBuf,
    ) {
        let mut child = waiting_for(lasting)
            .stdout(std::process::Stdio::null())
            .kill_on_drop(true)
            .spawn()
            .expect("a stand-in for ffmpeg runs");

        if lasting == "0" {
            child.wait().await.expect("the stand-in ends");
        }

        registry.channels.lock().await.insert(
            id_of(address),
            Channel {
                directory,
                child,
                last_read: Instant::now()
                    .checked_sub(unread_for)
                    .expect("a moment in the past"),
                host: host_of(address),
                keeping,
                readers: std::collections::HashMap::new(),
            },
        );
    }

    #[test]
    fn keeps_every_segment_of_a_recording_in_a_playlist_that_ends() {
        let arguments = ffmpeg_arguments(
            "http://provider.example/timeshift/u/p/60/2026-12-04:09-00/1.ts",
            &Asking::default(),
            Path::new("/tmp/x"),
            true,
            Keeping::Everything,
        );

        assert!(arguments
            .windows(2)
            .any(|pair| pair == ["-hls_list_size", "0"]));
        assert!(arguments
            .windows(2)
            .any(|pair| pair == ["-hls_playlist_type", "event"]));
        assert!(!arguments
            .iter()
            .any(|argument| argument.contains("delete_segments")
                || argument.contains("omit_endlist")));
    }

    #[tokio::test]
    async fn makes_room_by_stopping_only_channels_nobody_is_watching() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));

        held(
            &registry,
            "http://provider.example/live/u/p/1.ts",
            Duration::from_secs(30),
            Keeping::Rolling,
            "30",
        )
        .await;
        running(&registry, "http://provider.example/live/u/p/2.ts").await;

        assert_eq!(
            registry
                .join("http://provider.example/live/u/p/3.ts", Some(3), None, None)
                .await,
            Joined {
                id: None,
                others: 2
            }
        );
        assert_eq!(
            registry
                .join("http://provider.example/live/u/p/3.ts", Some(2), None, None)
                .await,
            Joined {
                id: None,
                others: 1
            }
        );
        assert!(!registry
            .channels
            .lock()
            .await
            .contains_key(&id_of("http://provider.example/live/u/p/1.ts")));
    }

    #[tokio::test]
    async fn never_stops_a_channel_somebody_else_is_still_watching_as_another_leaves_it() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));
        let shared = "http://provider.example/live/u/p/1.ts";
        let wanted = "http://provider.example/live/u/p/2.ts";

        running(&registry, shared).await;
        registry
            .file(&id_of(shared), "index.m3u8", Some("ann"))
            .await;
        registry
            .file(&id_of(shared), "index.m3u8", Some("ben"))
            .await;

        assert_eq!(
            registry
                .join(wanted, Some(1), Some(shared), Some("ann"))
                .await,
            Joined {
                id: None,
                others: 1
            }
        );
        assert!(registry.channels.lock().await.contains_key(&id_of(shared)));
    }

    #[tokio::test]
    async fn stops_the_channel_a_viewer_leaves_where_only_they_were_watching_it() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));
        let left = "http://provider.example/live/u/p/1.ts";

        running(&registry, left).await;
        registry.file(&id_of(left), "index.m3u8", Some("ann")).await;

        assert_eq!(
            registry
                .join(
                    "http://provider.example/live/u/p/2.ts",
                    Some(1),
                    Some(left),
                    Some("ann")
                )
                .await,
            Joined {
                id: None,
                others: 0
            }
        );
    }

    #[tokio::test]
    async fn treats_a_provider_that_allows_no_streams_as_saying_nothing() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));

        held(
            &registry,
            "http://provider.example/live/u/p/1.ts",
            Duration::from_secs(30),
            Keeping::Rolling,
            "30",
        )
        .await;

        assert_eq!(
            registry
                .join("http://provider.example/live/u/p/2.ts", Some(0), None, None)
                .await,
            Joined {
                id: None,
                others: 1
            }
        );
    }

    #[tokio::test]
    async fn makes_room_from_the_channel_the_viewer_is_leaving_at_once() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));
        let leaving = "http://provider.example/live/u/p/1.ts";

        running(&registry, leaving).await;

        assert_eq!(
            registry
                .join("http://provider.example/live/u/p/2.ts", Some(1), None, None)
                .await,
            Joined {
                id: None,
                others: 1
            }
        );
        assert_eq!(
            registry
                .join(
                    "http://provider.example/live/u/p/2.ts",
                    Some(1),
                    Some(leaving),
                    None
                )
                .await,
            Joined {
                id: None,
                others: 0
            }
        );
    }

    #[tokio::test]
    async fn keeps_a_recording_its_ffmpeg_has_finished_while_it_is_watched() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));
        let recording = "http://provider.example/timeshift/u/p/60/2026-12-04:09-00/1.ts";
        let live = "http://provider.example/live/u/p/1.ts";
        let whole = a_directory("whole");

        std::fs::write(
            whole.join("index.m3u8"),
            "#EXTM3U\n#EXTINF:2.000000,\nsegment000000.ts\n#EXT-X-ENDLIST\n",
        )
        .expect("a playlist");

        held_in(
            &registry,
            recording,
            Duration::ZERO,
            Keeping::Everything,
            "0",
            whole.clone(),
        )
        .await;
        held(&registry, live, Duration::ZERO, Keeping::Rolling, "0").await;

        for _ in 0..100 {
            registry.sweep().await;

            if !registry.channels.lock().await.contains_key(&id_of(live)) {
                break;
            }

            tokio::time::sleep(Duration::from_millis(100)).await;
        }

        let channels = registry.channels.lock().await;

        assert!(channels.contains_key(&id_of(recording)));
        assert!(!channels.contains_key(&id_of(live)));
    }

    #[tokio::test]
    async fn makes_a_recording_cut_off_part_way_afresh_rather_than_playing_what_was_cut() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));
        let recording = "http://provider.example/timeshift/u/p/60/2026-12-04:09-00/1.ts";
        let cut = a_directory("cut");

        std::fs::write(
            cut.join("index.m3u8"),
            "#EXTM3U\n#EXTINF:2.000000,\nsegment000000.ts\n",
        )
        .expect("a playlist");

        held_in(
            &registry,
            recording,
            Duration::ZERO,
            Keeping::Everything,
            "0",
            cut.clone(),
        )
        .await;
        registry.sweep().await;

        assert!(!registry
            .channels
            .lock()
            .await
            .contains_key(&id_of(recording)));
    }

    #[tokio::test]
    async fn stops_making_a_recording_nobody_has_read_for_a_minute() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));
        let left = "http://provider.example/timeshift/u/p/180/2026-12-04:09-00/1.ts";
        let watched = "http://provider.example/timeshift/u/p/60/2026-12-04:12-00/2.ts";

        held(
            &registry,
            left,
            Duration::from_secs(61),
            Keeping::Everything,
            "30",
        )
        .await;
        held(
            &registry,
            watched,
            Duration::ZERO,
            Keeping::Everything,
            "30",
        )
        .await;
        registry.sweep().await;

        let channels = registry.channels.lock().await;

        assert!(!channels.contains_key(&id_of(left)));
        assert!(channels.contains_key(&id_of(watched)));
    }

    #[test]
    fn reads_h264_from_a_transport_stream_that_names_it_twice() {
        assert!(names_h264("h264\nh264\n"));
        assert!(names_h264("h264\n"));
        assert!(!names_h264("mpeg2video\nmpeg2video\n"));
        assert!(!names_h264(""));
    }

    #[test]
    fn starts_after_three_seconds_of_the_stream_in_two_second_segments() {
        let arguments = ffmpeg_arguments(
            "http://provider.example/live/u/p/1.ts",
            &Asking::default(),
            Path::new("/tmp/x"),
            true,
            Keeping::Rolling,
        );
        let analyses = arguments
            .windows(2)
            .position(|pair| pair == ["-analyzeduration", "3000000"])
            .expect("an analysis window");

        assert!(
            analyses
                < arguments
                    .iter()
                    .position(|argument| argument == "-i")
                    .expect("an input")
        );
        assert!(!arguments
            .iter()
            .any(|argument| argument == "-hls_init_time"));
        assert!(arguments.windows(2).any(|pair| pair == ["-hls_time", "2"]));
        assert!(arguments
            .windows(2)
            .any(|pair| pair == ["-hls_list_size", "16"]));
    }

    #[test]
    fn knows_a_stream_by_its_host_alone() {
        assert_eq!(
            host_of("http://Provider.example:8080/live/u/p/1.ts"),
            "provider.example:8080"
        );
        assert_eq!(
            host_of("https://user:secret@a.example/x.m3u8?token=1"),
            "a.example"
        );
        assert_eq!(host_of("udp://239.0.0.1:1234"), "239.0.0.1:1234");
        assert_eq!(host_of("rtsp://b.example#x"), "b.example");
    }

    #[tokio::test]
    async fn joins_a_running_channel_without_starting_one() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));
        let address = "http://provider.example/live/u/p/1.ts";

        running(&registry, address).await;

        assert_eq!(
            registry.join(address, None, None, None).await,
            Joined {
                id: Some(id_of(address)),
                others: 0
            }
        );
    }

    #[tokio::test]
    async fn stops_every_channel_so_none_outlives_the_service() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));

        running(&registry, "http://provider.example/live/u/p/1.ts").await;
        running(&registry, "http://elsewhere.example/live.ts").await;

        registry.stop_all().await;

        assert!(registry.channels.lock().await.is_empty());
        assert_eq!(
            registry
                .join("http://provider.example/live/u/p/2.ts", None, None, None)
                .await,
            Joined {
                id: None,
                others: 0
            }
        );
    }

    #[tokio::test]
    async fn counts_the_channels_running_from_the_same_host() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));

        running(&registry, "http://provider.example/live/u/p/1.ts").await;
        running(&registry, "http://provider.example/live/u/p/2.ts").await;
        running(&registry, "http://elsewhere.example/live.ts").await;

        assert_eq!(
            registry
                .join("http://provider.example/live/u/p/3.ts", None, None, None)
                .await,
            Joined {
                id: None,
                others: 2
            }
        );
        assert_eq!(
            registry
                .join("http://quiet.example/live.ts", None, None, None)
                .await,
            Joined {
                id: None,
                others: 0
            }
        );
    }

    #[test]
    fn lets_tls_open_the_http_proxy_protocol() {
        assert!(super::PROTOCOLS
            .split(',')
            .any(|protocol| protocol == "httpproxy"));
    }

    #[test]
    fn limits_the_protocols_a_stream_may_open() {
        let arguments = ffmpeg_arguments(
            "https://a.example/live.m3u8",
            &Asking::default(),
            Path::new("/tmp/x"),
            true,
            Keeping::Rolling,
        );
        let at = arguments
            .iter()
            .position(|argument| argument == "-protocol_whitelist")
            .expect("a protocol whitelist");

        assert!(
            at < arguments
                .iter()
                .position(|argument| argument == "-i")
                .expect("an input")
        );
        assert!(!arguments[at + 1]
            .split(',')
            .any(|protocol| protocol == "file"));
        assert!(arguments[at + 1]
            .split(',')
            .any(|protocol| protocol == "https"));
    }

    #[test]
    fn keeps_one_stream_under_one_id() {
        assert_eq!(
            id_of("https://a.example/live.ts"),
            id_of("https://a.example/live.ts")
        );
        assert_ne!(
            id_of("https://a.example/live.ts"),
            id_of("https://b.example/live.ts")
        );
        assert_eq!(id_of("https://a.example/live.ts").len(), 24);
    }

    #[test]
    fn serves_only_files_inside_a_channel() {
        assert!(is_one_file("index.m3u8"));
        assert!(is_one_file("segment000001.ts"));
        assert!(!is_one_file("../secret"));
        assert!(!is_one_file("/etc/passwd"));
        assert!(!is_one_file(""));
    }

    #[test]
    fn copies_h264_and_encodes_anything_else() {
        let asking = Asking {
            user_agent: Some("Enigma2".into()),
            referrer: None,
            proxy: Some("http://gluetun:8888".into()),
        };
        let copied = ffmpeg_arguments(
            "https://a.example/x.ts",
            &asking,
            Path::new("/tmp/x"),
            true,
            Keeping::Rolling,
        );
        let encoded = ffmpeg_arguments(
            "http://tuner/auto/v5.1",
            &Asking::default(),
            Path::new("/tmp/x"),
            false,
            Keeping::Rolling,
        );

        assert!(copied.windows(2).any(|pair| pair == ["-c:v", "copy"]));
        assert!(encoded.windows(2).any(|pair| pair == ["-c:v", "libx264"]));
        assert!(encoded.iter().any(|argument| argument.starts_with("yadif")));
        assert!(copied.windows(2).any(|pair| pair == ["-reconnect", "1"]));
        assert!(copied
            .windows(2)
            .any(|pair| pair == ["-user_agent", "Enigma2"]));
    }

    #[tokio::test]
    async fn refuses_an_address_that_is_not_a_network_stream() {
        let registry = LiveRegistry::new("ffmpeg".into(), "ffprobe".into(), PathBuf::from("/tmp"));

        assert!(registry
            .start("/etc/passwd", &Asking::default(), Keeping::Rolling)
            .await
            .is_err());
        assert!(registry
            .start("file:///etc/passwd", &Asking::default(), Keeping::Rolling)
            .await
            .is_err());
    }
}
