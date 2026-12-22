//! The two models faces are recognised with, fetched when first wanted.
//!
//! Both are `OpenCV`'s own published models: `YuNet` finds the faces in a
//! picture and `SFace` turns one into numbers that come out alike for the same
//! person. Each is fetched from one commit and checked against the SHA-256 it
//! is known by, so what runs is always the file this was written for.

use std::path::{Path, PathBuf};

use sha2::{Digest, Sha256};
use thiserror::Error;

use crate::face_runner::{why_not, FaceModel};
use crate::published_model::ask_for;

const DIRECTORY: &str = "faces";

const MODEL_SOURCE: &str =
    "https://github.com/opencv/opencv_zoo/raw/48b10fa505aeb51fbd127fc60a5c660040e823b7/models";

/// The width and height of the picture faces are looked for in.
pub const LOOKED_AT: usize = 640;

/// The width and height of a face `SFace` reads.
pub const FACE_SIZE: usize = 112;

struct Published {
    folder: &'static str,
    file: &'static str,
    sha256: &'static str,
}

const DETECTOR: Published = Published {
    folder: "face_detection_yunet",
    file: "face_detection_yunet_2023mar.onnx",
    sha256: "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4",
};

const RECOGNISER: Published = Published {
    folder: "face_recognition_sface",
    file: "face_recognition_sface_2021dec.onnx",
    sha256: "0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79",
};

/// Both models, ready to be run.
pub struct FaceModels {
    pub detector: FaceModel,
    pub recogniser: FaceModel,
}

/// Where both models are kept.
#[derive(Debug, Clone)]
pub struct FaceModelFiles {
    detector: PathBuf,
    recogniser: PathBuf,
}

/// Why the models could not be had.
#[derive(Debug, Error)]
pub enum FaceModelError {
    #[error("{0}")]
    NotHere(&'static str),
    #[error("the {file} model could not be fetched: {reason}")]
    Fetch { file: &'static str, reason: String },
    #[error("the {0} model fetched is not the one expected")]
    Changed(&'static str),
    #[error("the {file} model could not be kept: {reason}")]
    Keep {
        file: &'static str,
        reason: std::io::Error,
    },
    #[error("a model could not be read: {0}")]
    Load(String),
}

/// Whether some bytes are the ones a SHA-256 was taken of.
#[must_use]
pub fn is_the_file(bytes: &[u8], sha256: &str) -> bool {
    use std::fmt::Write;

    Sha256::digest(bytes)
        .iter()
        .fold(String::with_capacity(64), |mut read, byte| {
            let _ = write!(read, "{byte:02x}");
            read
        })
        == sha256
}

async fn kept_or_fetched(directory: &Path, model: &Published) -> Result<PathBuf, FaceModelError> {
    let kept = directory.join(model.file);

    if let Ok(bytes) = tokio::fs::read(&kept).await {
        if is_the_file(&bytes, model.sha256) {
            return Ok(kept);
        }
    }

    let fetch = |reason: reqwest::Error| FaceModelError::Fetch {
        file: model.file,
        reason: reason.to_string(),
    };
    let keep = |reason: std::io::Error| FaceModelError::Keep {
        file: model.file,
        reason,
    };
    let bytes = ask_for(&format!("{MODEL_SOURCE}/{}/{}", model.folder, model.file))
        .await
        .map_err(fetch)?
        .bytes()
        .await
        .map_err(fetch)?;

    if !is_the_file(&bytes, model.sha256) {
        return Err(FaceModelError::Changed(model.file));
    }

    let partial = directory.join(format!("{}.partial", model.file));

    tokio::fs::create_dir_all(directory).await.map_err(keep)?;
    tokio::fs::write(&partial, &bytes).await.map_err(keep)?;
    tokio::fs::rename(&partial, &kept).await.map_err(keep)?;

    Ok(kept)
}

/// Finds both models in the cache, fetching whichever is not there.
///
/// # Errors
///
/// When models cannot be run on this computer at all, or one cannot be fetched
/// or kept, or is not the file it should be.
pub async fn face_model_files(artefact_root: &Path) -> Result<FaceModelFiles, FaceModelError> {
    if let Some(reason) = why_not() {
        return Err(FaceModelError::NotHere(reason));
    }

    let directory = artefact_root.join(DIRECTORY);

    Ok(FaceModelFiles {
        detector: kept_or_fetched(&directory, &DETECTOR).await?,
        recogniser: kept_or_fetched(&directory, &RECOGNISER).await?,
    })
}

/// Reads both models from where they are kept.
///
/// # Errors
///
/// When either is not a model that can be run.
pub fn load_face_models(files: &FaceModelFiles) -> Result<FaceModels, FaceModelError> {
    Ok(FaceModels {
        detector: FaceModel::read(&files.detector, LOOKED_AT).map_err(FaceModelError::Load)?,
        recogniser: FaceModel::read(&files.recogniser, FACE_SIZE).map_err(FaceModelError::Load)?,
    })
}

#[cfg(test)]
mod tests {
    use super::is_the_file;

    const EMPTY: &str = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

    #[test]
    fn knows_the_file_it_was_written_for() {
        assert!(is_the_file(b"", EMPTY));
    }

    #[test]
    fn turns_away_a_file_that_changed() {
        assert!(!is_the_file(b"another", EMPTY));
    }
}
