/**
 * What a profile's face is carried as between screens, the same wherever it is drawn, so the face
 * on one screen flies to the same face on the next.
 *
 * @param profileId - Whose face.
 * @returns Its tag.
 */
const faceTag = (profileId: string): string => `face:${profileId}`;

export { faceTag };
