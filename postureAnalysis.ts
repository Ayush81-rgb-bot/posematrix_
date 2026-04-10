export interface PostureLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PostureAnalysis {
  neckAngle: number;
  shoulderAngle: number;
  isSlouchingNeck: boolean;
  isSlouchingShoulder: boolean;
  confidence: number;
}

export interface PostureState {
  analysis: PostureAnalysis | null;
  alertActive: boolean;
  alertMessage: string;
}

export const SLOUCH_NECK_THRESHOLD = 20;
export const SLOUCH_SHOULDER_THRESHOLD = 15;
