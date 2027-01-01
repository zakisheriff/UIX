import { createProgram, FULLSCREEN_VERTEX } from "../gl/program";
import { createTarget } from "../gl/target";
import type { Pill } from "../math/pill";
import type { Press } from "./press";
import { drawHandAtlas, HAND } from "./hand";
import { RibbonMesh, STRIDE } from "./ribbon";
import { BLUR_FRAGMENT, COMPOSE_FRAGMENT, FIELD_FRAGMENT, FIELD_VERTEX, MASK_FRAGMENT } from "./shaders";
import type { StrandField } from "./strands";

export interface SymbioteFrame {
  width: number;
  height: number;
  dpr: number;
  centerX: number;
  centerY: number;
  pill: Pill;
  tipX: number;
  tipY: number;
  hand: number;
  /** Seconds, for everything that moves by itself. */
  time: number;
  /** Button height at rest. The glove keeps this scale while the body swells. */
  restHeight: number;
  press: Press;
  /** 0 shows the first label, 1 the second. */
  swap: number;
  /** 1 on a black page, where the goo needs a light edge to be seen. */
  night: number;
}

export function createSymbioteRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return null;
  // Blending into half floats needs one of these.
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;

  const fieldPass = createProgram(gl, FIELD_VERTEX, FIELD_FRAGMENT, ["a", "aPast"]);
  const maskPass = createProgram(gl, FULLSCREEN_VERTEX, MASK_FRAGMENT);
  const blurPass = createProgram(gl, FULLSCREEN_VERTEX, BLUR_FRAGMENT);
  const composePass = createProgram(gl, FULLSCREEN_VERTEX, COMPOSE_FRAGMENT);

  const field = createTarget(gl, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.NEAREST);
  const shadowA = createTarget(gl, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
  const shadowB = createTarget(gl, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);

  const mesh = new RibbonMesh();
  const empty = gl.createVertexArray();
  const ribbons = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(ribbons);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, STRIDE * 4, 16);

  const upload = (texture: WebGLTexture, source: HTMLCanvasElement, mipmaps: boolean) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  };
  const handTexture = gl.createTexture()!;
  upload(handTexture, drawHandAtlas(), true);
  const labelTexture = gl.createTexture()!;
  const altTexture = gl.createTexture()!;

  const bind = (unit: number, texture: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.activeTexture(gl.TEXTURE0);
  };
  const triangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  return {
    setLabels(first: HTMLCanvasElement, second: HTMLCanvasElement) {
      upload(labelTexture, first, true);
      upload(altTexture, second, true);
    },

    draw(strands: StrandField, f: SymbioteFrame) {
      const H = f.pill.radius * 2;
      const k = 36 / H;
      const w = Math.max(1, Math.round(f.width * f.dpr));
      const h = Math.max(1, Math.round(f.height * f.dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      field.resize(w, h);
      const sw = Math.max(1, Math.round(f.width / 2));
      const sh = Math.max(1, Math.round(f.height / 2));
      shadowA.resize(sw, sh);
      shadowB.resize(sw, sh);

      // 1. Sum of strand distance fields.
      gl.bindFramebuffer(gl.FRAMEBUFFER, field.framebuffer);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const room = Math.min(f.centerX, f.width - f.centerX) - f.pill.half - f.pill.radius;
      mesh.build(strands, f.pill, f.time, 8 / k, room);
      if (mesh.count > 0) {
        gl.bindVertexArray(ribbons);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.data.subarray(0, mesh.count * STRIDE), gl.DYNAMIC_DRAW);
        gl.enable(gl.BLEND);
        gl.blendEquationSeparate(gl.FUNC_ADD, gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        fieldPass.use();
        gl.uniform2f(fieldPass.u("uCenter"), f.centerX, f.centerY);
        gl.uniform2f(fieldPass.u("uSize"), f.width, f.height);
        gl.uniform1f(fieldPass.u("uK"), k);
        gl.uniform1f(fieldPass.u("uLayer"), 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, mesh.strandStart, mesh.hairStart - mesh.strandStart);
        gl.blendEquation(gl.MAX);
        gl.uniform1f(fieldPass.u("uLayer"), 2);
        gl.drawArrays(gl.TRIANGLE_STRIP, mesh.limbStart, mesh.strandStart - mesh.limbStart);
        gl.uniform1f(fieldPass.u("uLayer"), 3);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, mesh.limbStart);
        gl.uniform1f(fieldPass.u("uLayer"), 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, mesh.hairStart, mesh.count - mesh.hairStart);
        gl.disable(gl.BLEND);
      }

      const shape = (pass: typeof maskPass) => {
        pass.use();
        bind(0, field.texture);
        gl.uniform1i(pass.u("uField"), 0);
        gl.uniform2f(pass.u("uCenter"), f.centerX, f.centerY);
        gl.uniform2f(pass.u("uSize"), f.width, f.height);
        gl.uniform2f(pass.u("uPill"), f.pill.half, f.pill.radius);
        gl.uniform1f(pass.u("uK"), k);
        gl.uniform1f(pass.u("uDpr"), f.dpr);
        gl.uniform1f(pass.u("uTime"), f.time);
        gl.uniform4f(pass.u("uRipple"), f.press.x, f.press.y, f.press.age, f.press.strength);
      };

      // 2. Silhouette, blurred at half size for the shadow.
      gl.bindVertexArray(empty);
      gl.viewport(0, 0, sw, sh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowA.framebuffer);
      shape(maskPass);
      gl.uniform2f(maskPass.u("uTarget"), sw, sh);
      triangle();
      blurPass.use();
      gl.uniform1i(blurPass.u("uTex"), 0);
      const reach = H * 0.22;
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowB.framebuffer);
      bind(0, shadowA.texture);
      gl.uniform2f(blurPass.u("uStep"), reach / f.width, 0);
      triangle();
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowA.framebuffer);
      bind(0, shadowB.texture);
      gl.uniform2f(blurPass.u("uStep"), 0, reach / f.height);
      triangle();

      // 3. Everything on screen.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      shape(composePass);
      bind(1, shadowA.texture);
      bind(2, labelTexture);
      bind(4, altTexture);
      bind(3, handTexture);
      gl.uniform1i(composePass.u("uShadow"), 1);
      gl.uniform1i(composePass.u("uLabel"), 2);
      gl.uniform1i(composePass.u("uAltLabel"), 4);
      gl.uniform1f(composePass.u("uSwap"), f.swap);
      gl.uniform1f(composePass.u("uNight"), f.night);
      gl.uniform1i(composePass.u("uHand"), 3);
      const at = f.pill.at(strands.anchor);
      gl.uniform2f(composePass.u("uBump"), at.x - at.nx * H * 0.19, at.y - at.ny * H * 0.19);
      gl.uniform1f(composePass.u("uStretch"), strands.stretch * strands.attach);
      gl.uniform2f(composePass.u("uTip"), f.tipX, f.tipY);
      gl.uniform1f(composePass.u("uHandOn"), f.hand);
      gl.uniform1f(composePass.u("uCoat"), strands.coat);
      gl.uniform4f(composePass.u("uGlove"), HAND.width, HAND.height, HAND.hotspot[0], HAND.hotspot[1]);
      const push = 1 - 0.07 * f.press.depth.value;
      gl.uniform1f(composePass.u("uGloveScale"), (f.restHeight * push) / HAND.unitsPerHeight);
      gl.uniform1f(composePass.u("uPress"), f.press.depth.value);
      const texels = (0.64 * HAND.unitsPerHeight) / (f.restHeight * f.dpr);
      gl.uniform1f(composePass.u("uGloveLod"), Math.max(0, Math.log2(texels)));
      triangle();
    },
  };
}
