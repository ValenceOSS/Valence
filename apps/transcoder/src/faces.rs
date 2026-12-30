//! Which of a film's cast is on screen, and when.
//!
//! A keyframe is read every few seconds, the faces in it are found, and each is
//! held against the photos of the people known to be in the film. Only that
//! film's cast is ever compared, a face that is none of them is dropped, and
//! nothing about any face is kept: the answer is who was seen, when, and how
//! sure of it this is.
//!
//! The work is arithmetic on the processor and nothing else, one core of it at
//! a time, so it asks nothing of a graphics chip.
#![allow(
    clippy::cast_precision_loss,
    reason = "a picture's size is far inside float precision"
)]

use std::path::Path;
use std::process::Stdio;

use base64::Engine;
use serde::{Deserialize, Serialize};
use thiserror::Error;
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::process::Command;
use tokio::sync::{mpsc, oneshot};

use crate::face_models::{
    face_model_files, load_face_models, FaceModelError, FaceModels, FACE_SIZE, LOOKED_AT,
};
use crate::face_shapes::{
    at_length_one, faces_in, likeness, one_box_each, Alignment, Face, Grid, Picture,
};

/// The lane this work queues in.
pub const FACES: &str = "faces";

/// How large a request may be, for the photos of a large cast.
pub const MOST_REQUEST_BYTES: usize = 32 * 1024 * 1024;

/// The width and height of the picture faces are cut out of, twice that of the
/// one they are looked for in, so a small face keeps its detail.
const READ_AT: usize = LOOKED_AT * 2;

const PICTURE_BYTES: usize = READ_AT * READ_AT * 3;

/// How tall a face must be, in the picture read, to say whose it is.
const SMALLEST_FACE: f32 = 40.0;

/// The least alike a face may be to a photo and still be worth telling the
/// server about.
const LEAST_ALIKE: f32 = 0.36;

const PHOTO_FORMATS: &str = "jpeg_pipe,png_pipe,webp_pipe";

/// How many pictures wait to be looked at, so reading never runs far ahead.
const PICTURES_AHEAD: usize = 2;

/// Somebody who may be on screen.
#[derive(Debug, Clone, Deserialize)]
pub struct KnownPerson {
    pub id: String,
    /// A photo of them, as base64.
    pub photo: String,
}

/// What a caller asks to be looked through, and for whom.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FacesRequest {
    #[serde(deserialize_with = "crate::path_map::deserialize_input")]
    pub input_path: String,
    /// How far apart the pictures looked at are.
    pub every_seconds: f64,
    pub people: Vec<KnownPerson>,
    /// Which of the server's jobs asked for this, where one did.
    #[serde(default)]
    pub correlation_id: Option<String>,
}

/// Somebody seen in one picture.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Sighting {
    pub person_id: String,
    pub seconds: f64,
    /// How alike the face and the photo are, up to one.
    pub likeness: f32,
}

/// Everybody seen, in the order they were.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FoundFaces {
    pub pictures: usize,
    pub sightings: Vec<Sighting>,
}

/// A look through a film, on the queue.
#[derive(Debug)]
pub struct FacesJob {
    subject: String,
}

impl FacesJob {
    /// A job looking through the given subject, named as a person would
    /// recognise it.
    #[must_use]
    pub fn new(subject: impl Into<String>) -> Self {
        Self {
            subject: subject.into(),
        }
    }
}

impl crate::queue::Job for FacesJob {
    fn kind(&self) -> &'static str {
        FACES
    }

    fn subject(&self) -> String {
        self.subject.clone()
    }
}

