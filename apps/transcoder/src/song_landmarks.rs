//! What makes a passage of music that passage: pairs of its loudest notes.
//!
//! The loudest points of a spectrum survive being talked over, turned down and
//! encoded again, where almost everything else about it does not. Two of them
//! and the time between make a landmark, and a song is in a film where many of
//! its landmarks turn up all the same distance from where the song has them.
//!
//! This hears one recording inside another. [`crate::fingerprint`] tells whether
//! two stretches are the same stretch, which dialogue over a song would defeat.
#![allow(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    reason = "spectral arithmetic on values bounded well inside float precision"
)]

use std::collections::HashMap;
use std::f32::consts::PI;
use std::sync::Arc;

use rustfft::num_complex::Complex;
use rustfft::{Fft, FftPlanner};

/// The rate sound is listened to at. The loudest notes of a song are well below
/// half of this.
pub const SAMPLE_RATE: u32 = 8000;

const FRAME_SIZE: usize = 1024;

const HOP_SIZE: usize = 256;

const BINS: usize = FRAME_SIZE / 2;

/// How far around a note, in frames and in bins, it must be the loudest.
const AROUND_FRAMES: usize = 7;
const AROUND_BINS: usize = 12;

/// The bins left out at each end, which hold rumble and hiss.
const EDGE_BINS: usize = 8;

const NOTES_A_FRAME: usize = 5;

/// How much louder than its frame, and than silence, a note must be, as natural
/// logarithms.
const ABOVE_THE_FRAME: f32 = 1.0;
const ABOVE_SILENCE: f32 = -3.0;

/// How many notes after it each note is paired with, how many frames ahead they
/// may be, and how many bins away.
const PAIRED_WITH: usize = 8;
const NEAREST_FRAMES: u32 = 2;
const FURTHEST_FRAMES: u32 = 63;
const FURTHEST_BINS: u16 = 96;

/// How many frames of sound are listened to at once.
const FRAMES_AT_ONCE: usize = 2048;

/// One note, by its frame and its bin.
pub type Note = (u32, u16);

/// Two notes and the time between them, and the frame of the first.
pub type Landmark = (u32, u32);

/// When a frame is, in seconds.
#[must_use]
pub fn seconds_of(frame: u32) -> f64 {
    f64::from(frame) * HOP_SIZE as f64 / f64::from(SAMPLE_RATE)
}

/// Picks the notes out of sound as it arrives, holding only what it is still
/// listening to, so a film's sound is never all in memory.
pub struct NoteListener {
    transform: Arc<dyn Fft<f32>>,
    window: Vec<f32>,
    waiting: Vec<f32>,
    /// The frame the waiting samples begin at.
    first_frame: usize,
    /// The next frame to pick notes from.
    next_frame: usize,
    notes: Vec<Note>,
}

impl Default for NoteListener {
    fn default() -> Self {
        Self::new()
    }
}

impl NoteListener {
    #[must_use]
    pub fn new() -> Self {
        Self {
            transform: FftPlanner::new().plan_fft_forward(FRAME_SIZE),
            window: (0..FRAME_SIZE)
                .map(|at| 0.5 - 0.5 * (2.0 * PI * at as f32 / FRAME_SIZE as f32).cos())
                .collect(),
            waiting: Vec::new(),
            first_frame: 0,
            next_frame: 0,
            notes: Vec::new(),
        }
    }

    /// Listens to the next of the sound.
    pub fn hear(&mut self, samples: &[f32]) {
        self.waiting.extend_from_slice(samples);

        while self.frames_waiting() >= FRAMES_AT_ONCE + 2 * AROUND_FRAMES {
            let until = self.first_frame + self.frames_waiting() - AROUND_FRAMES;

            self.pick_until(until);
        }
    }

    /// Listens to whatever is left, and gives every note heard, in order.
    #[must_use]
    pub fn finish(mut self) -> Vec<Note> {
        let until = self.first_frame + self.frames_waiting();

        self.pick_until(until);
        self.notes
    }

    fn frames_waiting(&self) -> usize {
        if self.waiting.len() < FRAME_SIZE {
            0
        } else {
            (self.waiting.len() - FRAME_SIZE) / HOP_SIZE + 1
        }
    }

