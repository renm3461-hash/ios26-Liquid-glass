import { useEffect, useRef, useCallback } from 'react';

interface UseWebGLParams {
  glassPos: React.MutableRefObject<{ x: number; y: number }>;
  lightDir: React.MutableRefObject<{ x: number; y: number }>;
  params: {
    refraction: number;
    edgeWidth: number;
    dispersion: number;
    size: number;
    bgType: 'image' | 'video';
  };
}

export function useWebGL(canvasRef: React.RefObject<HTMLCanvasElement>, videoRef: React.RefObject<HTMLVideoElement>, { glassPos, lightDir, params }: UseWebGLParams) {
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const textureRef = useRef<WebGLTexture | null>(null);
  const uniformsRef = useRef<Record<string, WebGLUniformLocation | null>>({});
  const renderPending = useRef(false);

  const renderFrame = useCallback(() => {
    const gl = glRef.current;
    const program = programRef.current;
    const uniforms = uniformsRef.current;
    const texture = textureRef.current;
    if (!gl || !program || !texture) return;

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);

    // Bind texture to unit 0
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    // Update texture if video
    if (params.bgType === 'video' && videoRef.current && videoRef.current.readyState >= 2) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoRef.current);
    }

    gl.uniform1i(uniforms.u_texture, 0);
    gl.uniform2f(uniforms.u_resolution, gl.canvas.width, gl.canvas.height);
    gl.uniform2f(uniforms.u_glassPos, glassPos.current.x, glassPos.current.y);
    gl.uniform1f(uniforms.u_glassRadius, params.size);
    gl.uniform1f(uniforms.u_refraction, params.refraction / 100);
    gl.uniform1f(uniforms.u_edgeWidth, params.edgeWidth / 100);
    gl.uniform1f(uniforms.u_dispersion, params.dispersion / 100);
    gl.uniform2f(uniforms.u_lightDir, lightDir.current.x, lightDir.current.y);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    renderPending.current = false;

    if (params.bgType === 'video' && videoRef.current && !videoRef.current.paused) {
      renderPending.current = true;
      requestAnimationFrame(renderFrame);
    }
  }, [glassPos, lightDir, params, videoRef]);

  const requestRender = useCallback(() => {
    if (!renderPending.current) {
      renderPending.current = true;
      requestAnimationFrame(renderFrame);
    }
  }, [renderFrame]);

  // Initialize WebGL
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) {
      console.error('WebGL not supported');
      return;
    }
    glRef.current = gl;

    const vertexShaderSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      precision highp float;
      uniform sampler2D u_texture;
      uniform vec2 u_resolution;
      uniform vec2 u_texResolution;
      uniform vec2 u_glassPos;
      uniform float u_glassRadius;
      uniform float u_refraction;
      uniform float u_edgeWidth;
      uniform float u_dispersion;
      uniform vec2 u_lightDir;

      vec2 getCoverUV(vec2 pos) {
          vec2 uv = pos / u_resolution;
          float rs = u_resolution.x / u_resolution.y;
          float ri = u_texResolution.x / u_texResolution.y;
          vec2 st = rs < ri ? vec2(uv.x * rs / ri, uv.y) : vec2(uv.x, uv.y * ri / rs);
          vec2 offset = (vec2(1.0) - (rs < ri ? vec2(rs / ri, 1.0) : vec2(1.0, ri / rs))) * 0.5;
          return st + offset;
      }

      void main() {
          vec2 pixelPos = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);
          vec2 d = pixelPos - u_glassPos;
          float dist = length(d);

          if (dist > u_glassRadius) {
              gl_FragColor = texture2D(u_texture, getCoverUV(pixelPos));
              return;
          }

          vec2 dir = dist > 0.0 ? d / dist : vec2(0.0);
          float edgePixels = u_glassRadius * u_edgeWidth;
          float edgeStart = u_glassRadius - edgePixels;

          vec2 samplePos = pixelPos;
          float dispersionAmount = 0.0;

          if (dist > edgeStart) {
              float edgeProgress = (dist - edgeStart) / edgePixels;
              float layerFactor = edgeProgress * edgeProgress;
              float maxOffset = u_refraction * edgePixels * 1.5;
              float offset = layerFactor * maxOffset;

              samplePos = pixelPos - dir * offset;
              dispersionAmount = layerFactor * u_dispersion * edgePixels * 0.15;
          }

          if (dispersionAmount > 0.5) {
              float r = texture2D(u_texture, getCoverUV(samplePos + dir * dispersionAmount)).r;
              float g = texture2D(u_texture, getCoverUV(samplePos)).g;
              float b = texture2D(u_texture, getCoverUV(samplePos - dir * dispersionAmount)).b;
              gl_FragColor = vec4(r, g, b, 1.0);
          } else {
              gl_FragColor = texture2D(u_texture, getCoverUV(samplePos));
          }

          vec2 localUV = d / u_glassRadius;
          float localDist = length(localUV);
          float distFromEdge = (1.0 - localDist) * u_glassRadius;
          
          vec2 lightDir = normalize(u_lightDir);
          float dotLight = dot(dir, lightDir);
          float topTaper = smoothstep(0.707, 1.0, dotLight);
          float topCenter = topTaper * 0.5 + 0.5; 
          float topDistToLine = abs(distFromEdge - topCenter);
          float crescent = smoothstep(topCenter, 0.0, topDistToLine) * topTaper;
          
          vec2 darkDir = normalize(-u_lightDir);
          float dotDark = dot(dir, darkDir);
          float bottomTaper = smoothstep(0.707, 1.0, dotDark);
          float bottomCenter = bottomTaper * 0.5 + 0.5;
          float bottomDistToLine = abs(distFromEdge - bottomCenter);
          float bottomCrescent = smoothstep(bottomCenter, 0.0, bottomDistToLine) * bottomTaper;
          
          float totalHighlight = clamp(crescent + bottomCrescent, 0.0, 1.0);
          gl_FragColor = mix(gl_FragColor, vec4(1.0, 1.0, 1.0, 1.0), totalHighlight);
      }
    `;

    const createShader = (type: number, source: string) => {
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
    };

    const createProgram = (vs: WebGLShader, fs: WebGLShader) => {
      const program = gl.createProgram();
      if (!program) return null;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
      }
      return program;
    };

    const vs = createShader(gl.VERTEX_SHADER, vertexShaderSource);
    const fs = createShader(gl.FRAGMENT_SHADER, fragmentShaderSource);
    if (!vs || !fs) return;

    const program = createProgram(vs, fs);
    if (!program) return;
    programRef.current = program;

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

    uniformsRef.current = {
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

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      requestRender();
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [canvasRef, requestRender]);

  const loadTexture = useCallback((source: HTMLImageElement | HTMLVideoElement, resolution: { width: number; height: number }) => {
    const gl = glRef.current;
    if (!gl) return;

    // Delete old texture if it exists to prevent memory leaks
    if (textureRef.current) {
      gl.deleteTexture(textureRef.current);
    }
    
    const texture = gl.createTexture();
    if (!texture) return;
    textureRef.current = texture;

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    const program = programRef.current;
    if (program) {
      gl.useProgram(program);
      gl.uniform2f(uniformsRef.current.u_texResolution, resolution.width, resolution.height);
    }

    requestRender();
  }, [requestRender]);

  return {
    glRef,
    programRef,
    textureRef,
    uniformsRef,
    requestRender,
    loadTexture,
  };
}
