//! Stands in for the face models where the library that runs them cannot be
//! built, which is Windows on Arm: its arithmetic is written in an assembler
//! that target does not have.

use std::path::Path;

const WHY_NOT: &str = "faces cannot be recognised on Windows on Arm";

/// A model that can never be had here.
pub struct FaceModel;

/// Why no model can be run here.
#[must_use]
pub const fn why_not() -> Option<&'static str> {
    Some(WHY_NOT)
}

impl FaceModel {
    /// Turns every model away.
    ///
    /// # Errors
    ///
    /// Always.
    pub fn read(_file: &Path, _size: usize) -> Result<Self, String> {
        Err(WHY_NOT.to_owned())
    }

    /// Answers nothing about any picture.
    ///
    /// # Errors
    ///
    /// Always.
    pub fn shown(&self, _picture: &[f32]) -> Result<Vec<(&str, Vec<f32>)>, String> {
        Err(WHY_NOT.to_owned())
    }
}

#[cfg(test)]
mod tests {
    use super::{why_not, FaceModel};

    #[test]
    fn says_why_and_reads_no_model() {
        assert!(why_not().is_some());
        assert!(FaceModel::read(std::path::Path::new("a.onnx"), 8).is_err());
        assert!(FaceModel.shown(&[]).is_err());
    }
}
