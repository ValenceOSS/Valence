//! Which pictures a graphics chip can be trusted to decode.
//!
//! A chip's decoder takes the common shapes of each codec and nothing else, and asking it for
//! another does not fail: on an Intel iGPU a ten-bit 4:4:4 H.264 episode decodes on the device into
//! frames of green blocks, which a preview, a sheet and a transcoded film all faithfully show. The
//! bit depths a device proved it can carry say nothing about this, since the proof was an HEVC
//! picture. So a picture is decoded on the device only where every decoder of its codec takes it —
//! 4:2:0, and eight bits for H.264 — and by the processor otherwise, which decodes anything ffmpeg
//! does before the frames go up to the device to be encoded.
//!
//! Nor does every chip decode every codec. An Intel chip older than Tiger Lake has no AV1 decoder,
//! and none since Ice Lake decodes MPEG-4 Part 2, the `Xvid` and `DivX` of older rips; handed either,
//! the chip fails on every packet rather than once. So each backend is asked, when
//! the machine is probed, to decode a few frames of each codec at each depth, and a codec it would
//! not decode goes to the processor like a shape no decoder takes.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{LazyLock, PoisonError, RwLock};

use serde::{Deserialize, Serialize};
use tokio::process::Command;

use crate::media::bit_depth_from_pix_fmt;
use crate::transcode_plan::HardwareAccel;

/// How the names of the 4:2:0 pixel formats begin, the only chroma every hardware decoder takes.
const FOUR_TWO_ZERO: [&str; 6] = ["yuv420p", "yuvj420p", "nv12", "nv21", "p010", "p016"];

/// One codec at one depth, and how a few frames of it are made for a backend to decode.
struct DecodeProbe {
    codec: &'static str,
    bit_depth: u8,
    encoder: &'static str,
    pixel_format: &'static str,
}

/// The codecs and depths a backend is asked to decode, each made by a software encoder that
/// Valence's own ffmpeg carries.
const DECODE_PROBES: [DecodeProbe; 9] = [
    DecodeProbe {
        codec: "h264",
        bit_depth: 8,
        encoder: "libx264",
        pixel_format: "yuv420p",
    },
    DecodeProbe {
        codec: "hevc",
        bit_depth: 8,
        encoder: "libx265",
        pixel_format: "yuv420p",
    },
    DecodeProbe {
        codec: "hevc",
        bit_depth: 10,
        encoder: "libx265",
        pixel_format: "yuv420p10le",
    },
    DecodeProbe {
        codec: "vp9",
        bit_depth: 8,
        encoder: "libvpx-vp9",
        pixel_format: "yuv420p",
    },
    DecodeProbe {
        codec: "vp9",
        bit_depth: 10,
        encoder: "libvpx-vp9",
        pixel_format: "yuv420p10le",
    },
    DecodeProbe {
        codec: "av1",
        bit_depth: 8,
        encoder: "libsvtav1",
        pixel_format: "yuv420p",
    },
    DecodeProbe {
        codec: "av1",
        bit_depth: 10,
        encoder: "libsvtav1",
        pixel_format: "yuv420p10le",
    },
    DecodeProbe {
        codec: "mpeg2video",
        bit_depth: 8,
        encoder: "mpeg2video",
        pixel_format: "yuv420p",
    },
    DecodeProbe {
        codec: "mpeg4",
        bit_depth: 8,
        encoder: "mpeg4",
        pixel_format: "yuv420p",
    },
];

/// One codec at one depth, on one backend, as this machine answered.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VerifiedDecoder {
    pub accel: HardwareAccel,
    pub codec: String,
    pub bit_depth: u8,
    pub works: bool,
    /// What ffmpeg said, where it would not decode.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

/// What a backend on one graphics device would not decode.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Refusal {
    /// The device it was asked on, as the backends are pointed at it.
    device: String,
    answer: VerifiedDecoder,
}

/// The codecs and depths a backend on each graphics device of this machine would not decode, once
/// it has been asked. Kept by device, since one card's decoder says nothing about another's: an
/// older Intel chip beside an AMD card refuses AV1 on the same backend the card decodes it on.
static REFUSED: LazyLock<RwLock<Vec<Refusal>>> = LazyLock::new(|| RwLock::new(Vec::new()));

