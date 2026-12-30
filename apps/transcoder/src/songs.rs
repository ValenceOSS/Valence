//! Which songs are heard in a film, and when.
//!
//! The songs come from the server, which knows what is on the film's soundtrack:
//! each is a file in the music library or a short clip handed over. The film's
//! sound is listened to once, and every song is held against the whole of it.

use std::process::Stdio;

use base64::Engine;
use serde::{Deserialize, Serialize};
use thiserror::Error;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::process::Command;

use crate::fingerprint::read_samples;
use crate::song_landmarks::{
    landmarks_of, seconds_of, songs_heard, Landmark, NoteListener, SAMPLE_RATE,
};
use crate::steps_aside::work_aside;

/// The lane this work queues in.
pub const SONGS: &str = "songs";

/// How large a request may be, for the clips of a long soundtrack.
pub const MOST_REQUEST_BYTES: usize = 64 * 1024 * 1024;

/// How many bytes of sound are listened to at a time: about half a minute.
const BYTES_AT_ONCE: usize = SAMPLE_RATE as usize * 2 * 32;

/// A song that may be in the film: a file here, or a clip as base64.
#[derive(Debug, Clone, Deserialize)]
pub struct SoughtSong {
    pub id: String,
    #[serde(default, deserialize_with = "deserialize_song_path")]
    pub path: Option<String>,
    #[serde(default)]
    pub clip: Option<String>,
}

/// Reads where a song is, or nothing for one in a folder this service cannot
/// place, which is no reason to refuse the others.
fn deserialize_song_path<'de, D>(deserializer: D) -> Result<Option<String>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let path = Option::<String>::deserialize(deserializer)?;

    Ok(path.and_then(|path| crate::path_map::translate(path).ok()))
}

/// What a caller asks to be listened to, and for what.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SongsRequest {
    #[serde(deserialize_with = "crate::path_map::deserialize_input")]
    pub input_path: String,
    /// The sound to listen to, as ffprobe numbered it, or the first where none
    /// is named.
    #[serde(default)]
    pub audio_stream_index: Option<u32>,
    pub songs: Vec<SoughtSong>,
    /// Which of the server's jobs asked for this, where one did.
    #[serde(default)]
    pub correlation_id: Option<String>,
}

/// A stretch of the film where a song is heard.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HeardSong {
    pub song_id: String,
    pub start_seconds: f64,
    pub end_seconds: f64,
    /// How many of the song's landmarks agree on it.
    pub landmarks: usize,
}

/// Every stretch where a song is heard.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct FoundSongs {
    pub heard: Vec<HeardSong>,
}

/// A listen through a film, on the queue.
#[derive(Debug)]
pub struct SongsJob {
    subject: String,
}

impl SongsJob {
    /// A job listening through the given subject, named as a person would
    /// recognise it.
    #[must_use]
    pub fn new(subject: impl Into<String>) -> Self {
        Self {
            subject: subject.into(),
        }
    }
}

impl crate::queue::Job for SongsJob {
    fn kind(&self) -> &'static str {
        SONGS
    }

    fn subject(&self) -> String {
        self.subject.clone()
    }
}

/// Why a film could not be listened to.
#[derive(Debug, Error)]
pub enum SongsError {
    #[error("could not start ffmpeg: {0}")]
    Spawn(std::io::Error),
    #[error("could not read decoded audio: {0}")]
    Read(std::io::Error),
    #[error("ffmpeg could not read the file, and stopped with {0}")]
    Unreadable(std::process::ExitStatus),
    #[error("the file stopped being readable part way, and ffmpeg stopped with {0}")]
    Interrupted(std::process::ExitStatus),
    #[error("none of the songs to listen for could be read")]
    NoSongs,
    #[error("the listening itself did not finish")]
    Abandoned,
}

/// The ffmpeg arguments that decode a file's sound as it is listened to.
#[must_use]
pub fn sound_arguments(input: &str, audio_stream_index: Option<u32>) -> Vec<String> {
    let mut arguments = ["-hide_banner", "-loglevel", "error"]
        .map(str::to_owned)
        .to_vec();

    if input == CLIP {
        arguments.extend(["-format_whitelist".to_owned(), "mp3,mov,aac".to_owned()]);
    } else {
        arguments.push("-nostdin".to_owned());
    }

    arguments.extend([
        "-i".to_owned(),
        input.to_owned(),
        "-map".to_owned(),
        audio_stream_index.map_or_else(|| "0:a:0".to_owned(), |index| format!("0:{index}")),
        "-vn".to_owned(),
        "-sn".to_owned(),
        "-dn".to_owned(),
        "-ac".to_owned(),
        "1".to_owned(),
        "-ar".to_owned(),
        SAMPLE_RATE.to_string(),
        "-f".to_owned(),
        "s16le".to_owned(),
        "-".to_owned(),
    ]);

    if input == CLIP {
        arguments
    } else {
        crate::joined_input::opened(arguments)
    }
}

/// What ffmpeg calls the clip it is handed.
const CLIP: &str = "pipe:0";

