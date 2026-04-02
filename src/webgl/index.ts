import { vertexShaderSource, fragmentShaderSource } from './shaders';

export function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createProgram(
  gl: WebGLRenderingContext, 
  vertexShader: WebGLShader, 
  fragmentShader: WebGLShader
): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export interface UniformLocations {
  u_texture: WebGLUniformLocation | null;
  u_resolution: WebGLUniformLocation | null;
  u_texResolution: WebGLUniformLocation | null;
  u_glassPos: WebGLUniformLocation | null;
  u_glassRadius: WebGLUniformLocation | null;
  u_refraction: WebGLUniformLocation | null;
  u_edgeWidth: WebGLUniformLocation | null;
  u_dispersion: WebGLUniformLocation | null;
  u_lightDir: WebGLUniformLocation | null;
}

export function initWebGL(canvas: HTMLCanvasElement): {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  uniforms: UniformLocations;
} | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) {
    console.error('WebGL not supported');
    return null;
  }

  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
  if (!vertexShader || !fragmentShader) return null;

  const program = createProgram(gl, vertexShader, fragmentShader);
  if (!program) return null;

  // Set up position buffer
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  const positions = new Float32Array([
    -1.0, -1.0,
     1.0, -1.0,
    -1.0,  1.0,
     1.0,  1.0,
  ]);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

  const positionLocation = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

  const uniforms: UniformLocations = {
    u_texture: gl.getUniformLocation(program, 'u_texture'),
    u_resolution: gl.getUniformLocation(program, 'u_resolution'),
    u_texResolution: gl.getUniformLocation(program, 'u_texResolution'),
    u_glassPos: gl.getUniformLocation(program, 'u_glassPos'),
    u_glassRadius: gl.getUniformLocation(program, 'u_glassRadius'),
    u_refraction: gl.getUniformLocation(program, 'u_refraction'),
    u_edgeWidth: gl.getUniformLocation(program, 'u_edgeWidth'),
    u_dispersion: gl.getUniformLocation(program, 'u_dispersion'),
    u_lightDir: gl.getUniformLocation(program, 'u_lightDir'),
  };

  return { gl, program, uniforms };
}

export function setupTexture(
  gl: WebGLRenderingContext,
  source: HTMLImageElement | HTMLVideoElement
): WebGLTexture | null {
  const texture = gl.createTexture();
  if (!texture) return null;

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

  return texture;
}