/// Keeps what a backend on a device would not decode, so every later picture of that codec and
/// depth on it is decoded by the processor.
///
/// # Arguments
///
/// * `device` - The device the backends were asked on.
/// * `found` - What the backends answered.
pub fn remember(device: &str, found: &[VerifiedDecoder]) {
    let mut refused = REFUSED.write().unwrap_or_else(PoisonError::into_inner);

    for answer in found.iter().filter(|answer| !answer.works) {
        if !refused.iter().any(|known| {
            known.device == device
                && known.answer.accel == answer.accel
                && known.answer.codec == answer.codec
                && known.answer.bit_depth == answer.bit_depth
        }) {
            refused.push(Refusal {
                device: device.to_owned(),
                answer: answer.clone(),
            });
        }
    }
}

/// What this machine's backends would not decode, as far as they have been asked.
fn refused_now() -> Vec<Refusal> {
    REFUSED
        .read()
        .unwrap_or_else(PoisonError::into_inner)
        .clone()
}

/// Whether a refusal is of this codec, on this device and backend or, where either is not named,
/// on any.
fn refuses_on(
    refusal: &Refusal,
    device: Option<&str>,
    accel: Option<HardwareAccel>,
    codec: &str,
) -> bool {
    refusal.answer.codec == codec
        && device.is_none_or(|device| refusal.device == device)
        && accel.is_none_or(|accel| refusal.answer.accel == accel)
}

/// Whether a backend was found unable to decode a codec at some depth, which only reading the
/// picture's pixel format can settle for any one file.
///
/// # Arguments
///
/// * `device` - The device, or nothing for whichever the picture is decoded on.
/// * `accel` - The backend, or nothing for whichever is chosen.
/// * `codec` - The codec, as ffprobe names it.
#[must_use]
pub fn refuses_any(device: Option<&str>, accel: Option<HardwareAccel>, codec: &str) -> bool {
    refused_now()
        .iter()
        .any(|refusal| refuses_on(refusal, device, accel, codec))
}

/// Whether a graphics chip can decode a picture of this codec and pixel format.
///
/// A picture whose pixel format is not known is taken to be decodable, which is what every
/// picture was taken to be before this was asked, unless its backend would not decode its codec
/// even at eight bits.
///
/// # Arguments
///
/// * `device` - The device decoding it, or nothing for whichever it is decoded on.
/// * `accel` - The backend decoding it, or nothing for whichever is chosen.
/// * `codec` - The codec, as ffprobe names it, where it is known.
/// * `pixel_format` - The pixel format, as ffprobe names it, where it is known.
#[must_use]
pub fn device_decodes(
    device: Option<&str>,
    accel: Option<HardwareAccel>,
    codec: Option<&str>,
    pixel_format: Option<&str>,
) -> bool {
    decodes_given(&refused_now(), device, accel, codec, pixel_format)
}

/// Whether a graphics chip can decode a picture, given what this machine's backends refused.
fn decodes_given(
    refused: &[Refusal],
    device: Option<&str>,
    accel: Option<HardwareAccel>,
    codec: Option<&str>,
    pixel_format: Option<&str>,
) -> bool {
    let depth = pixel_format.and_then(bit_depth_from_pix_fmt).unwrap_or(8);

    if let Some(codec) = codec {
        if refused.iter().any(|refusal| {
            refuses_on(refusal, device, accel, codec) && refusal.answer.bit_depth == depth
        }) {
            return false;
        }
    }

    let Some(format) = pixel_format else {
        return true;
    };

    if !FOUR_TWO_ZERO
        .iter()
        .any(|prefix| format.starts_with(prefix))
    {
        return false;
    }

    codec != Some("h264") || bit_depth_from_pix_fmt(format).is_none_or(|depth| depth <= 8)
}

