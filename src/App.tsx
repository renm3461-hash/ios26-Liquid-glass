import React, { useRef, useCallback, useEffect } from 'react';
import { useGyroscope } from './hooks/useGyroscope';
import { useVideoControls } from './hooks/useVideoControls';
import { useBackground } from './hooks/useBackground';
import { useGlassInteraction, useGlassParams } from './hooks/useGlassInteraction';
import { useWebGL } from './hooks/useWebGL';
import ControlPanel from './components/ControlPanel';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Custom hooks
  const { gyroEnabled, needsPermission, requestPermission, setGyroEnabled } = useGyroscope();
  const videoControls = useVideoControls(videoRef);
  const background = useBackground();
  const glassParams = useGlassParams();
  const { glassPos, lightDir, updateLightDir } = useGlassInteraction(canvasRef, glassParams, () => {});
  const { requestRender, loadTexture } = useWebGL(canvasRef, videoRef, {
    glassPos,
    lightDir,
    params: { ...glassParams, bgType: background.type },
  });

  // Handle gyroscope for dynamic lighting
  useEffect(() => {
    if (!gyroEnabled) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      let { gamma, beta } = event;
      if (gamma !== null && beta !== null) {
        let x = gamma / 45.0;
        let y = (beta - 45.0) / 45.0;
        
        x = Math.max(-1.5, Math.min(1.5, x));
        y = Math.max(-1.5, Math.min(1.5, y));
        
        if (Math.abs(x) < 0.01 && Math.abs(y) < 0.01) {
          x = -1.0;
          y = -1.0;
        }
        
        updateLightDir({ x, y });
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [gyroEnabled, updateLightDir]);

  // Handle image load
  const handleImageLoad = useCallback(() => {
    if (background.type !== 'image' || !imgRef.current) return;
    loadTexture(imgRef.current, { 
      width: imgRef.current.naturalWidth, 
      height: imgRef.current.naturalHeight 
    });
  }, [background.type, loadTexture]);

  // Handle video load
  const handleVideoLoad = useCallback(() => {
    if (background.type !== 'video' || !videoRef.current) return;
    const video = videoRef.current;
    if (video.readyState >= 2) {
      loadTexture(video, { width: video.videoWidth, height: video.videoHeight });
      video.play().catch(console.error);
    }
  }, [background.type, loadTexture]);

  // Ensure image/video loads if it's already cached
  useEffect(() => {
    if (background.type === 'image' && imgRef.current?.complete) {
      handleImageLoad();
    } else if (background.type === 'video' && videoRef.current?.readyState >= 2) {
      handleVideoLoad();
    }
  }, [background.type, background.imageSrc, background.videoSrc, handleImageLoad, handleVideoLoad]);

  // Trigger render when parameters change
  useEffect(() => {
    requestRender();
  }, [glassParams, background.type, requestRender]);

  return (
    <div className="w-screen h-screen overflow-hidden bg-black font-sans relative">
      {background.type === 'image' && (
        <img
          ref={imgRef}
          src={background.imageSrc}
          crossOrigin={background.imageSrc.startsWith('http') ? "anonymous" : undefined}
          alt="Background"
          className="hidden"
          onLoad={handleImageLoad}
        />
      )}
      {background.type === 'video' && (
        <video
          ref={videoRef}
          src={background.videoSrc}
          crossOrigin={background.videoSrc.startsWith('http') ? "anonymous" : undefined}
          className="hidden"
          loop
          muted={videoControls.muted}
          playsInline
          onLoadedMetadata={videoControls.handleLoadedMetadata}
          onTimeUpdate={videoControls.handleTimeUpdate}
          onPlay={requestRender}
        />
      )}

      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" />

      <ControlPanel
        background={background}
        videoControls={videoControls}
        glassParams={glassParams}
        gyroState={{ gyroEnabled, needsPermission, requestPermission }}
        onRequestEnableGyro={() => setGyroEnabled(true)}
      />
    </div>
  );
}
