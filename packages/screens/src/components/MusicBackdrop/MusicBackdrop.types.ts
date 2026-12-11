type BackdropLook = 'melted' | 'sharp' | 'behind';

type MusicBackdropProps = {
  src: string | null;
  look?: BackdropLook;
};

export type { BackdropLook, MusicBackdropProps };