/// The arguments that make a few frames of a codec at a depth in software, for a backend to be
/// asked to decode.
///
/// Made at a frame rate a film has. At four frames a second, `VideoToolbox` refuses an MPEG-4
/// Part 2 picture it decodes at twenty-five, and a refusal the files would never meet sends every
/// one of them to the processor.
///
/// # Arguments
///
/// * `encoder` - The software encoder.
/// * `pixel_format` - The pixel format, which sets the depth.
/// * `sample` - Where the frames are written.
#[must_use]
pub fn sample_arguments(encoder: &str, pixel_format: &str, sample: &Path) -> Vec<String> {
    let mut arguments: Vec<String> = [
        "-hide_banner",
        "-nostdin",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "lavfi",
        "-i",
        "testsrc2=size=320x240:rate=25",
        "-frames:v",
        "8",
        "-c:v",
        encoder,
        "-pix_fmt",
        pixel_format,
    ]
    .iter()
    .map(|argument| (*argument).to_owned())
    .collect();

    arguments.push(sample.to_string_lossy().into_owned());
    arguments
}

/// The arguments that decode a sample on a backend's device exactly as a session would, keeping
/// the frames there, and fail at the first frame it will not decode.
///
/// # Arguments
///
/// * `accel` - The backend.
/// * `device` - The device it is pointed at.
/// * `sample` - The frames to decode.
///
/// # Returns
///
/// The arguments, or nothing where the backend decodes nothing on a device here.
#[must_use]
pub fn decode_probe_arguments(
    accel: HardwareAccel,
    device: &str,
    sample: &Path,
) -> Option<Vec<String>> {
    let pipeline = accel.pipeline()?;
    let mut arguments: Vec<String> = ["-hide_banner", "-nostdin", "-loglevel", "error", "-xerror"]
        .iter()
        .map(|argument| (*argument).to_owned())
        .collect();

    arguments.extend(accel.device_arguments(device));
    arguments.push("-hwaccel".to_owned());
    arguments.push(pipeline.decodes_with.to_owned());
    arguments.extend(accel.decoder_device_arguments(device));
    arguments.push("-hwaccel_output_format".to_owned());
    arguments.push(pipeline.decoded_format.to_owned());
    arguments.push("-i".to_owned());
    arguments.push(sample.to_string_lossy().into_owned());
    arguments.extend(
        ["-f", "null", "-"]
            .iter()
            .map(|argument| (*argument).to_owned()),
    );

    Some(arguments)
}

/// How many times the decoders have been asked, so each asking writes samples of its own.
static ASKINGS: AtomicU64 = AtomicU64::new(0);

/// Where a sample of a codec at a depth is written while it is decoded.
///
/// Named for the asking as well as the process: two devices can be asked at once, and one asking
/// removing the sample the other is about to decode would be kept as a refusal until restart.
fn sample_path(asking: u64, probe: &DecodeProbe) -> PathBuf {
    std::env::temp_dir().join(format!(
        "valence-decode-{}-{asking}-{}-{}.mkv",
        std::process::id(),
        probe.codec,
        probe.bit_depth
    ))
}

/// Runs ffmpeg with these arguments, killing it where it has not finished by the deadline, so a
/// driver that hangs while opening its device cannot hold start-up.
///
/// # Returns
///
/// How it exited and what it printed, or why it could not be run or did not finish.
async fn finished_within(
    ffmpeg: &str,
    arguments: &[String],
    deadline: std::time::Duration,
) -> Result<std::process::Output, String> {
    tokio::time::timeout(
        deadline,
        Command::new(ffmpeg)
            .args(arguments)
            .kill_on_drop(true)
            .output(),
    )
    .await
    .map_err(|_elapsed| {
        format!(
            "ffmpeg did not finish within {} seconds",
            deadline.as_secs()
        )
    })?
    .map_err(|failure| failure.to_string())
}

/// Whether ffmpeg made a sample with these arguments.
///
/// Judged by how it exited alone: an encoder such as SVT-AV1 writes its own banner whatever level
/// ffmpeg is told to log at, so a sample made perfectly well is never silent.
async fn makes_sample(ffmpeg: &str, arguments: &[String]) -> bool {
    finished_within(ffmpeg, arguments, crate::capability::PROBE_DEADLINE)
        .await
        .is_ok_and(|output| output.status.success())
}

/// Whether ffmpeg decoded with these arguments cleanly, complaining of nothing at the error level
/// it was told to keep to.
///
/// libva announces the driver it opens on stderr whatever the level, so that is not taken for a
/// complaint: counting it as one refused every codec on `QSV`, which opens its driver by name.
///
/// # Returns
///
/// Nothing where it decoded, or what ffmpeg said where it would not.
async fn decodes_cleanly(ffmpeg: &str, arguments: &[String]) -> Result<(), String> {
    let output = finished_within(ffmpeg, arguments, crate::capability::PROBE_DEADLINE).await?;

    verdict(
        output.status.success(),
        &String::from_utf8_lossy(&output.stderr),
    )
}

