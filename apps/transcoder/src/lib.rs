//! Valence media service.
//!
//! Owns every interaction with `FFmpeg`. `FFmpeg` is driven as a child process
//! rather than linked, which keeps Valence's licence its own and turns a codec
//! crash into a retryable job instead of a dead server.

#![cfg_attr(test, allow(clippy::expect_used, clippy::unwrap_used))]

pub mod audio;
pub mod bars;
pub mod boundaries;
pub mod cache_sweep;
pub mod cache_usage;
pub mod capability;
pub mod cgroup;
pub mod chains;
pub mod children_end_with_the_service;
pub mod codec_string;
pub mod concurrency;
pub mod credit_frames;
pub mod dash;
pub mod device_decode;
pub mod devices;
pub mod download;
pub mod drive_activity;
pub mod drm_clients;
pub mod durability;
pub mod face_models;
#[cfg_attr(all(windows, target_arch = "aarch64"), path = "face_runner_missing.rs")]
pub mod face_runner;
pub mod face_shapes;
pub mod faces;
pub mod fingerprint;
pub mod fonts;
pub mod frame;
pub mod freed_memory;
pub mod graphics;
pub mod hardware;
pub mod hardware_test;
pub mod idr_keyframes;
pub mod integrity;
pub mod joined_input;
pub mod keyframe_index;
pub mod keyframes;
pub mod keyframes_ahead;
pub mod live;
pub mod loudness;
pub mod media;
pub mod mkv_cues;
pub mod monitor;
pub mod network_activity;
pub mod path_map;
pub mod pci_names;
pub mod pgs;
pub mod picture_area;
pub mod picture_subtitles;
pub mod placement;
pub mod playlist;
pub mod preview;
pub mod probe;
pub mod progress_registry;
pub mod published_model;
pub mod queue;
pub mod remote_input;
pub mod render_registry;
pub mod rendition;
pub mod router;
pub mod session;
pub mod session_sweep;
pub mod shared_secret;
pub mod song_landmarks;
pub mod songs;
pub mod source_address;
pub mod split_session;
pub mod steps_aside;
pub mod subtitle;
pub mod transcode_plan;
pub mod trickplay;
pub mod whisper_subtitles;
