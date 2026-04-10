import type { PostureLandmark, PostureAnalysis } from '../types/posture';

const POSE_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 7],
  [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10],
  [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [27, 31], [29, 31],
  [24, 26], [26, 28], [28, 30], [28, 32], [30, 32],
];

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: PostureLandmark[],
  analysis: PostureAnalysis | null,
  canvasWidth: number,
  canvasHeight: number
): void {
  if (!landmarks || landmarks.length === 0) return;

  const isSlouching = analysis?.isSlouchingNeck || analysis?.isSlouchingShoulder;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
    const start = landmarks[startIdx];
    const end = landmarks[endIdx];

    if (!start || !end) continue;
    if ((start.visibility ?? 0) < 0.3 || (end.visibility ?? 0) < 0.3) continue;

    const isNeckConnection =
      (startIdx <= 8 && endIdx <= 8) ||
      (startIdx === 11 && endIdx === 12);

    let strokeColor = '#00e5ff';
    if (isSlouching && isNeckConnection) {
      strokeColor = '#ff4444';
    } else if (isSlouching) {
      strokeColor = '#ffaa00';
    }

    ctx.beginPath();
    ctx.moveTo(start.x * canvasWidth, start.y * canvasHeight);
    ctx.lineTo(end.x * canvasWidth, end.y * canvasHeight);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = 8;
    ctx.stroke();
  }

  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    if (!lm || (lm.visibility ?? 0) < 0.3) continue;

    const x = lm.x * canvasWidth;
    const y = lm.y * canvasHeight;

    const isKeyPoint = [0, 7, 8, 11, 12].includes(i);
    const radius = isKeyPoint ? 6 : 4;

    let fillColor = '#ffffff';
    if (isSlouching && [0, 7, 8, 11, 12].includes(i)) {
      fillColor = '#ff4444';
    }

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = fillColor;
    ctx.shadowColor = fillColor;
    ctx.shadowBlur = 10;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, radius + 2, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 0;
    ctx.stroke();
  }

  ctx.shadowBlur = 0;
}

export function drawAngleIndicator(
  ctx: CanvasRenderingContext2D,
  landmarks: PostureLandmark[],
  analysis: PostureAnalysis,
  canvasWidth: number,
  canvasHeight: number
): void {
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftEar = landmarks[7];
  const rightEar = landmarks[8];

  if (!leftShoulder || !rightShoulder || !leftEar || !rightEar) return;

  const midShoulderX = ((leftShoulder.x + rightShoulder.x) / 2) * canvasWidth;
  const midShoulderY = ((leftShoulder.y + rightShoulder.y) / 2) * canvasHeight;
  const midEarX = ((leftEar.x + rightEar.x) / 2) * canvasWidth;
  const midEarY = ((leftEar.y + rightEar.y) / 2) * canvasHeight;

  const color = analysis.isSlouchingNeck ? '#ff4444' : '#00e5ff';

  ctx.beginPath();
  ctx.moveTo(midShoulderX, midShoulderY - 60);
  ctx.lineTo(midShoulderX, midShoulderY);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(midShoulderX, midShoulderY);
  ctx.lineTo(midEarX, midEarY);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  const labelX = midShoulderX + 12;
  const labelY = (midShoulderY + midEarY) / 2;

  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.fillText(`${analysis.neckAngle.toFixed(1)}°`, labelX, labelY);
  ctx.shadowBlur = 0;
}
