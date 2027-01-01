/** Scene measurements, in the 960 x 720 space the shader is drawn in. */
export const SCENE = {
  width: 960,
  height: 720,
  centerX: 480,
  centerY: 360,
  /** Half length of the groove's straight part. Also how far the ball travels from centre. */
  travel: 172,
  grooveRadius: 135,
  ballRadius: 122.5,
};

/** Scale that fits the scene inside a box. */
export const sceneScale = (width: number, height: number) =>
  Math.min(width / SCENE.width, height / SCENE.height);