/// Why nobody could be looked for.
#[derive(Debug, Error)]
pub enum FacesError {
    #[error(transparent)]
    Models(#[from] FaceModelError),
    #[error("could not start ffmpeg: {0}")]
    Spawn(std::io::Error),
    #[error("could not read what ffmpeg drew: {0}")]
    Read(std::io::Error),
    #[error("ffmpeg could not read the file, and stopped with {0}")]
    Unreadable(std::process::ExitStatus),
    #[error("a picture could not be looked at: {0}")]
    Look(String),
    #[error("the file stopped being readable part way, and ffmpeg stopped with {0}")]
    Interrupted(std::process::ExitStatus),
    #[error("the looking itself did not finish")]
    Abandoned,
}

/// Fits a picture of any shape into the top left of the square looked at, as it
/// is shown rather than as it is stored, since a face squashed by the shape of
/// its pixels is not like its photo.
fn fitted() -> String {
    format!("scale='max(2,min({READ_AT},{READ_AT}*dar))':'max(2,min({READ_AT},{READ_AT}/dar))',pad={READ_AT}:{READ_AT}:0:0,setsar=1")
}

/// The ffmpeg arguments that draw a keyframe every so often.
///
/// Only keyframes are decoded, and `select` lets one through once enough time
/// has gone by since the last. `showinfo` says when each was, on stderr, in the
/// order they are drawn on stdout.
#[must_use]
pub fn scan_arguments(input_path: &str, every_seconds: f64) -> Vec<String> {
    crate::joined_input::opened(
        [
            "-hide_banner",
            "-nostats",
            "-loglevel",
            "info",
            "-nostdin",
            "-threads",
            "1",
            "-skip_frame",
            "nokey",
            "-i",
            input_path,
            "-map",
            "0:V:0",
            "-an",
            "-sn",
            "-dn",
            "-vf",
            &format!(
                "select='isnan(prev_selected_t)+gte(t-prev_selected_t\\,{every_seconds:.3})',showinfo=checksum=0,{}",
                fitted()
            ),
            "-fps_mode",
            "passthrough",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "bgr24",
            "-",
        ]
        .map(str::to_owned)
        .to_vec(),
    )
}

/// Reads when a picture was from the line `showinfo` wrote about it.
#[must_use]
pub fn time_in(line: &str) -> Option<f64> {
    if !line.contains("Parsed_showinfo") {
        return None;
    }

    line.split_once("pts_time:")?
        .1
        .split_whitespace()
        .next()?
        .parse()
        .ok()
}

/// Lays a square picture out as the models read one, each colour on its own and
/// a row at a time.
fn laid_out(size: usize, at: impl Fn(usize, usize, usize) -> f32) -> Vec<f32> {
    let mut picture = Vec::with_capacity(3 * size * size);

    for colour in 0..3 {
        for y in 0..size {
            picture.extend((0..size).map(|x| at(colour, y, x)));
        }
    }

    picture
}

/// Every face in a picture, where it is in that picture.
fn faces_of(models: &FaceModels, picture: &Picture<'_>) -> Result<Vec<Face>, String> {
    let smaller = picture.halved();
    let looked_at = laid_out(LOOKED_AT, |colour, y, x| {
        f32::from(smaller[(y * LOOKED_AT + x) * 3 + colour])
    });
    let answers = models.detector.shown(&looked_at)?;
    let named = |name: String| -> Result<&[f32], String> {
        answers
            .iter()
            .find(|(answer, _)| *answer == name)
            .map(|(_, numbers)| numbers.as_slice())
            .ok_or_else(|| format!("the detector gives no {name}"))
    };
    let mut found = Vec::new();

    for stride in [8, 16, 32] {
        found.extend(faces_in(&Grid {
            stride,
            columns: LOOKED_AT / stride,
            classes: named(format!("cls_{stride}"))?,
            objects: named(format!("obj_{stride}"))?,
            boxes: named(format!("bbox_{stride}"))?,
            landmarks: named(format!("kps_{stride}"))?,
        }));
    }

    Ok(one_box_each(found)
        .iter()
        .map(|face| face.enlarged(2.0))
        .collect())
}

/// The numbers that say whose face this is.
fn numbers_of(
    models: &FaceModels,
    picture: &Picture<'_>,
    face: &Face,
) -> Result<Option<Vec<f32>>, String> {
    let Some(alignment) = Alignment::of(&face.landmarks) else {
        return Ok(None);
    };
    let straight = laid_out(FACE_SIZE, |colour, y, x| {
        let [from_x, from_y] = alignment.source_of(x as f32, y as f32);

        picture.between(from_x, from_y, 2 - colour)
    });
    let answers = models.recogniser.shown(&straight)?;
    let (_, numbers) = answers.first().ok_or("the recogniser gives no answer")?;

    Ok(Some(at_length_one(numbers)))
}

/// A person and the numbers of the face in their photo.
type KnownFace = (String, Vec<f32>);

/// The numbers of the largest face in a photo, or nothing for one with none.
fn numbers_in_photo(models: &FaceModels, bytes: &[u8]) -> Result<Option<Vec<f32>>, String> {
    let picture = Picture {
        size: READ_AT,
        bytes,
    };
    let largest = faces_of(models, &picture)?
        .into_iter()
        .max_by(|one, other| (one.width * one.height).total_cmp(&(other.width * other.height)));

    match largest {
        Some(face) => numbers_of(models, &picture, &face),
        None => Ok(None),
    }
}

/// Whom each face in a picture is most like, each person at most once.
fn seen_in(
    models: &FaceModels,
    known: &[KnownFace],
    seconds: f64,
    bytes: &[u8],
) -> Result<Vec<Sighting>, String> {
    let picture = Picture {
        size: READ_AT,
        bytes,
    };
    let mut seen: Vec<Sighting> = Vec::new();

    for face in faces_of(models, &picture)? {
        if face.height < SMALLEST_FACE {
            continue;
        }

        let Some(numbers) = numbers_of(models, &picture, &face)? else {
            continue;
        };
        let closest = known
            .iter()
            .map(|(id, known)| (id, likeness(known, &numbers)))
            .max_by(|one, other| one.1.total_cmp(&other.1))
            .filter(|(_, alike)| *alike >= LEAST_ALIKE);

        if let Some((id, alike)) = closest {
            match seen.iter_mut().find(|sighting| sighting.person_id == *id) {
                Some(sighting) => sighting.likeness = sighting.likeness.max(alike),
                None => seen.push(Sighting {
                    person_id: id.clone(),
                    seconds,
                    likeness: alike,
                }),
            }
        }
    }

    Ok(seen)
}

/// Draws a photo into the square looked at, or nothing for one that is not a
/// picture.
async fn drawn(ffmpeg: &str, photo: &str) -> Result<Option<Vec<u8>>, FacesError> {
    let Ok(photo) = base64::engine::general_purpose::STANDARD.decode(photo) else {
        return Ok(None);
    };
    let mut child = Command::new(ffmpeg)
        .args([
            "-hide_banner",
            "-loglevel",
            "error",
            "-format_whitelist",
            PHOTO_FORMATS,
            "-i",
            "pipe:0",
            "-frames:v",
            "1",
            "-vf",
            &fitted(),
            "-f",
            "rawvideo",
            "-pix_fmt",
            "bgr24",
            "-",
        ])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true)
        .spawn()
        .map_err(FacesError::Spawn)?;
    let stdin = child.stdin.take();
    let handing_over = async {
        if let Some(mut stdin) = stdin {
            let _ = stdin.write_all(&photo).await;
        }
    };
    let (output, ()) = tokio::join!(child.wait_with_output(), handing_over);
    let picture = output.map_err(FacesError::Read)?.stdout;

