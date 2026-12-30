import { IndexerFailure } from "@ValenceRequests/indexers/IndexerFailure";
import { toMessage } from "@ValenceI18n/toMessage";

class CaptchaNeeded extends IndexerFailure {
  public readonly image: string;

  public constructor(image: string) {
    super(toMessage("requests.indexers.captchaNeeded.typeTheCharactersInThePicture"));
    this.name = "CaptchaNeeded";
    this.image = image;
  }
}

export { CaptchaNeeded };