/// Listens to a file, or a clip, and gives the landmarks of what it hears.
async fn listen(
    ffmpeg: &str,
    input: &str,
    audio_stream_index: Option<u32>,
    clip: Option<Vec<u8>>,
) -> Result<Vec<Landmark>, SongsError> {
    let mut command = Command::new(ffmpeg);
    let mut child = crate::steps_aside::steps_aside(&mut command)
        .args(sound_arguments(input, audio_stream_index))
        .stdin(if clip.is_some() {
            Stdio::piped()
        } else {
            Stdio::null()
        })
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true)
        .spawn()
        .map_err(SongsError::Spawn)?;
    let stdin = child.stdin.take();
    let mut stdout = child.stdout.take().ok_or(SongsError::Abandoned)?;
    let handing_over = async {
        if let (Some(mut stdin), Some(clip)) = (stdin, clip) {
            let _ = stdin.write_all(&clip).await;
        }
    };
    let hearing = async {
        let mut listener = NoteListener::new();
        let mut heard_any = false;

        loop {
            let mut bytes = Vec::with_capacity(BYTES_AT_ONCE);
            let read = (&mut stdout)
                .take(BYTES_AT_ONCE as u64)
                .read_to_end(&mut bytes)
                .await
                .map_err(SongsError::Read)?;

            if read == 0 {
                break;
            }

            heard_any = true;
            listener = work_aside(move || {
                listener.hear(&read_samples(&bytes));
                listener
            })
            .await
            .ok_or(SongsError::Abandoned)?;
        }

        Ok::<_, SongsError>((listener, heard_any))
    };
    let ((), heard) = tokio::join!(handing_over, hearing);
    let (listener, heard_any) = heard?;
    let status = child.wait().await.map_err(SongsError::Read)?;

    if !status.success() {
        return Err(if heard_any {
            SongsError::Interrupted(status)
        } else {
            SongsError::Unreadable(status)
        });
    }

    work_aside(move || landmarks_of(&listener.finish()))
        .await
        .ok_or(SongsError::Abandoned)
}

/// The landmarks of a song, or none for one that cannot be read, which is no
/// reason to give up on the others.
async fn landmarks_of_song(ffmpeg: &str, song: &SoughtSong) -> Vec<Landmark> {
    let heard = match (&song.path, &song.clip) {
        (Some(path), _) => listen(ffmpeg, path, None, None).await,
        (None, Some(clip)) => {
            let Ok(clip) = base64::engine::general_purpose::STANDARD.decode(clip) else {
                return Vec::new();
            };

            listen(ffmpeg, CLIP, None, Some(clip)).await
        }
        (None, None) => return Vec::new(),
    };

    heard
        .inspect_err(|failure| tracing::debug!(target: "songs", song = song.id, "could not listen to a song: {failure}"))
        .unwrap_or_default()
}

/// Listens through a film for the songs given.
///
/// # Errors
///
/// When ffmpeg cannot be started, the film cannot be read to its end, or there
/// are songs to listen for and not one can be read.
pub async fn find_songs(ffmpeg: &str, request: &SongsRequest) -> Result<FoundSongs, SongsError> {
    let mut songs = Vec::with_capacity(request.songs.len());

    for song in &request.songs {
        songs.push(landmarks_of_song(ffmpeg, song).await);
    }

    if songs.is_empty() {
        return Ok(FoundSongs { heard: Vec::new() });
    }

    if songs.iter().all(Vec::is_empty) {
        return Err(SongsError::NoSongs);
    }

    let film = listen(
        ffmpeg,
        &request.input_path,
        request.audio_stream_index,
        None,
    )
    .await?;
    let heard = work_aside(move || songs_heard(&film, &songs))
        .await
        .ok_or(SongsError::Abandoned)?;

    Ok(FoundSongs {
        heard: heard
            .into_iter()
            .map(|one| HeardSong {
                song_id: request.songs[one.song].id.clone(),
                start_seconds: seconds_of(one.first_frame),
                end_seconds: seconds_of(one.last_frame),
                landmarks: one.landmarks,
            })
            .collect(),
    })
}

#[cfg(test)]
mod tests {
    use super::{find_songs, sound_arguments, SongsError, SongsRequest, SoughtSong, CLIP};

    #[test]
    fn listens_to_the_sound_named_or_the_first() {
        assert!(sound_arguments("/media/film.mkv", Some(3))
            .join(" ")
            .contains("-map 0:3 "));
        assert!(sound_arguments("/media/film.mkv", None)
            .join(" ")
            .contains("-map 0:a:0 "));
    }

    #[test]
    fn reads_a_clip_only_as_the_music_it_should_be() {
        let joined = sound_arguments(CLIP, None).join(" ");

        assert!(joined.contains("-format_whitelist mp3,mov,aac -i pipe:0"));
    }

    #[tokio::test]
    async fn listens_to_no_film_when_there_is_no_song_to_hear() {
        let found = find_songs(
            "false",
            &SongsRequest {
                input_path: "/media/film.mkv".to_owned(),
                audio_stream_index: None,
                songs: Vec::new(),
                correlation_id: None,
            },
        )
        .await
        .expect("nothing to listen for");

        assert_eq!(found.heard, Vec::new());
    }

    #[tokio::test]
    async fn does_not_call_a_film_silent_when_no_song_could_be_read() {
        let found = find_songs(
            "false",
            &SongsRequest {
                input_path: "/media/film.mkv".to_owned(),
                audio_stream_index: None,
                songs: vec![SoughtSong {
                    id: "one".to_owned(),
                    path: Some("/music/away.flac".to_owned()),
                    clip: None,
                }],
                correlation_id: None,
            },
        )
        .await;

        assert!(matches!(found, Err(SongsError::NoSongs)));
    }

    #[test]
    fn takes_a_song_with_no_path_as_one_to_hear_by_its_clip() {
        let song: SoughtSong =
            serde_json::from_str(r#"{"id":"one","path":null,"clip":"aGk="}"#).expect("a song");

        assert_eq!((song.path, song.clip.as_deref()), (None, Some("aGk=")));
    }
}
