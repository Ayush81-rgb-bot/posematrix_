import { useEffect, useRef, useState, useCallback } from 'react';
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import type { PostureLandmark, PostureAnalysis } from '../types/posture';
import { analyzePosture } from '../utils/postureAnalysis';
import { drawSkeleton, drawAngleIndicator } from '../utils/skeletonDrawer';

interface UsePoseDetectionOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

interface UsePoseDetectionResult {
  isLoading: boolean;
  isDetecting: boolean;
  error: string | null;
  analysis: PostureAnalysis | null;
  startDetection: () => void;
  stopDetection: () => void;
}

export function usePoseDetection({
  videoRef,
  canvasRef,
}: UsePoseDetectionOptions): UsePoseDetectionResult {
  const [isLoading, setIsLoading] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PostureAnalysis | null>(null);

  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const detectingRef = useRef(false);

  const initializePoseLandmarker = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm'
      );
      const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
      poseLandmarkerRef.current = poseLandmarker;
    } catch (err) {
      setError('Failed to initialize pose detection. Please check your connection and try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const detectPose = useCallback(() => {
    if (!detectingRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const poseLandmarker = poseLandmarkerRef.current;

    if (!video || !canvas || !poseLandmarker) {
      animationFrameRef.current = requestAnimationFrame(detectPose);
      return;
    }

    if (video.readyState < 2) {
      animationFrameRef.current = requestAnimationFrame(detectPose);
      return;
    }

    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animationFrameRef.current = requestAnimationFrame(detectPose);
        return;
      }

      try {
        const results = poseLandmarker.detectForVideo(video, performance.now());

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0] as PostureLandmark[];
          const postureAnalysis = analyzePosture(landmarks);
          setAnalysis(postureAnalysis);
          drawSkeleton(ctx, landmarks, postureAnalysis, canvas.width, canvas.height);
          if (postureAnalysis) {
            drawAngleIndicator(ctx, landmarks, postureAnalysis, canvas.width, canvas.height);
          }
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          setAnalysis(null);
        }
      } catch (err) {
        console.error('Detection error:', err);
      }
    }

    animationFrameRef.current = requestAnimationFrame(detectPose);
  }, [videoRef, canvasRef]);

  const startDetection = useCallback(async () => {
    if (!poseLandmarkerRef.current) {
      await initializePoseLandmarker();
    }
    detectingRef.current = true;
    setIsDetecting(true);
    animationFrameRef.current = requestAnimationFrame(detectPose);
  }, [initializePoseLandmarker, detectPose]);

  const stopDetection = useCallback(() => {
    detectingRef.current = false;
    setIsDetecting(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setAnalysis(null);
  }, [canvasRef]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      poseLandmarkerRef.current?.close();
    };
  }, []);

  return { isLoading, isDetecting, error, analysis, startDetection, stopDetection };
}