    fn pick_until(&mut self, until: usize) {
        let frames = self.frames_waiting();
        let loudness = self.loudness_of(frames);

        for frame in self.next_frame.max(self.first_frame)..until {
            let at = frame - self.first_frame;

            for bin in loudest_notes(&loudness, frames, at) {
                self.notes.push((frame as u32, bin as u16));
            }
        }

        self.next_frame = until;

        let keep_from = until.saturating_sub(AROUND_FRAMES).max(self.first_frame);
        let done_with = ((keep_from - self.first_frame) * HOP_SIZE).min(self.waiting.len());

        self.waiting.drain(..done_with);
        self.first_frame = keep_from;
    }

    fn loudness_of(&self, frames: usize) -> Vec<f32> {
        let mut loudness = Vec::with_capacity(frames * BINS);
        let mut buffer = vec![Complex { re: 0.0, im: 0.0 }; FRAME_SIZE];

        for frame in self.waiting.windows(FRAME_SIZE).step_by(HOP_SIZE) {
            for (slot, (sample, weight)) in buffer.iter_mut().zip(frame.iter().zip(&self.window)) {
                *slot = Complex {
                    re: sample * weight,
                    im: 0.0,
                };
            }

            self.transform.process(&mut buffer);
            loudness.extend(buffer[..BINS].iter().map(|bin| (bin.norm() + 1e-6).ln()));
        }

        loudness
    }
}

fn loudest_notes(loudness: &[f32], frames: usize, frame: usize) -> Vec<usize> {
    let row = &loudness[frame * BINS..(frame + 1) * BINS];
    let floor = (row.iter().sum::<f32>() / BINS as f32 + ABOVE_THE_FRAME).max(ABOVE_SILENCE);
    let nearby = frame.saturating_sub(AROUND_FRAMES)..=(frame + AROUND_FRAMES).min(frames - 1);
    let mut notes: Vec<usize> = (EDGE_BINS..BINS - EDGE_BINS)
        .filter(|bin| {
            let loud = row[*bin];

            loud >= floor
                && nearby.clone().all(|other| {
                    let from = other * BINS + bin.saturating_sub(AROUND_BINS);
                    let to = other * BINS + (bin + AROUND_BINS).min(BINS - 1);

                    loudness[from..=to].iter().all(|around| *around <= loud)
                })
        })
        .collect();

    notes.sort_by(|one, other| row[*other].total_cmp(&row[*one]));
    notes.truncate(NOTES_A_FRAME);
    notes
}

/// Pairs each note with the few that follow it.
#[must_use]
pub fn landmarks_of(notes: &[Note]) -> Vec<Landmark> {
    let mut landmarks = Vec::with_capacity(notes.len() * PAIRED_WITH);

    for (at, (frame, bin)) in notes.iter().enumerate() {
        let paired = notes[at + 1..]
            .iter()
            .skip_while(|(later, _)| later - frame < NEAREST_FRAMES)
            .take_while(|(later, _)| later - frame <= FURTHEST_FRAMES)
            .filter(|(_, other)| other.abs_diff(*bin) <= FURTHEST_BINS)
            .take(PAIRED_WITH);

        for (later, other) in paired {
            landmarks.push((
                (u32::from(*bin) << 16) | (u32::from(*other) << 6) | (later - frame),
                *frame,
            ));
        }
    }

    landmarks
}

/// A stretch of a film where a song is heard.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Heard {
    /// Which song, by its place in the list given.
    pub song: usize,
    pub first_frame: u32,
    pub last_frame: u32,
    /// How many landmarks agree on it.
    pub landmarks: usize,
}

/// How long the landmarks of one stretch may go quiet for, in frames: ten
/// seconds.
const LONGEST_QUIET: u32 = 312;

/// The fewest landmarks agreeing that make a stretch worth telling the server
/// about.
const FEWEST_AGREEING: usize = 8;

/// Finds where one song is heard. What it lines up with by chance is let go of
/// before the next song is looked for, since that is far more than what it is
/// really heard in.
fn song_heard(played: &HashMap<u32, Vec<u32>>, song: usize, landmarks: &[Landmark]) -> Vec<Heard> {
    let mut starts: HashMap<i64, Vec<u32>> = HashMap::new();

    for (landmark, within) in landmarks {
        for frame in played.get(landmark).into_iter().flatten() {
            starts
                .entry(i64::from(*frame) - i64::from(*within))
                .or_default()
                .push(*frame);
        }
    }

    starts
        .iter()
        .flat_map(|(start, frames)| {
            let mut agreeing = frames.clone();

            for beside in [start - 1, start + 1] {
                agreeing.extend(starts.get(&beside).into_iter().flatten());
            }

            agreeing.sort_unstable();
            agreeing
                .chunk_by(|one, next| next - one <= LONGEST_QUIET)
                .filter(|stretch| stretch.len() >= FEWEST_AGREEING)
                .map(|stretch| Heard {
                    song,
                    first_frame: stretch[0],
                    last_frame: stretch[stretch.len() - 1],
                    landmarks: stretch.len(),
                })
                .collect::<Vec<_>>()
        })
        .collect()
}