/// Whether a decode worked, from how ffmpeg exited and what it printed.
///
/// # Returns
///
/// Nothing where it decoded, or what ffmpeg said where it would not.
fn verdict(exited_cleanly: bool, stderr: &str) -> Result<(), String> {
    match (exited_cleanly, crate::capability::complaint(stderr)) {
        (true, None) => Ok(()),
        (_, Some(reason)) => Err(reason),
        (false, None) => Err("ffmpeg stopped without saying why".to_owned()),
    }
}

/// Asks each backend to decode a few frames of each codec at each depth on its device, and keeps
/// what it would not, so those pictures are decoded by the processor instead.
///
/// A codec whose sample this ffmpeg cannot make is not asked about, and stays decoded on the
/// device as it was.
///
/// # Arguments
///
/// * `ffmpeg` - The ffmpeg to run.
/// * `device` - The device the backends are pointed at.
/// * `accels` - The backends this machine proved it can encode with.
pub async fn verify_decoders(
    ffmpeg: &str,
    device: &str,
    accels: &[HardwareAccel],
) -> Vec<VerifiedDecoder> {
    let mut found = Vec::new();

    if !accels.iter().any(|accel| accel.pipeline().is_some()) {
        return found;
    }

    let asking = ASKINGS.fetch_add(1, Ordering::Relaxed);

    for probe in &DECODE_PROBES {
        let sample = sample_path(asking, probe);

        if !makes_sample(
            ffmpeg,
            &sample_arguments(probe.encoder, probe.pixel_format, &sample),
        )
        .await
        {
            let _ = tokio::fs::remove_file(&sample).await;

            continue;
        }

        for accel in accels {
            let Some(arguments) = decode_probe_arguments(*accel, device, &sample) else {
                continue;
            };

            let answer = decodes_cleanly(ffmpeg, &arguments).await;

            found.push(VerifiedDecoder {
                accel: *accel,
                codec: probe.codec.to_owned(),
                bit_depth: probe.bit_depth,
                works: answer.is_ok(),
                reason: answer.err(),
            });
        }

        let _ = tokio::fs::remove_file(&sample).await;
    }

    report(device, &found);
    remember(device, &found);

    found
}

/// Writes what a backend would not decode to the log, once per codec and depth.
fn report(device: &str, found: &[VerifiedDecoder]) {
    let on = if device.is_empty() {
        String::new()
    } else {
        format!(" on {device}")
    };

    for refusal in found.iter().filter(|answer| !answer.works) {
        tracing::info!(
            target: "capabilities",
            "{:?}{on} cannot decode {}-bit {}, so the processor decodes those pictures: {}",
            refusal.accel,
            refusal.bit_depth,
            refusal.codec,
            refusal.reason.as_deref().unwrap_or("no reason given")
        );
    }
}

/// The codec and pixel format of a file's first picture, read from its header alone.
///
/// Asked only of a session about to decode on the device, so a film the device can decode
/// starts as quickly as it did, and one it cannot is caught before its first segment.
///
/// # Arguments
///
/// * `ffprobe` - The ffprobe to run.
/// * `path` - The file.
///
/// # Returns
///
/// The codec and the pixel format, or nothing where ffprobe could not say.
pub async fn picture_format_of(ffprobe: &str, path: &Path) -> Option<(String, String)> {
    let output = Command::new(ffprobe)
        .args([
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=codec_name,pix_fmt",
            "-of",
            "csv=p=0",
        ])
        .arg(path)
        .kill_on_drop(true)
        .output()
        .await
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let answer = String::from_utf8_lossy(&output.stdout);
    let mut fields = answer.lines().next()?.split(',');
    let codec = fields.next()?.trim();
    let format = fields.next()?.trim();

    (!codec.is_empty() && !format.is_empty()).then(|| (codec.to_owned(), format.to_owned()))
}

#[cfg(test)]
mod tests {
    use std::path::Path;

