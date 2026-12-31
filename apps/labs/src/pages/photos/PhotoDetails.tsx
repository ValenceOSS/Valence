import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import type { LibraryPhoto } from "@ValenceLabsSite/pages/photos/LibraryPhoto.types";

const LARGE = 1600;

/** What the lab's viewer says about a photo in its details panel. */
const PhotoDetails = ({ photo }: { photo: LibraryPhoto }) => (
  <div className="grid gap-4 p-5">
    <div className="grid gap-1">
      <h2 className="m-0 text-[17px] font-semibold">{photo.alt}</h2>
      <p className="m-0 text-[13px] text-muted">{photo.taken}</p>
    </div>
    <div className="grid gap-0.5">
      <ListFact label="Place">{photo.place}</ListFact>
      <ListFact label="Camera">{photo.camera}</ListFact>
      <ListFact label="Settings">{photo.settings}</ListFact>
      <ListFact label="Size">{`${LARGE} × ${Math.round((LARGE * photo.height) / photo.width)}`}</ListFact>
    </div>
  </div>
);
PhotoDetails.displayName = "PhotoDetails";

export { PhotoDetails };
