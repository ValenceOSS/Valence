//! Where the faces in a picture are, and a face turned to look straight on.
//!
//! The arithmetic either side of the two models, over plain numbers: reading
//! the detector's answers as boxes and landmarks, and finding the turn, size
//! and place that put a face's eyes, nose and mouth where the recogniser
//! expects them.
#![allow(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "picture arithmetic on values bounded well inside float precision"
)]

/// Both eyes, the nose and both corners of the mouth.
pub type Landmarks = [[f32; 2]; 5];

/// How sure the detector must be that something is a face.
const SURE_ENOUGH: f32 = 0.8;

/// How much of two boxes may be shared before they are the same face.
const SAME_FACE: f32 = 0.3;

/// Where the recogniser expects the landmarks of a face.
const EXPECTED: Landmarks = [
    [38.2946, 51.6963],
    [73.5318, 51.5014],
    [56.0252, 71.7366],
    [41.5493, 92.3655],
    [70.7299, 92.2041],
];

/// One face in a picture.
#[derive(Debug, Clone, PartialEq)]
pub struct Face {
    pub score: f32,
    pub left: f32,
    pub top: f32,
    pub width: f32,
    pub height: f32,
    pub landmarks: Landmarks,
}

impl Face {
    /// The same face in a picture this many times larger.
    #[must_use]
    pub fn enlarged(&self, times: f32) -> Self {
        Self {
            score: self.score,
            left: self.left * times,
            top: self.top * times,
            width: self.width * times,
            height: self.height * times,
            landmarks: self.landmarks.map(|[x, y]| [x * times, y * times]),
        }
    }
}

/// What the detector says about one grid laid over the picture.
#[derive(Debug, Clone, Copy)]
pub struct Grid<'a> {
    /// How many pixels each cell covers, across and down.
    pub stride: usize,
    /// How many cells the grid is across.
    pub columns: usize,
    pub classes: &'a [f32],
    pub objects: &'a [f32],
    pub boxes: &'a [f32],
    pub landmarks: &'a [f32],
}

/// Reads the faces one grid is sure of.
#[must_use]
pub fn faces_in(grid: &Grid<'_>) -> Vec<Face> {
    let stride = grid.stride as f32;

    grid.classes
        .iter()
        .zip(grid.objects)
        .zip(grid.boxes.chunks_exact(4))
        .zip(grid.landmarks.chunks_exact(10))
        .enumerate()
        .filter_map(|(at, (((class, object), edges), points))| {
            let score = (class.clamp(0.0, 1.0) * object.clamp(0.0, 1.0)).sqrt();

            if score < SURE_ENOUGH {
                return None;
            }

            let column = (at % grid.columns) as f32;
            let row = (at / grid.columns) as f32;
            let width = edges[2].exp() * stride;
            let height = edges[3].exp() * stride;
            let mut landmarks = [[0.0; 2]; 5];

            for (landmark, point) in landmarks.iter_mut().zip(points.chunks_exact(2)) {
                *landmark = [(point[0] + column) * stride, (point[1] + row) * stride];
            }

            Some(Face {
                score,
                left: (edges[0] + column).mul_add(stride, -width / 2.0),
                top: (edges[1] + row).mul_add(stride, -height / 2.0),
                width,
                height,
                landmarks,
            })
        })
        .collect()
}

fn shared(one: &Face, other: &Face) -> f32 {
    let across = (one.left + one.width).min(other.left + other.width) - one.left.max(other.left);
    let down = (one.top + one.height).min(other.top + other.height) - one.top.max(other.top);
    let both = across.max(0.0) * down.max(0.0);

    both / one
        .width
        .mul_add(one.height, other.width.mul_add(other.height, -both))
}

/// Keeps the surest box of each face, since the detector gives several.
#[must_use]
pub fn one_box_each(mut found: Vec<Face>) -> Vec<Face> {
    found.sort_by(|one, other| other.score.total_cmp(&one.score));

    let mut kept: Vec<Face> = Vec::new();

    for face in found {
        if kept.iter().all(|other| shared(&face, other) < SAME_FACE) {
            kept.push(face);
        }
    }

    kept
}