    use super::{
        decode_probe_arguments, decodes_given, device_decodes, sample_arguments, sample_path,
        verdict, Refusal, VerifiedDecoder, DECODE_PROBES,
    };
    use crate::transcode_plan::HardwareAccel;

    const CARD: &str = "/dev/dri/renderD128";

    /// A refusal of a codec at a depth on a backend of a device.
    fn refused(device: &str, accel: HardwareAccel, codec: &str, bit_depth: u8) -> Refusal {
        Refusal {
            device: device.to_owned(),
            answer: VerifiedDecoder {
                accel,
                codec: codec.to_owned(),
                bit_depth,
                works: false,
                reason: None,
            },
        }
    }

    #[test]
    fn decodes_the_common_shapes_on_the_device() {
        let vaapi = Some(HardwareAccel::Vaapi);

        assert!(device_decodes(None, vaapi, Some("h264"), Some("yuv420p")));
        assert!(device_decodes(None, vaapi, Some("h264"), Some("yuvj420p")));
        assert!(device_decodes(
            None,
            vaapi,
            Some("hevc"),
            Some("yuv420p10le")
        ));
        assert!(device_decodes(None, vaapi, Some("hevc"), Some("p010le")));
        assert!(device_decodes(
            None,
            vaapi,
            Some("av1"),
            Some("yuv420p10le")
        ));
        assert!(device_decodes(None, vaapi, Some("h264"), Some("nv12")));
    }

    #[test]
    fn decodes_ten_bit_h264_and_anything_but_four_two_zero_on_the_processor() {
        let vaapi = Some(HardwareAccel::Vaapi);

        assert!(!device_decodes(
            None,
            vaapi,
            Some("h264"),
            Some("yuv444p10le")
        ));
        assert!(!device_decodes(
            None,
            vaapi,
            Some("h264"),
            Some("yuv420p10le")
        ));
        assert!(!device_decodes(None, vaapi, Some("h264"), Some("yuv422p")));
        assert!(!device_decodes(None, vaapi, Some("hevc"), Some("yuv444p")));
        assert!(!device_decodes(
            None,
            vaapi,
            Some("hevc"),
            Some("yuv422p10le")
        ));
        assert!(!device_decodes(None, vaapi, None, Some("gbrp")));
    }

    #[test]
    fn takes_a_picture_it_knows_nothing_of_to_be_decodable() {
        assert!(device_decodes(
            None,
            Some(HardwareAccel::Vaapi),
            Some("h264"),
            None
        ));
        assert!(device_decodes(None, None, None, None));
    }

    #[test]
    fn decodes_a_codec_its_backend_refused_on_the_processor() {
        let found = [
            refused(CARD, HardwareAccel::Vaapi, "av1", 8),
            refused(CARD, HardwareAccel::Vaapi, "av1", 10),
        ];
        let vaapi = Some(HardwareAccel::Vaapi);

        assert!(!decodes_given(
            &found,
            Some(CARD),
            vaapi,
            Some("av1"),
            Some("yuv420p10le")
        ));
        assert!(!decodes_given(
            &found,
            Some(CARD),
            vaapi,
            Some("av1"),
            Some("yuv420p")
        ));
        assert!(!decodes_given(&found, Some(CARD), vaapi, Some("av1"), None));
        assert!(decodes_given(
            &found,
            Some(CARD),
            vaapi,
            Some("hevc"),
            Some("yuv420p10le")
        ));
    }

    #[test]
    fn decodes_on_another_backend_what_one_refused_where_the_backend_is_named() {
        let found = [refused(CARD, HardwareAccel::Vaapi, "av1", 10)];

        assert!(decodes_given(
            &found,
            Some(CARD),
            Some(HardwareAccel::Nvenc),
            Some("av1"),
            Some("yuv420p10le")
        ));
        assert!(!decodes_given(
            &found,
            Some(CARD),
            None,
            Some("av1"),
            Some("yuv420p10le")
        ));
    }

    #[test]
    fn decodes_on_the_device_a_depth_its_backend_took() {
        let found = [refused(CARD, HardwareAccel::Vaapi, "hevc", 10)];
        let vaapi = Some(HardwareAccel::Vaapi);

        assert!(decodes_given(
            &found,
            Some(CARD),
            vaapi,
            Some("hevc"),
            Some("yuv420p")
        ));
        assert!(!decodes_given(
            &found,
            Some(CARD),
            vaapi,
            Some("hevc"),
            Some("yuv420p10le")
        ));
    }

