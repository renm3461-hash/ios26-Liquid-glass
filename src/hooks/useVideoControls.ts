import { useState, useEffect, useCallback, RefObject, SyntheticEvent } from 'react';

interface VideoState {
  progress: number;
  duration: number;
  volume: number;
  muted: boolean;
}

export function useVideoControls(videoRef: RefObject<HTMLVideoElement>) {
  const [videoState, setVideoState] = useState<VideoState>({
    progress: 0,
    duration: 0,
    volume: 50,
    muted: true,
  });

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = videoState.volume / 100;
    }
  }, [videoState.volume, videoRef]);

  const toggleMute = useCallback(() => {
    setVideoState(prev => ({ ...prev, muted: !prev.muted }));
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
    }
  }, [videoRef]);

  const setVolume = useCallback((volume: number) => {
    setVideoState(prev => ({ ...prev, volume }));
    if (videoRef.current) {
      videoRef.current.volume = volume / 100;
      if (videoRef.current.muted && volume > 0) {
        videoRef.current.muted = false;
        setVideoState(prev => ({ ...prev, muted: false }));
      }
    }
  }, [videoRef]);

  const seekTo = useCallback((time: number) => {
    setVideoState(prev => ({ ...prev, progress: time }));
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  }, [videoRef]);

  const handleLoadedMetadata = useCallback((e: SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setVideoState(prev => ({ 
      ...prev, 
      duration: video.duration,
      progress: video.currentTime,
    }));
  }, []);

  const handleTimeUpdate = useCallback((e: SyntheticEvent<HTMLVideoElement>) => {
    setVideoState(prev => ({ ...prev, progress: e.currentTarget.currentTime }));
  }, []);

  return {
    ...videoState,
    toggleMute,
    setVolume,
    seekTo,
    handleLoadedMetadata,
    handleTimeUpdate,
  };
}