/// The turn, size and place that carry a picture's points onto the
/// recogniser's face.
#[derive(Debug, Clone, Copy)]
pub struct Alignment {
    across: f32,
    down: f32,
    from: [f32; 2],
    to: [f32; 2],
}

impl Alignment {
    /// The closest fit of a face's landmarks to where they are expected, or
    /// nothing for landmarks all in one place.
    #[must_use]
    pub fn of(landmarks: &Landmarks) -> Option<Self> {
        let centre = |points: &Landmarks| {
            points.iter().fold([0.0, 0.0], |sum, point| {
                [sum[0] + point[0] / 5.0, sum[1] + point[1] / 5.0]
            })
        };
        let from = centre(landmarks);
        let to = centre(&EXPECTED);
        let mut across = 0.0;
        let mut down = 0.0;
        let mut spread = 0.0;

        for (point, expected) in landmarks.iter().zip(&EXPECTED) {
            let (x, y) = (point[0] - from[0], point[1] - from[1]);
            let (u, v) = (expected[0] - to[0], expected[1] - to[1]);

            across += x.mul_add(u, y * v);
            down += x.mul_add(v, -(y * u));
            spread += x.mul_add(x, y * y);
        }

        (spread > f32::EPSILON && across.hypot(down) > f32::EPSILON).then_some(Self {
            across: across / spread,
            down: down / spread,
            from,
            to,
        })
    }

    /// Where in the picture a point of the recogniser's face comes from.
    #[must_use]
    pub fn source_of(&self, x: f32, y: f32) -> [f32; 2] {
        let (u, v) = (x - self.to[0], y - self.to[1]);
        let size = self.across.mul_add(self.across, self.down * self.down);

        [
            self.across.mul_add(u, self.down * v) / size + self.from[0],
            self.across.mul_add(v, -(self.down * u)) / size + self.from[1],
        ]
    }
}

/// A square picture of blue, green and red bytes.
#[derive(Debug, Clone, Copy)]
pub struct Picture<'a> {
    pub size: usize,
    pub bytes: &'a [u8],
}

impl Picture<'_> {
    fn at(&self, x: f32, y: f32, colour: usize) -> f32 {
        if x < 0.0 || y < 0.0 || x >= self.size as f32 || y >= self.size as f32 {
            return 0.0;
        }

        f32::from(self.bytes[(y as usize * self.size + x as usize) * 3 + colour])
    }

    /// The colour between pixels, by how near each neighbour is.
    #[must_use]
    pub fn between(&self, x: f32, y: f32, colour: usize) -> f32 {
        let (left, top) = (x.floor(), y.floor());
        let (along, under) = (x - left, y - top);
        let mix = |one: f32, other: f32, share: f32| (other - one).mul_add(share, one);

        mix(
            mix(
                self.at(left, top, colour),
                self.at(left + 1.0, top, colour),
                along,
            ),
            mix(
                self.at(left, top + 1.0, colour),
                self.at(left + 1.0, top + 1.0, colour),
                along,
            ),
            under,
        )
    }

    /// The same picture at half the size, each pixel the middle of four.
    #[must_use]
    pub fn halved(&self) -> Vec<u8> {
        let half = self.size / 2;
        let mut smaller = Vec::with_capacity(half * half * 3);

        for y in 0..half {
            for x in 0..half {
                for colour in 0..3 {
                    let sum: u16 = [(0, 0), (1, 0), (0, 1), (1, 1)]
                        .iter()
                        .map(|(right, below)| {
                            let at = (2 * y + below) * self.size + 2 * x + right;

                            u16::from(self.bytes[at * 3 + colour])
                        })
                        .sum();

                    smaller.push((sum / 4) as u8);
                }
            }
        }

        smaller
    }
}

/// How alike two faces are, from their numbers at length one.
#[must_use]
pub fn likeness(one: &[f32], other: &[f32]) -> f32 {
    one.iter().zip(other).map(|(a, b)| a * b).sum()
}