    #[test]
    fn holds_a_refusal_against_only_the_device_that_refused() {
        let found = [refused(CARD, HardwareAccel::Vaapi, "av1", 8)];
        let vaapi = Some(HardwareAccel::Vaapi);

        assert!(decodes_given(
            &found,
            Some("/dev/dri/renderD129"),
            vaapi,
            Some("av1"),
            Some("yuv420p")
        ));
        assert!(!decodes_given(
            &found,
            Some(CARD),
            vaapi,
            Some("av1"),
            Some("yuv420p")
        ));
        assert!(!decodes_given(
            &found,
            None,
            vaapi,
            Some("av1"),
            Some("yuv420p")
        ));
    }

    #[test]
    fn writes_the_samples_of_each_asking_apart() {
        let Some(probe) = DECODE_PROBES.first() else {
            panic!("there are decode probes");
        };

        assert_ne!(sample_path(1, probe), sample_path(2, probe));
    }

    #[test]
    fn makes_a_sample_of_the_codec_and_depth_in_software() {
        let arguments = sample_arguments("libsvtav1", "yuv420p10le", Path::new("/tmp/a.mkv"));

        assert!(arguments
            .windows(2)
            .any(|pair| pair == ["-c:v", "libsvtav1"]));
        assert!(arguments
            .windows(2)
            .any(|pair| pair == ["-pix_fmt", "yuv420p10le"]));
        assert!(arguments
            .iter()
            .any(|argument| argument.ends_with("rate=25")));
        assert_eq!(arguments.last().map(String::as_str), Some("/tmp/a.mkv"));
    }

    #[test]
    fn decodes_a_sample_on_the_device_as_a_session_would_and_stops_at_the_first_error() {
        let Some(arguments) = decode_probe_arguments(
            HardwareAccel::Vaapi,
            "/dev/dri/renderD128",
            Path::new("/a.mkv"),
        ) else {
            panic!("VAAPI decodes on a device");
        };

        assert!(arguments
            .windows(2)
            .any(|pair| pair == ["-hwaccel", "vaapi"]));
        assert!(arguments
            .windows(2)
            .any(|pair| pair == ["-hwaccel_output_format", "vaapi"]));
        assert!(arguments.iter().any(|argument| argument == "-xerror"));
        assert!(arguments.windows(2).any(|pair| pair == ["-i", "/a.mkv"]));
    }

    #[test]
    fn takes_libva_announcing_its_driver_for_no_complaint() {
        assert_eq!(
            verdict(
                true,
                "libva info: VA-API version 1.24.0\nlibva info: va_openDriver() returns 0\n"
            ),
            Ok(())
        );
    }

    #[test]
    fn refuses_with_what_ffmpeg_said() {
        assert_eq!(
            verdict(
                false,
                "libva info: VA-API version 1.24.0\n[mpeg4 @ 0x556e8a62a940] No support for codec mpeg4 profile 0.\n"
            ),
            Err("No support for codec mpeg4 profile 0.".to_owned())
        );
        assert!(verdict(false, "").is_err());
    }

    #[test]
    fn decodes_nothing_on_a_backend_without_a_device_pipeline() {
        assert!(decode_probe_arguments(
            HardwareAccel::None,
            "/dev/dri/renderD128",
            Path::new("/a.mkv")
        )
        .is_none());
    }

    /// A probe that never finishes is given up on once its deadline passes, and says so, rather
    /// than holding start-up.
    #[cfg(unix)]
    #[tokio::test]
    async fn gives_up_on_a_probe_that_never_finishes() {
        let started = std::time::Instant::now();
        let answer = super::finished_within(
            "sleep",
            &["30".to_owned()],
            std::time::Duration::from_millis(100),
        )
        .await;

        assert!(answer.is_err_and(|reason| reason.contains("did not finish")));
        assert!(started.elapsed() < std::time::Duration::from_secs(5));
        assert!(
            super::finished_within("true", &[], std::time::Duration::from_secs(5))
                .await
                .is_ok_and(|output| output.status.success())
        );
    }
}
