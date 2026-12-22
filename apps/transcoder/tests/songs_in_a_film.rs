//! Finds a song in a film from the files themselves, through ffmpeg.

#![allow(clippy::expect_used, clippy::unwrap_used)]

use std::f32::consts::PI;
use std::path::Path;

use base64::Engine;
use valence_transcoder::songs::{find_songs, SongsError, SongsRequest, SoughtSong};

mod common;

use common::{ffmpeg, scratch};

const RATE: u32 = 22_050;

/// A tune with a new pair of notes ten times a second, a different one for each
/// seed.
#[allow(
    clippy::cast_precision_loss,
    reason = "test tones are built from small numbers"
)]
fn tune(seed: u32, seconds: u32) -> Vec<f32> {
    let mut state = seed;
    let mut samples = Vec::new();

    for _ in 0..seconds * 10 {
        let mut pitch = || {
            state = state.wrapping_mul(1_103_515_245).wrapping_add(12_345);

            300.0 + ((state >> 16) % 2500) as f32
        };
        let (low, high) = (pitch(), pitch());

        samples.extend((0..RATE / 10).map(|at| {
            let time = at as f32 / RATE as f32;

            0.3 * (2.0 * PI * low * time).sin() + 0.3 * (2.0 * PI * high * time).sin()
        }));
    }

    samples
}

/// Writes some sound as a WAV file.
#[allow(
    clippy::cast_possible_truncation,
    reason = "the samples are well inside sixteen bits"
)]
fn write_wav(path: &Path, samples: &[f32]) {
    let length = u32::try_from(samples.len() * 2).unwrap();
    let mut bytes = Vec::new();

    bytes.extend(b"RIFF");
    bytes.extend((36 + length).to_le_bytes());
    bytes.extend(b"WAVEfmt ");
    bytes.extend(16_u32.to_le_bytes());
    bytes.extend(1_u16.to_le_bytes());
    bytes.extend(1_u16.to_le_bytes());
    bytes.extend(RATE.to_le_bytes());
    bytes.extend((RATE * 2).to_le_bytes());
    bytes.extend(2_u16.to_le_bytes());
    bytes.extend(16_u16.to_le_bytes());
    bytes.extend(b"data");
    bytes.extend(length.to_le_bytes());
    bytes.extend(
        samples
            .iter()
            .flat_map(|sample| ((sample * 32_000.0) as i16).to_le_bytes()),
    );
    std::fs::write(path, bytes).expect("a file to listen to");
}

fn song(id: &str, path: Option<&Path>) -> SoughtSong {
    SoughtSong {
        id: id.to_owned(),
        path: path.map(|path| path.to_str().unwrap().to_owned()),
        clip: None,
    }
}

#[tokio::test]
async fn hears_the_song_that_plays_and_not_the_one_that_does_not() {
    let folder = scratch("songs");
    std::fs::create_dir_all(&folder).expect("a folder");
    let film = folder.join("film.wav");
    let played = folder.join("played.wav");
    let other = folder.join("other.wav");

    write_wav(&film, &[tune(1, 20), tune(2, 20), tune(3, 20)].concat());
    write_wav(&played, &tune(2, 20));
    write_wav(&other, &tune(4, 20));

    let request = |songs| SongsRequest {
        input_path: film.to_str().unwrap().to_owned(),
        audio_stream_index: None,
        songs,
        correlation_id: None,
    };
    let found = find_songs(
        &ffmpeg(),
        &request(vec![
            song("other", Some(&other)),
            song("played", Some(&played)),
            song("missing", Some(&folder.join("missing.wav"))),
        ]),
    )
    .await
    .expect("the film is heard");
    let best = found
        .heard
        .iter()
        .max_by_key(|one| one.landmarks)
        .expect("something is heard");

    assert_eq!(best.song_id, "played");
    assert!((best.start_seconds - 20.0).abs() < 2.0);
    assert!((best.end_seconds - 40.0).abs() < 2.0);
    assert!(found
        .heard
        .iter()
        .all(|one| one.song_id == "played" || one.landmarks < 24));
}

#[tokio::test]
async fn says_so_when_no_song_or_no_film_can_be_read() {
    let folder = scratch("songs-unread");
    std::fs::create_dir_all(&folder).expect("a folder");
    let film = folder.join("film.mkv");
    let played = folder.join("played.wav");

    std::fs::write(&film, b"not a film").unwrap();
    write_wav(&played, &tune(2, 5));

    let mut request = SongsRequest {
        input_path: film.to_str().unwrap().to_owned(),
        audio_stream_index: None,
        songs: vec![SoughtSong {
            clip: Some(base64::engine::general_purpose::STANDARD.encode("not a song")),
            ..song("clip", None)
        }],
        correlation_id: None,
    };

    assert!(matches!(
        find_songs(&ffmpeg(), &request).await,
        Err(SongsError::NoSongs)
    ));

    request.songs = vec![song("played", Some(&played))];
    assert!(matches!(
        find_songs(&ffmpeg(), &request).await,
        Err(SongsError::Unreadable(_))
    ));
}