/// Finds where each song is heard in a film, from the landmarks of both.
///
/// A landmark the film and a song share puts the song's start at one frame of
/// the film. Many sharing a start, give or take a frame, and close together, are
/// the song being played.
#[must_use]
pub fn songs_heard(film: &[Landmark], songs: &[Vec<Landmark>]) -> Vec<Heard> {
    let mut played: HashMap<u32, Vec<u32>> = HashMap::new();

    for (landmark, frame) in film {
        played.entry(*landmark).or_default().push(*frame);
    }

    let mut heard: Vec<Heard> = songs
        .iter()
        .enumerate()
        .flat_map(|(song, landmarks)| song_heard(&played, song, landmarks))
        .collect();

    heard.sort_by_key(|one| (one.first_frame, one.song, one.last_frame, one.landmarks));
    heard
}

#[cfg(test)]
#[allow(
    clippy::cast_sign_loss,
    reason = "test tones are built from small positive numbers"
)]
mod tests {
    use super::{landmarks_of, seconds_of, songs_heard, NoteListener, SAMPLE_RATE};
    use std::f32::consts::PI;

    /// A tune with a new pair of notes ten times a second, a different one for
    /// each seed.
    fn tune(seed: u32, seconds: u32) -> Vec<f32> {
        let mut state = seed;
        let note = SAMPLE_RATE / 10;
        let mut samples = Vec::new();

        for _ in 0..seconds * 10 {
            let mut pitch = || {
                state = state.wrapping_mul(1_103_515_245).wrapping_add(12_345);

                300.0 + ((state >> 16) % 2500) as f32
            };
            let (low, high) = (pitch(), pitch());

            samples.extend((0..note).map(|at| {
                let time = at as f32 / SAMPLE_RATE as f32;

                0.3 * (2.0 * PI * low * time).sin() + 0.3 * (2.0 * PI * high * time).sin()
            }));
        }

        samples
    }

    fn landmarks(samples: &[f32]) -> Vec<super::Landmark> {
        let mut listener = NoteListener::new();
        listener.hear(samples);

        landmarks_of(&listener.finish())
    }

    #[test]
    fn hears_a_song_under_something_else_and_when() {
        let song = tune(1, 20);
        let mut film = tune(2, 60);

        for (sample, sung) in film[30 * SAMPLE_RATE as usize..].iter_mut().zip(&song) {
            *sample = 0.5 * *sample + sung;
        }

        let heard = songs_heard(
            &landmarks(&film),
            &[landmarks(&tune(3, 20)), landmarks(&song)],
        );
        let best = heard
            .iter()
            .max_by_key(|one| one.landmarks)
            .expect("the song is heard");

        assert_eq!(best.song, 1);
        assert!((seconds_of(best.first_frame) - 30.0).abs() < 2.0);
        assert!((seconds_of(best.last_frame) - 50.0).abs() < 3.0);
        assert!(heard.iter().all(|one| one.song == 1));
    }

    #[test]
    fn hears_nothing_where_the_song_is_not_played() {
        assert_eq!(
            songs_heard(&landmarks(&tune(2, 40)), &[landmarks(&tune(1, 20))]),
            Vec::new()
        );
    }

    #[test]
    fn hears_the_same_notes_however_the_sound_arrives() {
        let samples = tune(4, 90);
        let mut whole = NoteListener::new();
        let mut pieces = NoteListener::new();
        whole.hear(&samples);

        for piece in samples.chunks(7919) {
            pieces.hear(piece);
        }

        assert_eq!(whole.finish(), pieces.finish());
    }

    #[test]
    fn hears_nothing_in_silence_or_in_no_sound_at_all() {
        assert_eq!(landmarks(&vec![0.0; 40_000]), Vec::new());
        assert_eq!(landmarks(&[]), Vec::new());
    }
}
