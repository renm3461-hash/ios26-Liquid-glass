export interface GlassParams {
  refraction: number;
  edgeWidth: number;
  dispersion: number;
  size: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface BackgroundState {
  type: 'image' | 'video';
  imageSrc: string;
  videoSrc: string;
}
