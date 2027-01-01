import { createProgram, FULLSCREEN_VERTEX } from "../gl/program";
import { sceneScale, SCENE } from "./scene";
import { SCENE_FRAGMENT } from "./shaders";

export interface DiscoFrame {
  /** Ball position from 0 (off) to 1 (on). */
  position: number;
  night: number;
  /** Seconds, for drifting colours. */
  time: number;
  spin: Float32Array;
}

export function createDiscoRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = createProgram(gl, FULLSCREEN_VERTEX, SCENE_FRAGMENT);
  const empty = gl.createVertexArray();

  return {
    resize(width: number, height: number) {
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
    },
    draw({ position, night, time, spin }: DiscoFrame) {
      const { width, height } = canvas;
      gl.viewport(0, 0, width, height);
      gl.bindVertexArray(empty);
      program.use();
      gl.uniform2f(program.u("uSize"), width, height);
      gl.uniform1f(program.u("uScale"), sceneScale(width, height));
      gl.uniform1f(program.u("uBall"), (position * 2 - 1) * SCENE.travel);
      gl.uniform1f(program.u("uNight"), night);
      gl.uniform1f(program.u("uTime"), time);
      gl.uniformMatrix3fv(program.u("uSpin"), false, spin);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
