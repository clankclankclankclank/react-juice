type Uniform = number | readonly number[] | Float32Array;

export interface PixelShader {
  /** Draws the shader. Numbers and 2–4 item arrays map to float/vec; a Float32Array maps to vec4[]. */
  draw(uniforms: Record<string, Uniform>, maxDpr?: number): void;
  /** Uploads an image for the `uImage` sampler. */
  setImage(image: HTMLCanvasElement): void;
  dispose(): void;
}

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const HEADER = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uDpr;
out vec4 outColor;
`;

/**
 * Full-canvas WebGL 2 shader. Every shader gets `uSize` (CSS pixels) and `uDpr`.
 * Returns null when WebGL 2 is missing, so callers can keep their plain fallback.
 */
export function createPixelShader(canvas: HTMLCanvasElement, fragment: string, onRestore: () => void): PixelShader | null {
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true });
  if (!gl) return null;
  let program: WebGLProgram | null = null;
  let locations = new Map<string, WebGLUniformLocation | null>();
  let image: HTMLCanvasElement | null = null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const upload = () => {
    if (!image || gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D) ?? gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const setup = () => {
    if (gl.isContextLost()) return;
    const next = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, HEADER + fragment]] as const) {
      const shader = compile(type, source);
      gl.attachShader(next, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(next);
    if (!gl.getProgramParameter(next, gl.LINK_STATUS)) {
      const shaders = gl.getAttachedShaders(next) ?? [];
      console.error('Pixel shader failed:', gl.getProgramInfoLog(next), ...shaders.map(s => gl.getShaderInfoLog(s)));
      return;
    }
    program = next;
    locations = new Map();
    upload();
  };
  const lost = (event: Event) => {
    event.preventDefault();
    program = null;
  };
  const restored = () => {
    setup();
    onRestore();
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  setup();

  const set = (name: string, value: Uniform) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program!, name));
    const at = locations.get(name)!;
    if (typeof value === 'number') gl.uniform1f(at, value);
    else if (value instanceof Float32Array) gl.uniform4fv(at, value);
    else if (value.length === 2) gl.uniform2fv(at, value);
    else if (value.length === 3) gl.uniform3fv(at, value);
    else gl.uniform4fv(at, value);
  };

  return {
    draw(uniforms, maxDpr = 2) {
      if (!program) return;
      const dpr = Math.min(devicePixelRatio, maxDpr);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      set('uSize', [width / dpr, height / dpr]);
      set('uDpr', dpr);
      for (const name in uniforms) set(name, uniforms[name]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    setImage(next) {
      image = next;
      upload();
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      gl.deleteProgram(program);
      program = null;
    }
  };
}

const colors = new Map<string, readonly [number, number, number]>();
let swatch: CanvasRenderingContext2D | null = null;

/** Turns any resolved CSS color (hex, rgb, oklch, …) into red, green and blue from 0 to 1. */
export function toRgb(color: string): readonly [number, number, number] {
  const known = colors.get(color);
  if (known) return known;
  swatch ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  if (!swatch) return [0, 0, 0];
  swatch.clearRect(0, 0, 1, 1);
  swatch.fillStyle = color;
  swatch.fillRect(0, 0, 1, 1);
  const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
  const rgb = [r / 255, g / 255, b / 255] as const;
  if (colors.size > 200) colors.clear();
  colors.set(color, rgb);
  return rgb;
}
