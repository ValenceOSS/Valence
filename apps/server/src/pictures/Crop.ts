type Crop = {
  aspect: number;
  longestEdge: number;
  quality: number;
  moving?: { longestEdge: number; quality: number };
};

export type { Crop };
