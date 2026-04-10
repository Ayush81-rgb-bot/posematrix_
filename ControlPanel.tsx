import React, { useRef, useEffect } from 'react';
import type { PostureAnalysis } from '../types/posture';

interface CameraViewProps {
  isStreaming: boolean;
  isDetecting: boolean;
  analysis: PostureAnalysis | null;
  onVideoReady: (videoEl: HTMLVideoElement) => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export const CameraView: React.FC<CameraViewProps> = ({
  isStreaming,
  isDetecting,
  analysis,
  onVideoReady,
  canvasRef,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      onVideoReady(videoRef.current);
    }
  }, [onVideoReady]);

  const isSlouching = analysis?.isSlouchingNeck || analysis?.isSlouchingShoulder;

  return (
    <div className={`camera-view ${isSlouching && isDetecting ? 'camera-view--alert' : ''}`}>
      <video
        ref={videoRef}
        className="camera-view__video"
        autoPlay
        playsInline
        muted
      />
      <canvas
        ref={canvasRef}
        className="camera-view__canvas"
      />
      {!isStreaming && (
        <div className="camera-view__placeholder">
          <div className="camera-view__placeholder-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M23 7l-7 5 7 5V7z" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
          </div>
          <p>Click "Start Camera" to begin</p>
        </div>
      )}
      {isStreaming && !isDetecting && (
        <div className="camera-view__overlay-hint">
          <span>Camera ready — click "Start Analysis" to detect posture</span>
        </div>
      )}
      {isDetecting && (
        <div className="camera-view__status-badge">
          <span className="camera-view__status-dot" />
          <span>LIVE</span>
        </div>
      )}
    </div>
  );
};