/// A face's numbers brought to length one, so they can be compared.
#[must_use]
pub fn at_length_one(numbers: &[f32]) -> Vec<f32> {
    let length = likeness(numbers, numbers).sqrt().max(f32::EPSILON);

    numbers.iter().map(|number| number / length).collect()
}

#[cfg(test)]
mod tests {
    use super::{
        at_length_one, faces_in, likeness, one_box_each, Alignment, Face, Grid, Picture, EXPECTED,
    };

    fn face(left: f32, score: f32) -> Face {
        Face {
            score,
            left,
            top: 0.0,
            width: 100.0,
            height: 100.0,
            landmarks: EXPECTED,
        }
    }

    fn close(one: f32, other: f32) -> bool {
        (one - other).abs() < 0.01
    }

    #[test]
    fn reads_a_face_from_the_cell_it_is_in() {
        let mut classes = [0.0; 4];
        let mut landmarks = [0.0; 40];
        classes[3] = 0.9;
        landmarks[30] = 0.5;

        let found = faces_in(&Grid {
            stride: 32,
            columns: 2,
            classes: &classes,
            objects: &[1.0; 4],
            boxes: &[0.0; 16],
            landmarks: &landmarks,
        });

        assert_eq!(found.len(), 1);
        assert!(close(found[0].left, 16.0) && close(found[0].top, 16.0));
        assert!(close(found[0].width, 32.0));
        assert!(close(found[0].landmarks[0][0], 48.0) && close(found[0].landmarks[0][1], 32.0));
    }

    #[test]
    fn keeps_one_box_for_each_face_and_the_surest() {
        let kept = one_box_each(vec![face(5.0, 0.85), face(0.0, 0.95), face(300.0, 0.9)]);

        assert_eq!(kept.len(), 2);
        assert!(close(kept[0].score, 0.95) && close(kept[1].left, 300.0));
    }

    #[test]
    fn leaves_a_face_already_straight_where_it_is() {
        let aligned = Alignment::of(&EXPECTED).expect("landmarks apart");
        let [x, y] = aligned.source_of(20.0, 30.0);

        assert!(close(x, 20.0) && close(y, 30.0));
    }

    #[test]
    fn finds_a_face_that_is_turned_larger_and_elsewhere() {
        let turned = EXPECTED.map(|[x, y]| [2.0 * -y + 400.0, 2.0 * x + 50.0]);
        let aligned = Alignment::of(&turned).expect("landmarks apart");
        let [x, y] = aligned.source_of(EXPECTED[2][0], EXPECTED[2][1]);

        assert!((x - turned[2][0]).abs() < 0.1 && (y - turned[2][1]).abs() < 0.1);
    }

    #[test]
    fn gives_nothing_for_landmarks_all_in_one_place() {
        assert!(Alignment::of(&[[4.0, 4.0]; 5]).is_none());
    }

    #[test]
    fn reads_between_pixels_and_black_outside_the_picture() {
        let bytes = [0, 0, 0, 100, 100, 100, 0, 0, 0, 100, 100, 100];
        let picture = Picture {
            size: 2,
            bytes: &bytes,
        };

        assert!(close(picture.between(0.5, 0.0, 0), 50.0));
        assert!(close(picture.between(-5.0, 0.0, 0), 0.0));
        assert_eq!(picture.halved(), vec![50, 50, 50]);
    }

    #[test]
    fn says_the_same_face_is_wholly_alike() {
        let one = at_length_one(&[3.0, 4.0]);

        assert!(close(likeness(&one, &one), 1.0));
        assert!(close(likeness(&one, &at_length_one(&[-4.0, 3.0])), 0.0));
    }

    #[test]
    fn enlarges_a_face_with_its_landmarks() {
        let larger = face(10.0, 0.9).enlarged(2.0);

        assert!(close(larger.left, 20.0) && close(larger.landmarks[0][0], EXPECTED[0][0] * 2.0));
    }
}
