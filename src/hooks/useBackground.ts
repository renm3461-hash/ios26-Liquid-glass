import { useState, useEffect, useCallback, ChangeEvent } from 'react';

interface BackgroundState {
  type: 'image' | 'video';
  imageSrc: string;
  videoSrc: string;
}

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=80";

export function useBackground() {
  const [background, setBackground] = useState<BackgroundState>({
    type: 'image',
    imageSrc: DEFAULT_IMAGE,
    videoSrc: '',
  });

  const handleFileChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Cleanup old blob URL if it exists
      if (background.imageSrc.startsWith('blob:')) {
        URL.revokeObjectURL(background.imageSrc);
      }
      if (background.videoSrc.startsWith('blob:')) {
        URL.revokeObjectURL(background.videoSrc);
      }
      
      const url = URL.createObjectURL(file);
      if (file.type.startsWith('video/')) {
        setBackground(prev => ({ ...prev, type: 'video', videoSrc: url }));
      } else {
        setBackground(prev => ({ ...prev, type: 'image', imageSrc: url }));
      }
    }
  }, [background.imageSrc, background.videoSrc]);

  const resetBackground = useCallback(() => {
    if (background.imageSrc.startsWith('blob:')) {
      URL.revokeObjectURL(background.imageSrc);
    }
    if (background.videoSrc.startsWith('blob:')) {
      URL.revokeObjectURL(background.videoSrc);
    }
    setBackground({
      type: 'image',
      imageSrc: DEFAULT_IMAGE,
      videoSrc: '',
    });
  }, [background.imageSrc, background.videoSrc]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (background.imageSrc.startsWith('blob:')) {
        URL.revokeObjectURL(background.imageSrc);
      }
      if (background.videoSrc.startsWith('blob:')) {
        URL.revokeObjectURL(background.videoSrc);
      }
    };
  }, [background.imageSrc, background.videoSrc]);

  return {
    ...background,
    handleFileChange,
    resetBackground,
  };
}