    Ok((picture.len() == PICTURE_BYTES).then_some(picture))
}

/// Looks at every photo and then every picture handed over until there are no
/// more, on a thread of its own, since each is a tenth of a second or more of
/// arithmetic with nothing to wait for. Says how many of the photos had a face
/// in them before it looks at a picture.
fn look(
    models: &FaceModels,
    mut photos: mpsc::Receiver<(String, Vec<u8>)>,
    mut pictures: mpsc::Receiver<(f64, Vec<u8>)>,
    say_known: oneshot::Sender<usize>,
) -> Result<FoundFaces, FacesError> {
    let mut known: Vec<KnownFace> = Vec::new();
    let mut found = FoundFaces {
        pictures: 0,
        sightings: Vec::new(),
    };

    while let Some((id, bytes)) = photos.blocking_recv() {
        if let Some(numbers) = numbers_in_photo(models, &bytes).map_err(FacesError::Look)? {
            known.push((id, numbers));
        }
    }

    let _ = say_known.send(known.len());

    while let Some((seconds, bytes)) = pictures.blocking_recv() {
        found.pictures += 1;
        found
            .sightings
            .extend(seen_in(models, &known, seconds, &bytes).map_err(FacesError::Look)?);
    }

    Ok(found)
}

/// Looks through a film for the people given.
///
/// # Errors
///
/// When the models cannot be had, ffmpeg cannot be started, or the file cannot
/// be read to its end.
pub async fn find_faces(
    ffmpeg: &str,
    artefact_root: &Path,
    request: &FacesRequest,
) -> Result<FoundFaces, FacesError> {
    let files = face_model_files(artefact_root).await?;
    let (hand_over_photo, photos) = mpsc::channel(PICTURES_AHEAD);
    let (hand_over, pictures) = mpsc::channel(PICTURES_AHEAD);
    let (answer, answered) = oneshot::channel();
    let (say_known, known) = oneshot::channel();

    std::thread::Builder::new()
        .name("faces".to_owned())
        .spawn(move || {
            crate::steps_aside::give_way();

            let _ = answer.send(
                load_face_models(&files)
                    .map_err(FacesError::from)
                    .and_then(|models| look(&models, photos, pictures, say_known)),
            );
        })
        .map_err(FacesError::Spawn)?;

    for person in &request.people {
        if let Some(photo) = drawn(ffmpeg, &person.photo).await? {
            if hand_over_photo
                .send((person.id.clone(), photo))
                .await
                .is_err()
            {
                break;
            }
        }
    }

    drop(hand_over_photo);

    if known.await.unwrap_or_default() == 0 {
        drop(hand_over);

        return answered.await.map_err(|_| FacesError::Abandoned)?;
    }

    let mut command = Command::new(ffmpeg);
    let mut child = crate::steps_aside::steps_aside(&mut command)
        .args(scan_arguments(&request.input_path, request.every_seconds))
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(FacesError::Spawn)?;
    let (Some(mut drawn), Some(said)) = (child.stdout.take(), child.stderr.take()) else {
        return Err(FacesError::Abandoned);
    };
    let (tell_time, mut times) = mpsc::unbounded_channel();
    let telling_the_time = async move {
        let mut lines = BufReader::new(said).split(b'\n');

        while let Ok(Some(line)) = lines.next_segment().await {
            if let Some(seconds) = time_in(&String::from_utf8_lossy(&line)) {
                let _ = tell_time.send(seconds);
            }
        }
    };
    let handing_over = async move {
        let mut handed_over = 0_usize;
        let mut picture = vec![0; PICTURE_BYTES];

        while drawn.read_exact(&mut picture).await.is_ok() {
            let Some(seconds) = times.recv().await else {
                break;
            };

            if hand_over.send((seconds, picture.clone())).await.is_err() {
                break;
            }

            handed_over += 1;
        }

        handed_over
    };
    let ((), handed_over) = tokio::join!(telling_the_time, handing_over);
    let status = child.wait().await.map_err(FacesError::Read)?;
    let found = answered.await.map_err(|_| FacesError::Abandoned)??;

    if !status.success() {
        return Err(if handed_over == 0 {
            FacesError::Unreadable(status)
        } else {
            FacesError::Interrupted(status)
        });
    }

    Ok(found)
}

