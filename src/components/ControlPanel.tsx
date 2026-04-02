import React, { useState } from 'react';

interface BackgroundState {
  type: 'image' | 'video';
  imageSrc: string;
  videoSrc: string;
}

interface VideoControls {
  progress: number;
  duration: number;
  volume: number;
  muted: boolean;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  seekTo: (time: number) => void;
}

interface GlassParams {
  refraction: number;
  edgeWidth: number;
  dispersion: number;
  size: number;
  updateParam: <K extends keyof GlassParams>(key: K, value: GlassParams[K]) => void;
}

interface GyroState {
  gyroEnabled: boolean;
  needsPermission: boolean;
  requestPermission: () => Promise<boolean>;
}

interface ControlPanelProps {
  background: BackgroundState & { handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void; resetBackground: () => void };
  videoControls: VideoControls;
  glassParams: GlassParams;
  gyroState: GyroState;
  onRequestEnableGyro: () => void;
}

export default function ControlPanel({ 
  background, 
  videoControls, 
  glassParams, 
  gyroState,
  onRequestEnableGyro,
}: ControlPanelProps) {
  const [isPanelOpen, setIsPanelOpen] = useState(true);

  return (
    <div className={`fixed top-5 right-5 z-[100] transition-transform duration-300 ${isPanelOpen ? 'translate-x-0' : 'translate-x-[calc(100%+1.25rem)]'}`}>
      <button
        onClick={() => setIsPanelOpen(!isPanelOpen)}
        className="absolute -left-10 top-4 w-10 h-10 flex items-center justify-center bg-black/50 hover:bg-black/70 text-white rounded-l-xl backdrop-blur-md transition-colors border border-r-0 border-white/10"
        title={isPanelOpen ? "收起面板" : "展开面板"}
      >
        {isPanelOpen ? '▶' : '◀'}
      </button>
      
      <div className="bg-black/50 text-white p-5 rounded-2xl backdrop-blur-md text-sm w-64 border border-white/10 shadow-2xl">
        {/* Background Settings */}
        <div className="mb-5 pb-4 border-b border-white/10">
          <p className="font-bold mb-3 text-xs uppercase tracking-widest opacity-70">背景设置</p>
          <div className="flex gap-2">
            <label className="flex-1 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg cursor-pointer text-center transition-colors border border-white/5">
              上传背景
              <input type="file" accept="image/*,video/*" onChange={background.handleFileChange} className="hidden" />
            </label>
            <button 
              onClick={background.resetBackground}
              className="bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg transition-colors border border-white/5"
            >
              重置
            </button>
          </div>
        </div>

        {/* Video Controls */}
        {background.type === 'video' && (
          <div className="mb-5 pb-4 border-b border-white/10">
            <p className="font-bold mb-3 text-xs uppercase tracking-widest opacity-70">视频控制</p>
            <div className="flex items-center gap-3">
              <button
                onClick={videoControls.toggleMute}
                className="w-8 h-8 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-lg transition-colors border border-white/5 text-base"
              >
                {videoControls.muted ? '🔇' : '🔊'}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={videoControls.volume}
                onChange={(e) => {
                  const vol = Number(e.target.value);
                  videoControls.setVolume(vol);
                }}
                className="flex-1 accent-white"
              />
              <span className="w-8 text-right opacity-60 tabular-nums">{videoControls.volume}</span>
            </div>
            <div className="flex items-center gap-3 mt-3">
              <span className="text-xs opacity-60">进度</span>
              <input
                type="range"
                min="0"
                max={videoControls.duration || 100}
                step="0.1"
                value={videoControls.progress}
                onChange={(e) => videoControls.seekTo(Number(e.target.value))}
                className="flex-1 accent-white"
              />
            </div>
          </div>
        )}

        {/* Glass Parameters */}
        <p className="font-bold mb-3 text-xs uppercase tracking-widest opacity-70">玻璃参数</p>
        
        {/* Gyroscope Permission */}
        {gyroState.needsPermission && !gyroState.gyroEnabled && (
          <button 
            onClick={async () => {
              const granted = await gyroState.requestPermission();
              if (granted) onRequestEnableGyro();
            }}
            className="w-full mb-4 bg-blue-500/80 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm transition-colors shadow-lg"
          >
            📱 开启陀螺仪高光
          </button>
        )}
        
        {/* Refraction */}
        <label className="block mb-3">
          折射强度:
          <div className="flex items-center mt-1">
            <input
              type="range"
              min="0"
              max="100"
              value={glassParams.refraction}
              onChange={(e) => glassParams.updateParam('refraction', Number(e.target.value))}
              className="flex-1 accent-white"
            />
            <span className="ml-3 w-8 text-right opacity-60 tabular-nums">{glassParams.refraction}</span>
          </div>
        </label>

        {/* Edge Width */}
        <label className="block mb-3">
          边缘宽度:
          <div className="flex items-center mt-1">
            <input
              type="range"
              min="5"
              max="40"
              value={glassParams.edgeWidth}
              onChange={(e) => glassParams.updateParam('edgeWidth', Number(e.target.value))}
              className="flex-1 accent-white"
            />
            <span className="ml-3 w-8 text-right opacity-60 tabular-nums">{glassParams.edgeWidth}</span>
          </div>
        </label>

        {/* Dispersion */}
        <label className="block mb-3">
          色散强度:
          <div className="flex items-center mt-1">
            <input
              type="range"
              min="0"
              max="100"
              value={glassParams.dispersion}
              onChange={(e) => glassParams.updateParam('dispersion', Number(e.target.value))}
              className="flex-1 accent-white"
            />
            <span className="ml-3 w-8 text-right opacity-60 tabular-nums">{glassParams.dispersion}</span>
          </div>
        </label>

        {/* Size */}
        <label className="block mb-3">
          玻璃大小:
          <div className="flex items-center mt-1">
            <input
              type="range"
              min="80"
              max="200"
              value={glassParams.size}
              onChange={(e) => glassParams.updateParam('size', Number(e.target.value))}
              className="flex-1 accent-white"
            />
            <span className="ml-3 w-8 text-right opacity-60 tabular-nums">{glassParams.size}</span>
          </div>
        </label>
      </div>
    </div>
  );
}
