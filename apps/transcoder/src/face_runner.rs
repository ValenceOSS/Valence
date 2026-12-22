//! Runs the face models.

use std::path::Path;
use std::sync::Arc;

use tract_onnx::prelude::*;

/// A model ready to be shown pictures of one size.
pub struct FaceModel {
    runs: Arc<TypedRunnableModel>,
    size: usize,
    answers: Vec<String>,
}

/// Why no model can be run here, where that is so.
#[must_use]
pub const fn why_not() -> Option<&'static str> {
    None
}

impl FaceModel {
    /// Reads a model that is shown square pictures of the given width.
    ///
    /// # Errors
    ///
    /// When the file is not a model that can be run.
    pub fn read(file: &Path, size: usize) -> Result<Self, String> {
        let read = || -> TractResult<Self> {
            let shown: InferenceFact = f32::fact([1, 3, size, size]).into();
            let model = tract_onnx::onnx()
                .model_for_path(file)?
                .with_input_fact(0, shown)?;
            let answers = model
                .output_outlets()?
                .iter()
                .map(|outlet| {
                    model
                        .outlet_label(*outlet)
                        .map_or_else(|| model.node(outlet.node).name.clone(), str::to_owned)
                })
                .collect();

            Ok(Self {
                runs: model.into_optimized()?.into_runnable()?,
                size,
                answers,
            })
        };

        read().map_err(|reason| reason.to_string())
    }

    /// Shows the model a picture, a colour at a time and a row at a time, and
    /// hands back each of its answers with what it is called.
    ///
    /// # Errors
    ///
    /// When the picture is not the size the model reads, or cannot be run.
    pub fn shown(&self, picture: &[f32]) -> Result<Vec<(&str, Vec<f32>)>, String> {
        let run = || -> TractResult<Vec<(&str, Vec<f32>)>> {
            let answers = self.runs.run(tvec!(Tensor::from_shape(
                &[1, 3, self.size, self.size],
                picture
            )?
            .into()))?;

            self.answers
                .iter()
                .zip(answers.iter())
                .map(|(name, answer)| {
                    Ok((
                        name.as_str(),
                        answer
                            .to_plain_array_view::<f32>()?
                            .iter()
                            .copied()
                            .collect(),
                    ))
                })
                .collect()
        };

        run().map_err(|reason| reason.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::{why_not, FaceModel};

    #[test]
    fn can_run_here() {
        assert_eq!(why_not(), None);
    }

    #[test]
    fn turns_away_a_file_that_is_not_a_model() {
        assert!(FaceModel::read(std::path::Path::new("Cargo.toml"), 8).is_err());
    }
}
