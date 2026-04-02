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

      // --- Apple-style Glass Highlight ---
      vec2 localUV = d / u_glassRadius;
      float localDist = length(localUV);
      
      // Calculate distance from the edge in actual screen pixels
      float distFromEdge = (1.0 - localDist) * u_glassRadius;
      
      // 1. Top-Left Tapered 1/4 Arc Highlight
      vec2 lightDir = normalize(u_lightDir);
      float dotLight = dot(dir, lightDir);
      
      // Taper from 1.0 at center to 0.0 at 45 degrees
      float topTaper = smoothstep(0.707, 1.0, dotLight);
      
      // Center the line inward based on taper to avoid the hard glass edge
      // Max center is 1.0 pixels inward, min is 0.5
      float topCenter = topTaper * 0.5 + 0.5; 
      float topDistToLine = abs(distFromEdge - topCenter);
      
      // Falloff is exactly equal to the center distance, so it reaches 0 at the absolute edge (distFromEdge = 0.0)
      // This completely eliminates jagged edges caused by the hard clipping boundary
      float crescent = smoothstep(topCenter, 0.0, topDistToLine) * topTaper;
      
      // 2. Bottom-Right Tapered 1/4 Arc Highlight (Symmetrical)
      vec2 darkDir = normalize(-u_lightDir);
      float dotDark = dot(dir, darkDir);
      
      float bottomTaper = smoothstep(0.707, 1.0, dotDark);
      float bottomCenter = bottomTaper * 0.5 + 0.5;
      float bottomDistToLine = abs(distFromEdge - bottomCenter);
      float bottomCrescent = smoothstep(bottomCenter, 0.0, bottomDistToLine) * bottomTaper;
      
      // Combine highlights (pure white)
      float totalHighlight = clamp(crescent + bottomCrescent, 0.0, 1.0);
      gl_FragColor = mix(gl_FragColor, vec4(1.0, 1.0, 1.0, 1.0), totalHighlight);
  }
`;

export { vertexShaderSource, fragmentShaderSource };