#[cfg(test)]
mod tests {
    use super::{laid_out, scan_arguments, time_in};

    #[test]
    fn lays_a_picture_out_a_colour_and_then_a_row_at_a_time() {
        let picture = laid_out(2, |colour, y, x| (colour * 100 + y * 10 + x) as f32);

        assert_eq!(picture[..5], [0.0, 1.0, 10.0, 11.0, 100.0]);
        assert_eq!(picture.len(), 12);
    }

    #[test]
    fn draws_one_keyframe_every_so_often_and_says_when_it_was() {
        let joined = scan_arguments("/media/film.mkv", 4.0).join(" ");

        assert!(joined.contains("-skip_frame nokey"));
        assert!(joined.contains("gte(t-prev_selected_t\\,4.000)"));
        assert!(joined.contains("showinfo"));
        assert!(joined.contains("*dar"));
        assert!(joined.contains("-f rawvideo -pix_fmt bgr24 -"));
    }

    #[test]
    fn reads_when_a_picture_was() {
        assert_eq!(
            time_in("[Parsed_showinfo_1 @ 0x600] n:   3 pts:  96096 pts_time:96.096  duration:1"),
            Some(96.096)
        );
    }

    #[test]
    fn hears_nothing_in_anything_else_ffmpeg_says() {
        assert_eq!(time_in("Stream #0:0: Video: hevc pts_time:4"), None);
        assert_eq!(
            time_in("[Parsed_showinfo_1 @ 0x600] config in time_base: 1/1000"),
            None
        );
    }
}
