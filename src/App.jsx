import React, { useState, useEffect, useMemo, useRef } from 'react';

// ============================================================================
// 1. ИНТЕРАКТИВНЫЙ ТОПОГРАФИЧЕСКИЙ ФОН (WebGL + 2D Canvas Fallback)
// ============================================================================
const CELL = 10;
const RELAX = 2;
const MIN_FRAME = 10;
const FEATURE = 280;
const RANGE = 0.95;
const HILL_RADIUS = 90;
const RIPPLE_WIDTH = 60;

const PERMUTATION = (() => {
  const table = Array.from({ length: 256 }, (_, i) => i);
  let seed = 1013;
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [table[i], table[j]] = [table[j], table[i]];
  }
  return Uint8Array.from([...table, ...table]);
})();

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function grad(hash, x, y, z) {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

function noise3D(x, y, z) {
  const p = PERMUTATION;
  const X = Math.floor(x) & 255;
  const Y = Math.floor(y) & 255;
  const Z = Math.floor(z) & 255;
  x -= Math.floor(x);
  y -= Math.floor(y);
  z -= Math.floor(z);
  const u = fade(x);
  const v = fade(y);
  const w = fade(z);
  const A = p[X] + Y;
  const AA = p[A] + Z;
  const AB = p[A + 1] + Z;
  const B = p[X + 1] + Y;
  const BA = p[B] + Z;
  const BB = p[B + 1] + Z;
  return lerp(
    lerp(
      lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u),
      lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u),
      v
    ),
    lerp(
      lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u),
      lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u),
      v
    ),
    w
  );
}

function createContours(edges) {
  return {
    segments: new Float64Array(0),
    count: 0,
    used: new Uint8Array(0),
    first: new Int32Array(edges).fill(-1),
    second: new Int32Array(edges).fill(-1),
    points: new Float64Array(0),
    scratch: new Float64Array(0)
  };
}

function addSegment(c, edgeA, xA, yA, edgeB, xB, yB) {
  if ((c.count + 1) * 6 > c.segments.length) {
    const capacity = Math.max(256, c.count * 2);
    const segments = new Float64Array(capacity * 6);
    segments.set(c.segments);
    c.segments = segments;
    c.used = new Uint8Array(capacity);
    c.points = new Float64Array(capacity * 4 + 16);
    c.scratch = new Float64Array(capacity * 4 + 16);
  }
  const o = c.count * 6;
  const s = c.segments;
  s[o] = edgeA;
  s[o + 1] = xA;
  s[o + 2] = yA;
  s[o + 3] = edgeB;
  s[o + 4] = xB;
  s[o + 5] = yB;
  c.count++;
}

function linkEdge(c, edge, segment) {
  if (c.first[edge] < 0) c.first[edge] = segment;
  else c.second[edge] = segment;
}

function neighbourEdge(c, edge, segment) {
  const a = c.first[edge];
  const next = a === segment ? c.second[edge] : a;
  return next >= 0 && !c.used[next] ? next : -1;
}

function relaxPts(pts, start, n, closed, scratch) {
  for (let pass = 0; pass < RELAX; pass++) {
    scratch.set(pts.subarray(start, start + n * 2));
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) {
      const a = ((i - 1 + n) % n) * 2;
      const b = ((i + 1) % n) * 2;
      pts[start + i * 2] = (scratch[a] + 2 * scratch[i * 2] + scratch[b]) / 4;
      pts[start + i * 2 + 1] = (scratch[a + 1] + 2 * scratch[i * 2 + 1] + scratch[b + 1]) / 4;
    }
  }
}

function atPt(pts, start, n, i) {
  return start + ((i + n) % n) * 2;
}

function smoothPath(path, pts, start, end, closed, scratch) {
  const n = (end - start) / 2;
  if (n < 2) return;
  if (n > 3) relaxPts(pts, start, n, closed, scratch);
  if (closed && n > 2) {
    const last = atPt(pts, start, n, -1);
    path.moveTo((pts[last] + pts[start]) / 2, (pts[last + 1] + pts[start + 1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = atPt(pts, start, n, i);
      const q = atPt(pts, start, n, i + 1);
      path.quadraticCurveTo(
        pts[p],
        pts[p + 1],
        (pts[p] + pts[q]) / 2,
        (pts[p + 1] + pts[q + 1]) / 2
      );
    }
    return;
  }
  path.moveTo(pts[start], pts[start + 1]);
  for (let i = 1; i < n - 1; i++) {
    const p = start + i * 2;
    path.quadraticCurveTo(
      pts[p],
      pts[p + 1],
      (pts[p] + pts[p + 2]) / 2,
      (pts[p + 1] + pts[p + 3]) / 2
    );
  }
  path.lineTo(pts[end - 2], pts[end - 1]);
}

function traceLevel(path, c) {
  const s = c.segments;
  const pts = c.points;
  for (let i = 0; i < c.count; i++) {
    c.used[i] = 0;
    linkEdge(c, s[i * 6], i);
    linkEdge(c, s[i * 6 + 3], i);
  }
  const middle = (pts.length >> 2) << 1;
  for (let start = 0; start < c.count; start++) {
    if (c.used[start]) continue;
    c.used[start] = 1;
    const o = start * 6;
    let head = middle;
    let tail = middle;
    pts[tail++] = s[o + 1];
    pts[tail++] = s[o + 2];
    pts[tail++] = s[o + 4];
    pts[tail++] = s[o + 5];
    let current = start;
    let edge = s[o + 3];
    for (;;) {
      const next = neighbourEdge(c, edge, current);
      if (next < 0) break;
      c.used[next] = 1;
      const n = next * 6;
      const far = s[n] === edge ? 3 : 0;
      pts[tail++] = s[n + far + 1];
      pts[tail++] = s[n + far + 2];
      edge = s[n + far];
      current = next;
    }
    const closed = edge === s[o] && tail - head > 6;
    if (closed) tail -= 2;
    else {
      current = start;
      edge = s[o];
      for (;;) {
        const next = neighbourEdge(c, edge, current);
        if (next < 0) break;
        c.used[next] = 1;
        const n = next * 6;
        const far = s[n] === edge ? 3 : 0;
        pts[--head] = s[n + far + 2];
        pts[--head] = s[n + far + 1];
        edge = s[n + far];
        current = next;
      }
    }
    smoothPath(path, pts, head, tail, closed, c.scratch);
  }
  for (let i = 0; i < c.count; i++) {
    const from = s[i * 6];
    const to = s[i * 6 + 3];
    c.first[from] = c.second[from] = -1;
    c.first[to] = c.second[to] = -1;
  }
  c.count = 0;
}

const VERTEX_SHADER = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform sampler2D permutation;
uniform vec2 size;
uniform float dpr;
uniform float feature;
uniform float z;
uniform float step;
uniform float range;
uniform float amount;
uniform float lift;
uniform float hillRadius;
uniform vec2 hill;
uniform vec4 ripples[4];
uniform float reach;
uniform float rippleWidth;
uniform vec3 color;

float perm(float i) {
  return floor(texture2D(permutation, vec2((mod(i, 256.0) + 0.5) / 256.0, 0.5)).r * 255.0 + 0.5);
}

float fade(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float grad(float hash, float x, float y, float z) {
  float h = mod(hash, 16.0);
  float u = h < 8.0 ? x : y;
  float v = h < 4.0 ? y : (h == 12.0 || h == 14.0 ? x : z);
  return (mod(h, 2.0) == 0.0 ? u : -u) + (mod(floor(h / 2.0), 2.0) == 0.0 ? v : -v);
}

float noise(vec3 p) {
  vec3 cell = mod(floor(p), 256.0);
  vec3 f = p - floor(p);
  float u = fade(f.x);
  float v = fade(f.y);
  float w = fade(f.z);
  float A = perm(cell.x) + cell.y;
  float AA = perm(A) + cell.z;
  float AB = perm(A + 1.0) + cell.z;
  float B = perm(cell.x + 1.0) + cell.y;
  float BA = perm(B) + cell.z;
  float BB = perm(B + 1.0) + cell.z;
  return mix(
    mix(
      mix(grad(perm(AA), f.x, f.y, f.z), grad(perm(BA), f.x - 1.0, f.y, f.z), u),
      mix(grad(perm(AB), f.x, f.y - 1.0, f.z), grad(perm(BB), f.x - 1.0, f.y - 1.0, f.z), u),
      v
    ),
    mix(
      mix(grad(perm(AA + 1.0), f.x, f.y, f.z - 1.0), grad(perm(BA + 1.0), f.x - 1.0, f.y, f.z - 1.0), u),
      mix(grad(perm(AB + 1.0), f.x, f.y - 1.0, f.z - 1.0), grad(perm(BB + 1.0), f.x - 1.0, f.y - 1.0, f.z - 1.0), u),
      v
    ),
    w
  );
}

void main() {
  vec2 point = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr;
  vec2 n = point / feature;
  float value = noise(vec3(n, z)) * 1.1 + noise(vec3(n * 2.1, z * 1.7)) * 0.45;
  if (lift > 0.0) value += lift * exp(-length(point - hill) / hillRadius);
  for (int i = 0; i < 4; i++) {
    vec4 ripple = ripples[i];
    if (ripple.w > 0.5) {
      float d = length(point - ripple.xy) - ripple.z * reach;
      value += 0.9 * (1.0 - ripple.z) * cos(d / rippleWidth * 1.8) * exp(-(d * d) / (2.0 * rippleWidth * rippleWidth));
    }
  }
  value *= amount;
  float level = (value + range) / step;
  float nearest = floor(level + 0.5);
  float slope = length(vec2(dFdx(level), dFdy(level)));
  float pixels = abs(level - nearest) / max(slope, 1e-6);
  bool major = mod(nearest, 5.0) == 0.0;
  float width = (major ? 1.5 : 1.0) * dpr;
  float alpha = slope > 1e-6 ? clamp(width * 0.5 + 0.5 - pixels, 0.0, 1.0) * (major ? 0.85 : 0.4) : 0.0;
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function createGlRenderer(gl) {
  if (!gl.getExtension('OES_standard_derivatives')) return null;
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE,
    256,
    1,
    0,
    gl.LUMINANCE,
    gl.UNSIGNED_BYTE,
    PERMUTATION.subarray(0, 256)
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const at = (name) => gl.getUniformLocation(program, name);
  const uniforms = {
    permutation: at('permutation'),
    size: at('size'),
    dpr: at('dpr'),
    feature: at('feature'),
    z: at('z'),
    step: at('step'),
    range: at('range'),
    amount: at('amount'),
    lift: at('lift'),
    hillRadius: at('hillRadius'),
    hill: at('hill'),
    ripples: at('ripples'),
    reach: at('reach'),
    rippleWidth: at('rippleWidth'),
    color: at('color')
  };
  gl.uniform1i(uniforms.permutation, 0);
  gl.uniform1f(uniforms.range, RANGE);
  gl.uniform1f(uniforms.hillRadius, HILL_RADIUS);
  gl.uniform1f(uniforms.rippleWidth, RIPPLE_WIDTH);

  return (frame) => {
    const w = Math.max(1, Math.round(frame.width * frame.dpr));
    const h = Math.max(1, Math.round(frame.height * frame.dpr));
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uniforms.size, w, h);
    gl.uniform1f(uniforms.dpr, frame.dpr);
    gl.uniform1f(uniforms.feature, frame.feature);
    gl.uniform1f(uniforms.z, frame.z);
    gl.uniform1f(uniforms.step, frame.step);
    gl.uniform1f(uniforms.amount, frame.amount);
    gl.uniform1f(uniforms.lift, frame.lift);
    gl.uniform2f(uniforms.hill, frame.hill[0], frame.hill[1]);
    gl.uniform4fv(uniforms.ripples, frame.ripples);
    gl.uniform1f(uniforms.reach, frame.reach);
    gl.uniform3f(uniforms.color, ...frame.color);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function toRgb(color) {
  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) return [0.22, 0.22, 0.25];
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

const TopographyBackground = ({
  lineColor = '#27272a',
  levels = 16,
  speed = 0.85,
  scale = 1.05,
  peak = 1.1,
  interactive = true
}) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const stateRef = useRef({
    pointerX: 0,
    pointerY: 0,
    hillX: 0,
    hillY: 0,
    raised: 0,
    hill: 0,
    rise: 0,
    ripples: [],
    time: 0,
    pace: MIN_FRAME
  });

  useEffect(() => {
    const onPointerMove = (e) => {
      if (!interactive) return;
      stateRef.current.pointerX = e.clientX;
      stateRef.current.pointerY = e.clientY;
      stateRef.current.raised = 1;
    };
    const onPointerLeave = () => {
      stateRef.current.raised = 0;
    };
    const onPointerDown = (e) => {
      if (!interactive) return;
      stateRef.current.pointerX = e.clientX;
      stateRef.current.pointerY = e.clientY;
      stateRef.current.ripples = [
        ...stateRef.current.ripples.slice(-3),
        { x: e.clientX, y: e.clientY, start: performance.now(), duration: 2600 }
      ];
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [interactive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext('webgl', {
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      antialias: false
    });
    const renderGl = gl ? createGlRenderer(gl) : null;

    let rafId = 0;
    let lastTs = performance.now();
    const mountTs = lastTs;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;

    const context2d = !renderGl ? canvas.getContext('2d') : null;
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);
    let levelLow = new Int16Array(0);
    let levelHigh = new Int16Array(0);
    let bucketStart = new Int32Array(0);
    let bucketCells = new Int32Array(0);
    let contours = createContours(0);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      if (stateRef.current.hill === 0) {
        stateRef.current.pointerX = width / 2;
        stateRef.current.pointerY = height / 2;
        stateRef.current.hillX = width / 2;
        stateRef.current.hillY = height / 2;
      }

      if (!renderGl) {
        cols = Math.ceil(width / CELL) + 1;
        rows = Math.ceil(height / CELL) + 1;
        field = new Float32Array((cols + 1) * (rows + 1));
        levelLow = new Int16Array(rows * cols);
        levelHigh = new Int16Array(rows * cols);
        contours = createContours(2 * (rows + 1) * (cols + 1) + 4);
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const rgb = toRgb(lineColor);
    const ripplesArr = new Float32Array(16);

    const loop = (now) => {
      const dt = Math.min(64, now - lastTs);
      lastTs = now;
      const st = stateRef.current;

      if (!document.hidden) {
        st.time += dt;
      }

      st.hillX += (st.pointerX - st.hillX) * 0.14;
      st.hillY += (st.pointerY - st.hillY) * 0.14;
      st.hill += (st.raised - st.hill) * 0.1;
      const riseProgress = Math.min(1, (now - mountTs) / 1400);
      st.rise = 1 - Math.pow(1 - riseProgress, 3);

      st.ripples = st.ripples.filter((r) => now - r.start < r.duration);

      if (renderGl) {
        ripplesArr.fill(0);
        st.ripples.slice(-4).forEach((r, i) => {
          const raw = Math.min(1, (now - r.start) / r.duration);
          const eased = 1 - Math.pow(1 - raw, 2.2);
          ripplesArr[i * 4] = r.x;
          ripplesArr[i * 4 + 1] = r.y;
          ripplesArr[i * 4 + 2] = eased;
          ripplesArr[i * 4 + 3] = 1;
        });

        renderGl({
          width,
          height,
          dpr,
          feature: FEATURE * scale,
          z: st.time * 0.00005 * speed,
          step: (2 * RANGE) / Math.max(2, Math.round(levels)),
          amount: st.rise,
          lift: st.hill * peak * 1.5,
          hill: [st.hillX, st.hillY],
          ripples: ripplesArr,
          reach: Math.hypot(width, height) * 0.8,
          color: rgb
        });
      } else if (context2d && width > 0 && height > 0) {
        const size = FEATURE * scale;
        const z = st.time * 0.00005 * speed;
        const lift = st.hill * peak * 1.5;
        const reach = Math.hypot(width, height) * 0.8;
        let idx = 0;
        for (let row = 0; row <= rows; row++) {
          const y = row * CELL;
          for (let col = 0; col <= cols; col++) {
            const x = col * CELL;
            const nx = x / size;
            const ny = y / size;
            let value = noise3D(nx, ny, z) * 1.1 + noise3D(nx * 2.1, ny * 2.1, z * 1.7) * 0.45;
            if (lift > 0) {
              value += lift * Math.exp(-Math.hypot(x - st.hillX, y - st.hillY) / HILL_RADIUS);
            }
            for (const r of st.ripples) {
              const raw = Math.min(1, (now - r.start) / r.duration);
              const p = 1 - Math.pow(1 - raw, 2.2);
              const d = Math.hypot(x - r.x, y - r.y) - p * reach;
              value +=
                0.9 *
                (1 - p) *
                Math.cos((d / RIPPLE_WIDTH) * 1.8) *
                Math.exp(-(d * d) / (2 * RIPPLE_WIDTH * RIPPLE_WIDTH));
            }
            field[idx++] = value * st.rise;
          }
        }

        const count = Math.max(2, Math.round(levels));
        const step = (2 * RANGE) / count;
        const minor = new Path2D();
        const major = new Path2D();
        const stride = cols + 1;
        let lowest = Infinity;
        let highest = -Infinity;

        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const i = row * stride + col;
            const a = field[i];
            const b = field[i + 1];
            const c = field[i + stride + 1];
            const d = field[i + stride];
            const first = Math.ceil((Math.min(a, b, c, d) + RANGE) / step);
            const last = Math.floor((Math.max(a, b, c, d) + RANGE) / step);
            levelLow[row * cols + col] = first;
            levelHigh[row * cols + col] = last;
            if (first < lowest) lowest = first;
            if (last > highest) highest = last;
          }
        }

        const span = highest - lowest + 1;
        if (bucketStart.length < span + 1) bucketStart = new Int32Array(span + 1);
        bucketStart.fill(0, 0, span + 1);
        let entries = 0;
        for (let cell = 0; cell < rows * cols; cell++) {
          for (let level = levelLow[cell]; level <= levelHigh[cell]; level++) {
            bucketStart[level - lowest + 1]++;
            entries++;
          }
        }
        for (let l = 0; l < span; l++) bucketStart[l + 1] += bucketStart[l];
        if (bucketCells.length < entries) bucketCells = new Int32Array(entries * 2);
        const fill = bucketStart.slice(0, span);
        for (let cell = 0; cell < rows * cols; cell++) {
          for (let level = levelLow[cell]; level <= levelHigh[cell]; level++) {
            bucketCells[fill[level - lowest]++] = cell;
          }
        }

        for (let level = lowest; level <= highest; level++) {
          const v = level * step - RANGE;
          const end = bucketStart[level - lowest + 1];
          for (let e = bucketStart[level - lowest]; e < end; e++) {
            const cell = bucketCells[e];
            const row = (cell / cols) | 0;
            const col = cell - row * cols;
            const i = row * stride + col;
            const a = field[i];
            const b = field[i + 1];
            const c = field[i + stride + 1];
            const d = field[i + stride];
            const code = (a > v ? 8 : 0) | (b > v ? 4 : 0) | (c > v ? 2 : 0) | (d > v ? 1 : 0);
            if (code === 0 || code === 15) continue;
            const x = col * CELL;
            const y = row * CELL;
            const top = x + ((v - a) / (b - a)) * CELL;
            const right = y + ((v - b) / (c - b)) * CELL;
            const bottom = x + ((v - d) / (c - d)) * CELL;
            const left = y + ((v - a) / (d - a)) * CELL;
            const T = i * 2;
            const B = T + stride * 2;
            const L = T + 1;
            const R = T + 3;
            const k = contours;
            switch (code) {
              case 1:
              case 14:
                addSegment(k, L, x, left, B, bottom, y + CELL);
                break;
              case 2:
              case 13:
                addSegment(k, B, bottom, y + CELL, R, x + CELL, right);
                break;
              case 3:
              case 12:
                addSegment(k, L, x, left, R, x + CELL, right);
                break;
              case 4:
              case 11:
                addSegment(k, T, top, y, R, x + CELL, right);
                break;
              case 6:
              case 9:
                addSegment(k, T, top, y, B, bottom, y + CELL);
                break;
              case 7:
              case 8:
                addSegment(k, L, x, left, T, top, y);
                break;
              case 5:
              case 10: {
                const center = (a + b + c + d) / 4 > v;
                if ((code === 5) === center) {
                  addSegment(k, L, x, left, T, top, y);
                  addSegment(k, B, bottom, y + CELL, R, x + CELL, right);
                } else {
                  addSegment(k, L, x, left, B, bottom, y + CELL);
                  addSegment(k, T, top, y, R, x + CELL, right);
                }
                break;
              }
            }
          }
          traceLevel(level % 5 === 0 ? major : minor, contours);
        }

        context2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        context2d.clearRect(0, 0, width, height);
        context2d.strokeStyle = lineColor;
        context2d.lineCap = 'round';
        context2d.globalAlpha = 0.4;
        context2d.lineWidth = 1;
        context2d.stroke(minor);
        context2d.globalAlpha = 0.85;
        context2d.lineWidth = 1.5;
        context2d.stroke(major);
        context2d.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [lineColor, levels, speed, scale, peak]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#09090b]"
    >
      <canvas ref={canvasRef} className="block w-full h-full opacity-90" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(9,9,11,0.15) 0%, rgba(9,9,11,0.78) 100%)'
        }}
      />
    </div>
  );
};

// ============================================================================
// 2. КАСТОМНЫЕ ТАКТИЧЕСКИЕ SVG-ИКОНКИ (ВЕЗДЕ В ИНТЕРФЕЙСЕ)
// ============================================================================
const Icons = {
  LogoMark: () => (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
      <path d="M4 4H8V10H16V4H20V20H16V14H8V20H4V4Z" fill="#ef4444" />
      <path
        d="M2 2H6M18 2H22M2 22H6M18 22H22"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeOpacity="0.45"
      />
    </svg>
  ),
  HomeGrid: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="M14 17.5H21M17.5 14V21" strokeLinecap="round" />
    </svg>
  ),
  TeamRoster: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 19.5C3 16.5 5.7 14.5 9 14.5C12.3 14.5 15 16.5 15 19.5" strokeLinecap="round" />
      <circle cx="17.5" cy="9" r="2.5" />
      <path d="M16.5 14.5C18.8 14.8 21 16.3 21 19" strokeLinecap="round" />
    </svg>
  ),
  ReprimandShield: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2.5L20 6V11.5C20 16.6 16.6 20.8 12 22C7.4 20.8 4 16.6 4 11.5V6L12 2.5Z" />
      <path d="M12 8V13" strokeLinecap="round" />
      <circle cx="12" cy="16.2" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  PromoUp: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 17L10 11L14 15L20 8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 8H20V13" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 21H20" strokeLinecap="round" strokeOpacity="0.45" />
    </svg>
  ),
  AccessGate: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V10" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  ),
  NotesFeed: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 4H15L19 8V20H5V4Z" strokeLinejoin="round" />
      <path d="M8.5 11H15.5M8.5 15H13.5" strokeLinecap="round" />
    </svg>
  ),
  CrownWatcher: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 17L5 7L10 12L12 5L14 12L19 7L21 17H3Z" strokeLinejoin="round" />
      <path d="M4 20H20" strokeLinecap="round" />
    </svg>
  ),
  EyeSupreme: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2.5 12C4.8 7.5 8.1 5.5 12 5.5C15.9 5.5 19.2 7.5 21.5 12C19.2 16.5 15.9 18.5 12 18.5C8.1 18.5 4.8 16.5 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  HelperBadge: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3L19 7V17L12 21L5 17V7L12 3Z" strokeLinejoin="round" />
      <path d="M9.5 9V15M14.5 9V15M9.5 12H14.5" strokeLinecap="round" />
    </svg>
  ),
  JuniorAdmin: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <polygon points="12 3 14.8 8.8 21 9.7 16.5 14.1 17.6 20.3 12 17.3 6.4 20.3 7.5 14.1 3 9.7 9.2 8.8 12 3" strokeLinejoin="round" />
    </svg>
  ),
  CalendarEvent: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M3 10H21M8 3V6.5M16 3V6.5" strokeLinecap="round" />
      <circle cx="8.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  CloudDeploy: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6.5 18H18C20.2 18 22 16.2 22 14C22 11.9 20.4 10.2 18.3 10C17.6 6.6 14.6 4 11 4C7.2 4 4.1 6.8 3.6 10.5C2.1 11.1 1 12.6 1 14.3C1 16.4 2.7 18 4.8 18H6.5Z" />
      <path d="M12 11V17M9.5 13.5L12 11L14.5 13.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  PlusBolt: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 5V19M5 12H19" strokeLinecap="round" />
    </svg>
  ),
  CheckMark: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M5 12.5L9.5 17L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  CloseCross: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 6L18 18M18 6L6 18" strokeLinecap="round" />
    </svg>
  ),
  LogoutDoor: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M10 4H5V20H10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 8L19 12L15 16M9 12H19" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  BellAlert: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 9C6 5.7 8.7 3 12 3C15.3 3 18 5.7 18 9V14L20 16.5H4L6 14V9Z" strokeLinejoin="round" />
      <path d="M10 19.5C10.5 20.4 11.2 21 12 21C12.8 21 13.5 20.4 14 19.5" strokeLinecap="round" />
    </svg>
  ),
  SearchLens: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16L20.5 20.5" strokeLinecap="round" />
    </svg>
  ),
  TrashBin: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 7H20M9 7V4.5H15V7M6.5 7L7.5 19.5H16.5L17.5 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  CopyClip: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6C16 4.9 15.1 4 14 4H6C4.9 4 4 4.9 4 6V14C4 15.1 4.9 16 6 16H8" />
    </svg>
  ),
  ChevronDown: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M6 9L12 15L18 9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ChevronLeft: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M15 6L9 12L15 18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ChevronRight: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M9 6L15 12L9 18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ClockTimer: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9V13L14.5 14.5M9.5 2.5H14.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  FileDossier: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 5H10L12 7H20V19H4V5Z" strokeLinejoin="round" />
      <path d="M8 12H16M8 15.5H13" strokeLinecap="round" />
    </svg>
  )
};

// ============================================================================
// 3. КАСТОМНЫЙ ТАКТИЧЕСКИЙ SELECT С ИКОНКАМИ
// ============================================================================
const TacticalSelect = ({ value, onChange, options, placeholder = 'Выберите...' }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const selectedOption = options.find((o) => String(o.value) === String(value));
  const SelectedIcon = selectedOption?.icon || null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2.5 rounded-xl bg-[#09090b] border text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
          open
            ? 'border-[#ef4444] shadow-[0_0_16px_rgba(239,68,68,0.18)]'
            : 'border-[#222227] hover:border-zinc-600'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {SelectedIcon && <SelectedIcon className="w-4 h-4 text-[#ef4444] shrink-0" />}
          <span className={selectedOption ? 'text-white font-semibold truncate' : 'text-zinc-500 truncate'}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <Icons.ChevronDown
          className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#ef4444]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl bg-[#111114] border border-[#2a2a32] shadow-[0_18px_45px_rgba(0,0,0,0.92)] overflow-hidden py-1 max-h-56 overflow-y-auto">
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            const OptIcon = opt.icon || null;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#ef4444]/15 text-white font-extrabold'
                    : 'text-zinc-300 hover:bg-[#1a1a20] hover:text-white font-medium'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {OptIcon && (
                    <OptIcon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-[#ef4444]' : 'text-zinc-400'
                      }`}
                    />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. КАСТОМНЫЙ КАЛЕНДАРЬ (ДЕНЬ ПОСТАНОВЛЕНИЯ)
// ============================================================================
const MONTHS_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь'
];
const WEEKDAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function toYmd(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYmdToTimestamp(ymd) {
  if (!ymd) return Date.now();
  const [y, m, d] = ymd.split('-').map(Number);
  const now = new Date();
  const dt = new Date(y, (m || 1) - 1, d || 1, now.getHours(), now.getMinutes(), now.getSeconds());
  return Math.min(Date.now(), dt.getTime());
}

function formatYmdRu(ymd) {
  if (!ymd) return 'Выберите дату';
  const [y, m, d] = ymd.split('-');
  return `${d}.${m}.${y}`;
}

const TacticalCalendarPicker = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const initialDate = useMemo(() => {
    if (value) {
      const [y, m, d] = value.split('-').map(Number);
      return new Date(y, (m || 1) - 1, d || 1);
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const today = new Date();
  const todayYmd = toYmd(today);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayRaw = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
  const startOffset = firstDayRaw === 0 ? 6 : firstDayRaw - 1; // Mon=0..Sun=6

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day) => {
    const picked = new Date(viewYear, viewMonth, day);
    onChange(toYmd(picked));
    setOpen(false);
  };

  const elapsedDays = useMemo(() => {
    if (!value) return 0;
    const ts = parseYmdToTimestamp(value);
    return Math.max(0, Math.floor((Date.now() - ts) / (24 * 60 * 60 * 1000)));
  }, [value]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2.5 rounded-xl bg-[#09090b] border text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
          open
            ? 'border-[#ef4444] shadow-[0_0_16px_rgba(239,68,68,0.18)]'
            : 'border-[#222227] hover:border-zinc-600'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icons.CalendarEvent className="w-4 h-4 text-[#ef4444] shrink-0" />
          <span className="text-white font-semibold truncate">{formatYmdRu(value)}</span>
        </span>
        <span className="px-2 py-0.5 rounded-md bg-[#18181d] border border-[#222227] text-[10px] font-bold text-zinc-400 shrink-0">
          {elapsedDays} дн.
        </span>
      </button>

      {open && (
        <div className="absolute right-0 sm:left-0 mt-1.5 z-50 w-[290px] rounded-2xl bg-[#111114] border border-[#2a2a32] shadow-[0_22px_55px_rgba(0,0,0,0.95)] p-3.5 space-y-3">
          {/* Заголовок месяца и года */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="w-7 h-7 rounded-lg bg-[#18181d] hover:bg-[#24242b] text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <Icons.ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-xs font-extrabold text-white tracking-wide">
              {MONTHS_RU[viewMonth]} {viewYear}
            </div>

            <button
              type="button"
              onClick={nextMonth}
              className="w-7 h-7 rounded-lg bg-[#18181d] hover:bg-[#24242b] text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <Icons.ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Дни недели */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_RU.map((wd) => (
              <div key={wd} className="text-[10px] font-bold uppercase text-zinc-500 py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Сетка чисел */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: startOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-8" />
            ))}

            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const cellDate = new Date(viewYear, viewMonth, day);
              const cellYmd = toYmd(cellDate);
              const isSelected = cellYmd === value;
              const isToday = cellYmd === todayYmd;
              const isFuture = cellDate.getTime() > today.getTime();

              return (
                <button
                  key={day}
                  type="button"
                  disabled={isFuture}
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 rounded-lg text-xs font-bold transition flex items-center justify-center ${
                    isFuture
                      ? 'text-zinc-700 cursor-not-allowed'
                      : isSelected
                      ? 'bg-[#ef4444] text-white font-black shadow-[0_0_12px_rgba(239,68,68,0.45)] cursor-pointer'
                      : isToday
                      ? 'bg-white/10 text-white border border-white/30 hover:bg-white hover:text-black cursor-pointer'
                      : 'text-zinc-300 hover:bg-[#1e1e26] hover:text-white cursor-pointer'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Быстрая кнопка "Сегодня" */}
          <div className="pt-2 border-t border-[#222227] flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">День постановления</span>
            <button
              type="button"
              onClick={() => {
                const nowD = new Date();
                setViewYear(nowD.getFullYear());
                setViewMonth(nowD.getMonth());
                onChange(toYmd(nowD));
                setOpen(false);
              }}
              className="text-white hover:text-[#ef4444] font-bold transition cursor-pointer"
            >
              Сегодня
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. КОНСТАНТЫ РОЛЕЙ (ТОЛЬКО ХЕЛПЕР И МЛ. АДМ), УРОВНЕЙ ДОСТУПА И УТИЛИТЫ
// ============================================================================
const STORAGE_KEY = 'helper_hub_prod_v2_state';
const SESSION_KEY = 'helper_hub_prod_v2_session';
const SECRET_ACCESS_CODE = '223344';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

const ROLE_DEFINITIONS = {
  supreme: {
    id: 'supreme',
    label: 'Следящий за происходящим',
    shortLabel: 'Следящий за происходящим',
    level: 3,
    badgeClass:
      'bg-gradient-to-r from-[#dc2626] to-[#ef4444] text-white border border-red-400/40 shadow-[0_0_16px_rgba(239,68,68,0.35)]'
  },
  head: {
    id: 'head',
    label: 'Главный следящий за хелперами',
    shortLabel: 'Гл. следящий за хелперами',
    level: 2,
    badgeClass:
      'bg-white text-black border border-white/80 shadow-[0_0_14px_rgba(255,255,255,0.2)]'
  },
  watcher: {
    id: 'watcher',
    label: 'Следящий за хелперами',
    shortLabel: 'Следящий за хелперами',
    level: 1,
    badgeClass: 'bg-[#18181d] text-zinc-200 border border-[#2c2c34]'
  }
};

// ТОЛЬКО 2 РАНГА: Хелпер -> Мл. Адм (без лишних хелперов и т.п.)
const HELPER_RANKS = ['Хелпер', 'Мл. Адм'];

const NOTE_TAGS = {
  praise: {
    label: 'Похвала',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30'
  },
  warning: {
    label: 'Замечание / Косяк',
    bg: 'bg-red-500/15',
    text: 'text-red-400',
    border: 'border-red-500/30'
  },
  inactive: {
    label: 'Неактив',
    bg: 'bg-amber-500/15',
    text: 'text-amber-400',
    border: 'border-amber-500/30'
  },
  info: {
    label: 'Инфо',
    bg: 'bg-zinc-500/15',
    text: 'text-zinc-300',
    border: 'border-zinc-500/30'
  }
};

function formatDateShort(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function formatDateTime(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatLiveTimer(ms) {
  const safe = Math.max(0, ms);
  const days = Math.floor(safe / DAY_MS);
  const hours = Math.floor((safe % DAY_MS) / HOUR_MS);
  const mins = Math.floor((safe % HOUR_MS) / MIN_MS);
  const secs = Math.floor((safe % MIN_MS) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(days)}д : ${pad(hours)}ч : ${pad(mins)}м : ${pad(secs)}с`;
}

// ---------- Пустое состояние (иллюстрация + текст + кнопка) ----------
const EmptyState = ({ title, hint, action, compact = false }) => (
  <div
    className={`empty-dots anim-in bg-[#111114]/90 border border-[#222227] rounded-[18px] text-center flex flex-col items-center ${
      compact ? 'p-8' : 'p-12'
    }`}
  >
    <div className="relative w-28 h-20 mb-5 anim-float">
      <div className="absolute inset-x-2 top-3 h-16 rounded-xl bg-[#15151a] border border-[#222227] -rotate-6" />
      <div className="absolute inset-x-2 top-3 h-16 rounded-xl bg-[#15151a] border border-[#222227] rotate-6" />
      <div className="absolute inset-x-0 top-0 h-16 rounded-xl bg-[#18181d] border border-[#2c2c34] p-3 space-y-2 text-left">
        <div className="h-1.5 w-3/4 rounded-full bg-zinc-600" />
        <div className="h-1.5 w-1/2 rounded-full bg-zinc-700" />
        <div className="h-4 rounded-md bg-[#222228]" />
      </div>
    </div>
    <p className="text-sm font-black text-white">{title}</p>
    {hint && <p className="text-[11px] text-zinc-500 mt-1.5 max-w-xs leading-relaxed">{hint}</p>}
    {action && (
      <button
        onClick={action.onClick}
        className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs cursor-pointer"
      >
        {action.label}
      </button>
    )}
  </div>
);

// ---------- Журнал: категории ----------
const LOG_CATS = {
  roster: 'Состав',
  reprimand: 'Выговоры',
  note: 'Заметки',
  access: 'Доступ'
};
function logCategory(l) {
  if (l.type && LOG_CATS[l.type]) return l.type;
  const a = (l.action || '').toLowerCase();
  if (a.includes('выговор')) return 'reprimand';
  if (a.includes('заметк')) return 'note';
  if (/доступ|роль|заявк|одобр|отклон/.test(a)) return 'access';
  return 'roster';
}
const pad2 = (n) => String(n).padStart(2, '0');
function logTime(ts) {
  const d = new Date(ts);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// ---------- Парящие стеклянные виджеты (герой) ----------
const HeroWidgets = ({ helpers, active, ready, logs }) => {
  const bars = [30, 52, 40, 68, 48, 82, 58, 94, 72, 100, 78, 64];
  const rows = (logs || []).slice(0, 3);
  const pct = helpers > 0 ? Math.round((ready / helpers) * 100) : 0;
  return (
    <div className="relative w-full max-w-[470px] h-[400px] mx-auto select-none">
      <div className="hh-glass absolute top-0 left-0 w-[58%] p-5 anim-float-slow" style={{ '--r': '-2deg' }}>
        <div className="flex items-center justify-between text-zinc-400">
          <span className="text-[10px] uppercase tracking-wider">Состав</span>
          <Icons.TeamRoster className="w-4 h-4" />
        </div>
        <div className="text-5xl font-black mt-2 tracking-tighter">{helpers}</div>
        <div className="flex items-end gap-1 h-12 mt-4">
          {bars.map((h, i) => (
            <div key={i} className="hh-bar flex-1" style={{ height: `${h}%`, opacity: 0.35 + (i / bars.length) * 0.65 }} />
          ))}
        </div>
      </div>

      <div className="hh-glass absolute top-20 right-0 w-[64%] p-4 anim-float-slow" style={{ '--r': '2deg', animationDelay: '-2s' }}>
        <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-3">Журнал</div>
        <div className="space-y-2.5">
          {rows.length === 0
            ? [0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="h-2 rounded-full bg-white/10 w-3/5" />
                  <div className="h-2 rounded-full bg-white/5 w-1/5" />
                </div>
              ))
            : rows.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-white truncate">{l.target}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{l.action}</div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-white/10 text-[10px] text-zinc-300">
                    {pad2(new Date(l.timestamp).getHours())}:{pad2(new Date(l.timestamp).getMinutes())}
                  </span>
                </div>
              ))}
        </div>
      </div>

      <div className="hh-glass absolute bottom-0 left-8 w-[72%] p-4 anim-float-slow" style={{ '--r': '-1deg', animationDelay: '-4s' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">К повышению</div>
            <div className="text-2xl font-black mt-1">{ready}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">Выговоры</div>
            <div className="text-2xl font-black mt-1">{active}</div>
          </div>
        </div>
        <div className="h-1.5 rounded-full bg-white/10 mt-3 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-zinc-500 to-white transition-all duration-700" style={{ width: `${Math.max(pct, 6)}%` }} />
        </div>
      </div>
    </div>
  );
};

function createInitialState() {
  return {
    helpers: [],
    reprimands: [],
    applications: [],
    logs: []
  };
}

// ============================================================================
// 6. ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
// ============================================================================
export default function App() {
  const [data, setData] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...createInitialState(), ...JSON.parse(raw) };
    } catch (err) {
      console.error(err);
    }
    return createInitialState();
  });
  // синхронизация с сервером: 'loading' | 'saving' | 'saved' | 'offline'
  const [syncStatus, setSyncStatus] = useState('loading');
  const [hydrated, setHydrated] = useState(false);
  const revRef = useRef(0);
  const skipSaveRef = useRef(false);
  const pendingRef = useRef(false);

  // первая загрузка с сервера (если на сервере пусто — отправляем локальные данные)
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const r = await fetch('/api/state', { cache: 'no-store' });
        if (!r.ok) throw new Error('bad status');
        const j = await r.json();
        if (dead) return;
        if (j.data) {
          revRef.current = j.rev;
          skipSaveRef.current = true;
          setData({ ...createInitialState(), ...j.data });
        }
        setSyncStatus('saved');
      } catch {
        if (!dead) setSyncStatus('offline');
      } finally {
        if (!dead) setHydrated(true);
      }
    })();
    return () => {
      dead = true;
    };
  }, []);

  // подтягиваем изменения других людей раз в 10 секунд
  useEffect(() => {
    if (!hydrated) return;
    const id = setInterval(async () => {
      if (pendingRef.current || document.hidden) return;
      try {
        const r = await fetch('/api/state', { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        if (j.data && j.rev > revRef.current && !pendingRef.current) {
          revRef.current = j.rev;
          skipSaveRef.current = true;
          setData({ ...createInitialState(), ...j.data });
        }
        setSyncStatus((st) => (st === 'offline' ? 'saved' : st));
      } catch {
        setSyncStatus('offline');
      }
    }, 10000);
    return () => clearInterval(id);
  }, [hydrated]);

  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) return JSON.parse(raw);
    } catch (err) {
      console.error(err);
    }
    return null;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); // локальная копия на всякий случай
    } catch (err) {
      console.error(err);
    }
    if (!hydrated) return;
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }
    pendingRef.current = true;
    setSyncStatus('saving');
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/api/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data })
        });
        if (!r.ok) throw new Error('save failed');
        const j = await r.json();
        revRef.current = j.rev;
        setSyncStatus('saved');
      } catch {
        setSyncStatus('offline');
      } finally {
        pendingRef.current = false;
      }
    }, 500);
    return () => clearTimeout(t);
  }, [data, hydrated]);

  useEffect(() => {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (err) {
      console.error(err);
    }
  }, [session]);

  const [nowTs, setNowTs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  // Экран входа
  const [authTab, setAuthTab] = useState('code');
  const [secretCode, setSecretCode] = useState('');
  const [selectedCodeRole, setSelectedCodeRole] = useState('supreme');
  const [codeError, setCodeError] = useState('');

  // Заявка
  const [applyNick, setApplyNick] = useState('');
  const [submittedAppId, setSubmittedAppId] = useState(null);

  // Досье / Модалки
  const [selectedHelperId, setSelectedHelperId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [noteTag, setNoteTag] = useState('info');

  const [showAddHelperModal, setShowAddHelperModal] = useState(false);
  const [newHelper, setNewHelper] = useState({
    nickname: '',
    rank: 'Хелпер',
    appointedDate: toYmd(new Date()),
    initialNote: ''
  });

  const [showAddRepModal, setShowAddRepModal] = useState(false);
  const [newRep, setNewRep] = useState({
    helperId: '',
    customNick: '',
    type: 'Строгий',
    days: 5,
    reason: ''
  });

  const [showCloudflareModal, setShowCloudflareModal] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState('');
  const fileInputRef = useRef(null);

  const showToast = (text, variant = 'success') => {
    setToast({ text, variant });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const appendLog = (prev, action, target) => {
    const item = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: session?.nickname || 'Система',
      action,
      target,
      timestamp: Date.now()
    };
    return [item, ...(prev.logs || [])].slice(0, 2000);
  };

  const activeReprimands = useMemo(
    () => data.reprimands.filter((r) => r.status === 'active'),
    [data.reprimands]
  );

  const expiredReprimands = useMemo(
    () => activeReprimands.filter((r) => r.expiresAt <= nowTs),
    [activeReprimands, nowTs]
  );

  const readyToPromote = useMemo(
    () => data.helpers.filter((h) => nowTs - h.lastPromotedAt >= 7 * DAY_MS),
    [data.helpers, nowTs]
  );

  const pendingApps = useMemo(
    () => data.applications.filter((a) => a.status === 'pending'),
    [data.applications]
  );

  const approvedWatchers = useMemo(
    () => data.applications.filter((a) => a.status === 'approved'),
    [data.applications]
  );

  const selectedHelper = useMemo(
    () => data.helpers.find((h) => h.id === selectedHelperId) || null,
    [data.helpers, selectedHelperId]
  );

  const currentRoleDef = session
    ? ROLE_DEFINITIONS[session.roleKey] || ROLE_DEFINITIONS.watcher
    : null;

  const isSupreme = session?.roleKey === 'supreme';
  const isHeadOrAbove = session?.roleKey === 'supreme' || session?.roleKey === 'head';

  // --- Авторизация ---
  const handleCodeSubmit = (e) => {
    e.preventDefault();
    if (secretCode.trim() !== SECRET_ACCESS_CODE) {
      setCodeError('Неверный секретный код доступа');
      return;
    }
    setCodeError('');
    const roleObj = ROLE_DEFINITIONS[selectedCodeRole];
    setSession({
      nickname: roleObj.label,
      roleKey: roleObj.id,
      loggedInAt: Date.now()
    });
    setSecretCode('');
    showToast(`Выдана роль: ${roleObj.label}`);
  };

  const handleApplicationSubmit = (e) => {
    e.preventDefault();
    const trimmed = applyNick.trim();
    if (!trimmed) return;
    const appObj = {
      id: `app-${Date.now()}`,
      nickname: trimmed,
      status: 'pending',
      roleKey: 'watcher',
      createdAt: Date.now()
    };
    setData((prev) => ({
      ...prev,
      applications: [appObj, ...prev.applications]
    }));
    setSubmittedAppId(appObj.id);
    setApplyNick('');
    showToast('Заявка на доступ отправлена');
  };

  const handleEnterAsApproved = (appItem) => {
    setSession({
      nickname: appItem.nickname,
      roleKey: appItem.roleKey || 'watcher',
      loggedInAt: Date.now()
    });
    showToast(`Вход выполнен: ${appItem.nickname}`);
  };

  // --- Действия по составу, выговорам, повышениям и ролям ---
  const handleAddHelper = (e) => {
    e.preventDefault();
    if (!newHelper.nickname.trim()) return;
    const appointedTs = parseYmdToTimestamp(newHelper.appointedDate);
    const now = Date.now();
    const item = {
      id: `h-${now}`,
      nickname: newHelper.nickname.trim(),
      rank: newHelper.rank,
      hiredAt: appointedTs,
      lastPromotedAt: appointedTs,
      notes: newHelper.initialNote.trim()
        ? [
            {
              id: `note-${now}`,
              tag: 'info',
              text: newHelper.initialNote.trim(),
              author: session?.nickname || 'Следящий',
              authorRole: session?.roleKey || 'head',
              createdAt: now
            }
          ]
        : []
    };
    setData((prev) => ({
      ...prev,
      helpers: [item, ...prev.helpers],
      logs: appendLog(prev, `Добавил хелпера (${item.rank})`, item.nickname)
    }));
    setNewHelper({
      nickname: '',
      rank: 'Хелпер',
      appointedDate: toYmd(new Date()),
      initialNote: ''
    });
    setShowAddHelperModal(false);
    showToast(`${item.nickname} добавлен в состав`);
  };

  const handlePromoteHelper = (helper) => {
    const idx = HELPER_RANKS.indexOf(helper.rank);
    const nextRank =
      idx >= 0 && idx < HELPER_RANKS.length - 1 ? HELPER_RANKS[idx + 1] : 'Мл. Адм';
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === helper.id ? { ...h, rank: nextRank, lastPromotedAt: Date.now() } : h
      ),
      logs: appendLog(prev, `Повысил до «${nextRank}» (сброс 7 дн.)`, helper.nickname)
    }));
    showToast(`${helper.nickname} повышен до «${nextRank}»! Таймер 7 дней сброшен.`);
  };

  const handleSetHelperDays = (helperId, daysAgo) => {
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === helperId
          ? { ...h, lastPromotedAt: Date.now() - daysAgo * DAY_MS - 60000 }
          : h
      )
    }));
    showToast(`Установлено: ${daysAgo} дн. с постановления`);
  };

  const handleDeleteHelper = (helper) => {
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.filter((h) => h.id !== helper.id),
      logs: appendLog(prev, 'Удалил из состава', helper.nickname)
    }));
    if (selectedHelperId === helper.id) setSelectedHelperId(null);
    showToast(`${helper.nickname} удалён`);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!selectedHelper || !noteText.trim()) return;
    const noteObj = {
      id: `n-${Date.now()}`,
      tag: noteTag,
      text: noteText.trim(),
      author: session?.nickname || 'Следящий',
      authorRole: session?.roleKey || 'watcher',
      createdAt: Date.now()
    };
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === selectedHelper.id ? { ...h, notes: [noteObj, ...(h.notes || [])] } : h
      ),
      logs: appendLog(prev, `Добавил заметку (${NOTE_TAGS[noteTag].label})`, selectedHelper.nickname)
    }));
    setNoteText('');
    showToast('Заметка добавлена');
  };

  const handleDeleteNote = (helperId, noteId) => {
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === helperId ? { ...h, notes: (h.notes || []).filter((n) => n.id !== noteId) } : h
      )
    }));
    showToast('Заметка удалена');
  };

  const handleIssueReprimand = (e) => {
    e.preventDefault();
    const target = data.helpers.find((h) => h.id === newRep.helperId);
    const nick = target ? target.nickname : newRep.customNick.trim();
    if (!nick || !newRep.reason.trim()) return;
    const days = Math.max(1, Number(newRep.days) || 5);
    const now = Date.now();
    const repObj = {
      id: `rep-${now}`,
      helperId: target?.id || null,
      helperNickname: nick,
      type: newRep.type,
      reason: newRep.reason.trim(),
      issuedAt: now,
      expiresAt: now + days * DAY_MS,
      durationDays: days,
      issuedBy: session?.nickname || 'Главный следящий за хелперами',
      status: 'active'
    };
    setData((prev) => ({
      ...prev,
      reprimands: [repObj, ...prev.reprimands],
      logs: appendLog(prev, `Выдал ${repObj.type.toLowerCase()} выговор (${days} дн.)`, nick)
    }));
    setNewRep({ helperId: '', customNick: '', type: 'Строгий', days: 5, reason: '' });
    setShowAddRepModal(false);
    showToast(`Выговор выдан на ${days} дн.`);
  };

  const handleRemoveReprimand = (rep) => {
    setData((prev) => ({
      ...prev,
      reprimands: prev.reprimands.map((r) =>
        r.id === rep.id ? { ...r, status: 'removed', removedAt: Date.now() } : r
      ),
      logs: appendLog(prev, `Снял ${rep.type.toLowerCase()} выговор`, rep.helperNickname)
    }));
    showToast(`Выговор снят с ${rep.helperNickname}`);
  };

  const handleSimulateExpire = (repId) => {
    setData((prev) => ({
      ...prev,
      reprimands: prev.reprimands.map((r) =>
        r.id === repId ? { ...r, expiresAt: Date.now() - 3000 } : r
      )
    }));
    showToast('Срок выговора переведён в истёкший');
  };

  const handleAppDecision = (appItem, status, roleKey = 'watcher') => {
    setData((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appItem.id ? { ...a, status, roleKey } : a
      ),
      logs: appendLog(
        prev,
        status === 'approved'
          ? `Одобрил доступ (${ROLE_DEFINITIONS[roleKey]?.shortLabel})`
          : 'Отклонил заявку на доступ',
        appItem.nickname
      )
    }));
    showToast(
      status === 'approved'
        ? `Одобрено: ${appItem.nickname} (${ROLE_DEFINITIONS[roleKey]?.shortLabel})`
        : `Заявка ${appItem.nickname} отклонена`
    );
  };

  const handleChangeStaffRole = (appId, newRoleKey) => {
    const targetApp = data.applications.find((a) => a.id === appId);
    if (!targetApp) return;
    setData((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId ? { ...a, roleKey: newRoleKey } : a
      ),
      logs: appendLog(
        prev,
        `Изменил роль на «${ROLE_DEFINITIONS[newRoleKey]?.label}»`,
        targetApp.nickname
      )
    }));
    showToast(`Роль для ${targetApp.nickname} обновлена`);
  };

  const handleRevokeStaff = (appItem) => {
    setData((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== appItem.id),
      logs: appendLog(prev, 'Забрал доступ в портал', appItem.nickname)
    }));
    showToast(`Доступ для ${appItem.nickname} закрыт`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `helper-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON-бэкап скачан');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.helpers && parsed.reprimands) {
          setData({ ...createInitialState(), ...parsed });
          showToast('База успешно импортирована');
        } else {
          showToast('Некорректный файл', 'error');
        }
      } catch {
        showToast('Ошибка чтения JSON', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const [logFilter, setLogFilter] = useState('all');
  const logCounts = useMemo(() => {
    const c = { all: (data.logs || []).length };
    Object.keys(LOG_CATS).forEach((k) => (c[k] = 0));
    (data.logs || []).forEach((l) => {
      c[logCategory(l)] += 1;
    });
    return c;
  }, [data.logs]);
  const visibleLogs = useMemo(
    () => (data.logs || []).filter((l) => logFilter === 'all' || logCategory(l) === logFilter),
    [data.logs, logFilter]
  );

  const handleDownloadLogs = () => {
    const text = visibleLogs
      .map((l) => `[${logTime(l.timestamp)}] [${LOG_CATS[logCategory(l)]}] ${l.actor} ${l.action}: ${l.target}`)
      .join('\n');
    const blob = new Blob([text || 'Журнал пуст'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `helper-hub-log-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Журнал скачан');
  };

  const handleClearLogs = () => {
    if (!window.confirm('Очистить весь журнал? Это действие нельзя отменить.')) return;
    setData((prev) => ({ ...prev, logs: [] }));
    setLogFilter('all');
    showToast('Журнал очищен');
  };

  const copyCommand = (cmd) => {
    navigator.clipboard?.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(''), 2000);
  };

  // ==========================================================================
  // 7. ЭКРАН ВХОДА (ЧИСТЫЙ, БЕЗ ЛИШНИХ ПОДТЕКСТОВ)
  // ==========================================================================
  if (!session) {
    const currentSubmittedApp = submittedAppId
      ? data.applications.find((a) => a.id === submittedAppId)
      : null;

    return (
      <div className="min-h-screen bg-[#09090b] text-white relative flex flex-col justify-between p-4 sm:p-8 font-sans selection:bg-[#ef4444] selection:text-white">
        <TopographyBackground lineColor="#27272a" levels={16} speed={0.85} scale={1.05} peak={1.1} />

        {/* Верхняя шапка — только иконка + HELPER HUB */}
        <header className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#111114] border border-[#222227] flex items-center justify-center shadow-lg">
              <Icons.LogoMark />
            </div>
          </div>
        </header>

        {/* Центральная карточка входа */}
        <div className="relative z-10 max-w-6xl w-full mx-auto my-auto py-8 grid lg:grid-cols-2 gap-10 items-center">
        <div className="hidden lg:block">
          <HeroWidgets helpers={data.helpers.length} active={activeReprimands.length} ready={readyToPromote.length} logs={data.logs} />
        </div>
        <main className="w-full max-w-md mx-auto">
          <div className="bg-[#111114]/95 backdrop-blur-md border border-[#222227] rounded-[20px] p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="text-center mb-7">
              <h1 className="hh-wordmark hh-wordmark-sm" data-t="HELPER HUB">
                HELPER <em>HUB</em>
              </h1>
            </div>

            {/* Переключатель режимов */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[#09090b] border border-[#222227] mb-6">
              <button
                type="button"
                onClick={() => setAuthTab('code')}
                className={`py-2.5 px-3 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  authTab === 'code'
                    ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icons.AccessGate className="w-3.5 h-3.5" />
                Вход
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('apply')}
                className={`py-2.5 px-3 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  authTab === 'apply'
                    ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icons.TeamRoster className="w-3.5 h-3.5" />
                Заявка
              </button>
            </div>

            {/* ВКЛАДКА 1: ВХОД ПО КОДУ (БЕЗ ПОДТЕКСТОВ В КАРТОЧКАХ РОЛЕЙ) */}
            {authTab === 'code' && (
              <form onSubmit={handleCodeSubmit} className="space-y-4">
                <div>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCodeRole('supreme')}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        selectedCodeRole === 'supreme'
                          ? 'bg-[#181214] border-[#ef4444] shadow-[0_0_18px_rgba(239,68,68,0.2)]'
                          : 'bg-[#09090b] border-[#222227] hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-[#ef4444]/15 text-[#ef4444] flex items-center justify-center shrink-0">
                          <Icons.EyeSupreme className="w-4 h-4" />
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-white">
                          Следящий за происходящим
                        </span>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selectedCodeRole === 'supreme'
                            ? 'border-[#ef4444] bg-[#ef4444]'
                            : 'border-zinc-600'
                        }`}
                      >
                        {selectedCodeRole === 'supreme' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedCodeRole('head')}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        selectedCodeRole === 'head'
                          ? 'bg-[#16161a] border-white shadow-[0_0_15px_rgba(255,255,255,0.12)]'
                          : 'bg-[#09090b] border-[#222227] hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0">
                          <Icons.CrownWatcher className="w-4 h-4" />
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-white">
                          Главный следящий за хелперами
                        </span>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selectedCodeRole === 'head'
                            ? 'border-white bg-white'
                            : 'border-zinc-600'
                        }`}
                      >
                        {selectedCodeRole === 'head' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-black" />
                        )}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <input
                    type="password"
                    inputMode="numeric"
                    placeholder="••••••"
                    value={secretCode}
                    onChange={(e) => {
                      setSecretCode(e.target.value);
                      setCodeError('');
                    }}
                    className="w-full px-4 py-3.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-[#ef4444] focus:outline-none text-sm font-mono tracking-[0.25em] text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-zinc-600 transition"
                  />
                  {codeError && (
                    <p className="text-xs text-[#ef4444] mt-2 font-semibold">{codeError}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-black text-xs sm:text-sm tracking-wide transition-all cursor-pointer shadow-[0_0_25px_rgba(255,255,255,0.18)] active:scale-[0.99]"
                >
                  Войти
                </button>

                {approvedWatchers.length > 0 && (
                  <div className="pt-4 mt-4 border-t border-[#222227]">
                    <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                      {approvedWatchers.map((app) => {
                        const rDef = ROLE_DEFINITIONS[app.roleKey] || ROLE_DEFINITIONS.watcher;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => handleEnterAsApproved(app)}
                            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#09090b] hover:bg-[#16161b] border border-[#222227] hover:border-zinc-600 text-left transition cursor-pointer"
                          >
                            <span className="text-xs font-extrabold text-white">
                              {app.nickname}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${rDef.badgeClass}`}
                            >
                              {rDef.shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* ВКЛАДКА 2: ФОРМА ЗАЯВКИ (1 ПОЛЕ) */}
            {authTab === 'apply' && (
              <div>
                {currentSubmittedApp ? (
                  <div className="bg-[#09090b] border border-[#222227] rounded-2xl p-5 space-y-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          currentSubmittedApp.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : currentSubmittedApp.status === 'rejected'
                            ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {currentSubmittedApp.status === 'approved' ? (
                          <Icons.CheckMark className="w-5 h-5" />
                        ) : currentSubmittedApp.status === 'rejected' ? (
                          <Icons.CloseCross className="w-5 h-5" />
                        ) : (
                          <Icons.BellAlert className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-white">
                          {currentSubmittedApp.status === 'approved'
                            ? 'Доступ одобрен'
                            : currentSubmittedApp.status === 'rejected'
                            ? 'Заявка отклонена'
                            : 'Заявка отправлена'}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          <strong className="text-white">{currentSubmittedApp.nickname}</strong>
                        </p>
                      </div>
                    </div>

                    {currentSubmittedApp.status === 'approved' ? (
                      <button
                        type="button"
                        onClick={() => handleEnterAsApproved(currentSubmittedApp)}
                        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs transition cursor-pointer"
                      >
                        Войти в портал
                      </button>
                    ) : (
                      <div className="flex items-center justify-between pt-2 border-t border-[#222227] text-xs">
                        <span className="text-zinc-500">Ожидайте одобрения</span>
                        <button
                          type="button"
                          onClick={() => setSubmittedAppId(null)}
                          className="text-zinc-300 hover:text-white underline cursor-pointer"
                        >
                          Подать другую
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleApplicationSubmit} className="space-y-4">
                    <div>
                      <input
                        type="text"
                        required
                        placeholder="Никнейм"
                        value={applyNick}
                        onChange={(e) => setApplyNick(e.target.value)}
                        className="w-full px-4 py-3.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-[#ef4444] focus:outline-none text-sm text-white placeholder-zinc-600 transition"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-black text-xs sm:text-sm transition-all cursor-pointer shadow-[0_0_25px_rgba(255,255,255,0.18)] active:scale-[0.99]"
                    >
                      Отправить заявку
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

        <div />

        {toast && (
          <div className="anim-toast fixed bottom-5 right-5 z-50 bg-[#111114] border border-[#222227] text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs">
            <span className="w-2 h-2 rounded-full bg-[#ef4444]" />
            {toast.text}
          </div>
        )}
      </div>
    );
  }

  // ==========================================================================
  // 8. ОСНОВНОЙ ПОРТАЛ (БЕЗ ПОДТЕКСТОВ, С КАЛЕНДАРЁМ И УДАЛЕНИЕМ)
  // ==========================================================================
  const navGroups = [
    {
      heading: 'ОСНОВНОЕ',
      items: [
        { id: 'dashboard', label: 'Главная', icon: Icons.HomeGrid },
        { id: 'roster', label: 'Состав хелперов', icon: Icons.TeamRoster },
        {
          id: 'reprimands',
          label: 'Сроки выговоров',
          icon: Icons.ReprimandShield,
          badge: expiredReprimands.length > 0 ? expiredReprimands.length : null,
          alert: true
        },
        {
          id: 'promotions',
          label: 'Повышения (7 дней)',
          icon: Icons.PromoUp,
          badge: readyToPromote.length > 0 ? readyToPromote.length : null,
          alert: false
        }
      ]
    },
    {
      heading: 'УПРАВЛЕНИЕ',
      items: [
        {
          id: 'access',
          label: 'Заявки и роли',
          icon: Icons.AccessGate,
          badge: pendingApps.length > 0 ? pendingApps.length : null,
          alert: true
        },
        { id: 'notes_logs', label: 'Заметки и логи', icon: Icons.NotesFeed }
      ]
    }
  ];

  const activeTitle =
    navGroups.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label || 'Главная';

  const filteredHelpers = data.helpers.filter(
    (h) =>
      h.nickname.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.rank.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Только Хелпер и Мл. Адм с кастомными иконками
  const helperRankOptions = [
    { value: 'Хелпер', label: 'Хелпер', icon: Icons.HelperBadge },
    { value: 'Мл. Адм', label: 'Мл. Адм', icon: Icons.JuniorAdmin }
  ];

  const reprimandHelperOptions = [
    { value: '', label: 'Выбрать из состава или указать ник ниже', icon: Icons.TeamRoster },
    ...data.helpers.map((h) => ({
      value: h.id,
      label: `${h.nickname} (${h.rank})`,
      icon: h.rank === 'Мл. Адм' ? Icons.JuniorAdmin : Icons.HelperBadge
    }))
  ];

  const reprimandTypeOptions = [
    { value: 'Строгий', label: 'Строгий выговор', icon: Icons.ReprimandShield },
    { value: 'Устный', label: 'Устный выговор', icon: Icons.BellAlert }
  ];

  const reprimandDaysOptions = [
    { value: 3, label: '3 дня', icon: Icons.ClockTimer },
    { value: 5, label: '5 дней', icon: Icons.ClockTimer },
    { value: 7, label: '7 дней', icon: Icons.ClockTimer },
    { value: 14, label: '14 дней', icon: Icons.ClockTimer }
  ];

  const staffRoleOptions = [
    { value: 'watcher', label: 'Следящий за хелперами', icon: Icons.TeamRoster },
    { value: 'head', label: 'Главный следящий за хелперами', icon: Icons.CrownWatcher },
    ...(isSupreme
      ? [{ value: 'supreme', label: 'Следящий за происходящим', icon: Icons.EyeSupreme }]
      : [])
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex relative font-sans selection:bg-[#ef4444] selection:text-white">
      <TopographyBackground lineColor="#27272a" levels={16} speed={0.85} scale={1.05} peak={1.1} />

      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-xs z-30 xl:hidden"
        />
      )}

      {/* ЛЕВЫЙ САЙДБАР */}
      <aside
        className={`fixed xl:hidden top-0 left-0 h-screen w-[268px] bg-[#0c0c0f]/95 backdrop-blur-md border-r border-[#222227] z-40 flex flex-col justify-between transition-transform duration-300 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 overflow-y-auto">
          <div className="flex items-center justify-between mb-8 px-1.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#141418] border border-[#222227] flex items-center justify-center">
                <Icons.LogoMark />
              </div>
              <span className="font-black tracking-wider text-[15px] uppercase text-white">
                HELPER HUB
              </span>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-zinc-400 hover:text-white p-1 cursor-pointer"
            >
              <Icons.CloseCross className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-5">
            {navGroups.map((group, gi) => (
              <div key={group.heading}>
                {gi > 0 && <div className="h-px bg-[#222227] mx-2 mb-5" />}
                <nav className="space-y-1">
                  {group.items.map((item) => {
                    const IconComp = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                          isActive
                            ? 'bg-white text-black font-extrabold shadow-[0_0_20px_rgba(255,255,255,0.16)]'
                            : 'text-zinc-400 hover:text-white hover:bg-white/[0.04] font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <IconComp className="w-4 h-4" />
                          {item.label}
                        </span>

                        {item.badge && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              isActive
                                ? 'bg-black text-white'
                                : item.alert
                                ? 'bg-[#ef4444] text-white'
                                : 'bg-emerald-500 text-black'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Нижняя карточка профиля */}
        <div className="p-4 border-t border-[#222227] bg-[#09090b]/90 space-y-3">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#111114] border border-[#222227]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${currentRoleDef?.badgeClass}`}>
                {isSupreme ? <Icons.EyeSupreme className="w-3.5 h-3.5" /> : <Icons.CrownWatcher className="w-3.5 h-3.5" />}
              </span>
              <div className="text-xs font-extrabold text-white truncate">{session.nickname}</div>
            </div>
            <button
              onClick={() => setSession(null)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-[#ef4444] hover:bg-white/[0.05] transition cursor-pointer shrink-0"
            >
              <Icons.LogoutDoor className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ПРАВАЯ РАБОЧАЯ ОБЛАСТЬ */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Верхняя шапка — без дублирования "HELPER HUB •" */}
        <header className="sticky top-0 z-20 px-3 sm:px-6 pt-3">
          <div className="hh-pill max-w-6xl mx-auto h-14 rounded-full pl-3 pr-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="xl:hidden p-2 rounded-full bg-white/[0.06] hover:bg-white/10 text-zinc-200 cursor-pointer"
              >
                <Icons.HomeGrid className="w-4 h-4" />
              </button>
              <span className="w-8 h-8 rounded-full bg-white/[0.07] border border-white/10 flex items-center justify-center shrink-0">
                <Icons.LogoMark />
              </span>
              <span className="xl:hidden text-xs font-black uppercase tracking-wider truncate">{activeTitle}</span>
              <span className="hidden xl:block font-black tracking-wider text-sm uppercase">HELPER HUB</span>
            </div>

            <nav className="hidden xl:flex items-center gap-1">
              {navGroups.flatMap((g) => g.items).map((item) => {
                const isActive = activeTab === item.id;
                const short = { dashboard: 'Главная', roster: 'Состав', reprimands: 'Выговоры', promotions: 'Повышения', access: 'Заявки', notes_logs: 'Логи' }[item.id] || item.label;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3.5 py-2 rounded-full text-[12px] font-extrabold flex items-center gap-2 cursor-pointer ${
                      isActive ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-white/[0.07]'
                    }`}
                  >
                    {short}
                    {item.badge && (
                      <span className={`px-1.5 rounded-full text-[10px] font-black ${isActive ? 'bg-black text-white' : item.alert ? 'bg-[#ef4444] text-white' : 'bg-emerald-500 text-black'}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <span
                title={syncStatus === 'saved' ? 'Сохранено' : syncStatus === 'offline' ? 'Нет связи с сервером' : 'Сохраняю...'}
                className="flex items-center px-1.5"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    syncStatus === 'saved' ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : syncStatus === 'offline' ? 'bg-[#ef4444] shadow-[0_0_10px_#ef4444]' : 'bg-amber-400 animate-pulse'
                  }`}
                />
              </span>
              <button
                title="Экспорт / бэкап"
                onClick={() => setShowCloudflareModal(true)}
                className="p-2.5 rounded-full bg-white/[0.06] hover:bg-white/10 text-zinc-200 cursor-pointer"
              >
                <Icons.CloudDeploy className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 pl-3 pr-1 py-1 rounded-full bg-white/[0.06] border border-white/10">
                <span className="hidden sm:block text-xs font-extrabold max-w-[130px] truncate">{session.nickname}</span>
                <button
                  title="Выйти"
                  onClick={() => setSession(null)}
                  className="p-1.5 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <Icons.LogoutDoor className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <main key={activeTab} className="anim-in flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-6">
          {/* ============================================================== */}
          {/* ВКЛАДКА: ГЛАВНАЯ (БЕЗ ПОДТЕКСТОВ В КАРТОЧКАХ)                  */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <section className="hh-hero relative overflow-hidden rounded-[22px] grid lg:grid-cols-2 gap-10 items-center px-6 sm:px-12 py-12 sm:py-14">
                <div className="relative z-10">
                  <h1 className="hh-wordmark">
                    HELPER<br />
                    <em>HUB</em>
                  </h1>
                  <div className="flex flex-wrap gap-3 mt-9">
                    <button
                      onClick={() => {
                        setActiveTab('reprimands');
                        setShowAddRepModal(true);
                      }}
                      className="px-6 py-3.5 bg-white hover:bg-zinc-200 text-black font-black text-xs cursor-pointer"
                    >
                      Выдать выговор
                    </button>
                    <button
                      onClick={() => setActiveTab('roster')}
                      className="px-6 py-3.5 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/15 text-white font-black text-xs cursor-pointer"
                    >
                      Состав
                    </button>
                  </div>
                </div>
                <HeroWidgets helpers={data.helpers.length} active={activeReprimands.length} ready={readyToPromote.length} logs={data.logs} />
              </section>

              {/* Статистика в 4 карточки */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  onClick={() => setActiveTab('roster')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Всего хелперов
                    </span>
                    <Icons.TeamRoster className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="text-3xl font-black text-white mt-2">{data.helpers.length}</div>
                </div>

                <div
                  onClick={() => setActiveTab('reprimands')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Активные выговоры
                    </span>
                    <Icons.ReprimandShield className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="text-3xl font-black text-white mt-2">
                    {activeReprimands.length}
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('promotions')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Готовы к повышению
                    </span>
                    <Icons.PromoUp className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-3xl font-black text-emerald-400 mt-2">
                    {readyToPromote.length}
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('access')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Заявки на доступ
                    </span>
                    <Icons.AccessGate className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="text-3xl font-black text-white mt-2">{pendingApps.length}</div>
                </div>
              </section>

              {/* Срочные напоминания по таймерам */}
              {(expiredReprimands.length > 0 || readyToPromote.length > 0) && (
                <section className="rounded-[18px] bg-[#111114]/95 border border-[#ef4444]/45 p-5 space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#ef4444]">
                    <Icons.BellAlert className="w-4 h-4" />
                    Срочные напоминания ({expiredReprimands.length + readyToPromote.length})
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {expiredReprimands.map((rep) => (
                      <div
                        key={rep.id}
                        className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#181113] border border-[#ef4444]/40"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-wider text-[#ef4444]">
                            СРОК ИСТЁК — СНЯТЬ ВЫГОВОР
                          </div>
                          <div className="text-sm font-extrabold text-white truncate mt-0.5">
                            {rep.helperNickname}{' '}
                            <span className="text-xs font-normal text-zinc-400">({rep.type})</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveReprimand(rep)}
                          className="shrink-0 px-3.5 py-2 rounded-xl bg-[#ef4444] hover:bg-red-500 text-white text-xs font-extrabold transition cursor-pointer"
                        >
                          Снять
                        </button>
                      </div>
                    ))}

                    {readyToPromote.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#101914] border border-emerald-500/40"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                            ПОРА ПОВЫШАТЬ (7 ДНЕЙ ПРОШЛО)
                          </div>
                          <div className="text-sm font-extrabold text-white truncate mt-0.5">
                            {h.nickname}{' '}
                            <span className="text-xs font-normal text-zinc-400">({h.rank})</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handlePromoteHelper(h)}
                          className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold transition cursor-pointer"
                        >
                          Повысить
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Основные карточки разделов (без лишних подтекстов) */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div
                  onClick={() => setActiveTab('reprimands')}
                  className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-6 flex flex-col justify-between min-h-[155px] transition cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#18181d] border border-[#222227] flex items-center justify-center text-zinc-300 group-hover:text-white transition">
                      <Icons.ReprimandShield className="w-5 h-5" />
                    </div>
                    {expiredReprimands.length > 0 && (
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-[#ef4444] text-white animate-pulse">
                        СНЯТЬ: {expiredReprimands.length}
                      </span>
                    )}
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">Сроки выговоров</h3>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('promotions')}
                  className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-6 flex flex-col justify-between min-h-[155px] transition cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#18181d] border border-[#222227] flex items-center justify-center text-zinc-300 group-hover:text-white transition">
                      <Icons.PromoUp className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">Система повышения</h3>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('roster')}
                  className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-6 flex flex-col justify-between min-h-[155px] transition cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#18181d] border border-[#222227] flex items-center justify-center text-zinc-300 group-hover:text-white transition">
                      <Icons.TeamRoster className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">Состав и заметки</h3>
                  </div>
                </div>
              </section>

              {/* Нижний ряд быстрых действий (без подтекстов) */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div
                  onClick={() => {
                    setActiveTab('reprimands');
                    setShowAddRepModal(true);
                  }}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.2)] shrink-0">
                    <Icons.PlusBolt className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-extrabold text-white">Выдать выговор</h4>
                </div>

                <div
                  onClick={() => setActiveTab('access')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#18181d] border border-[#222227] text-zinc-300 flex items-center justify-center shrink-0">
                      <Icons.AccessGate className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-extrabold text-white">Заявки и роли</h4>
                  </div>
                  {pendingApps.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#ef4444] text-white text-[10px] font-black">
                      +{pendingApps.length}
                    </span>
                  )}
                </div>

                <div
                  onClick={() => {
                    setActiveTab('roster');
                    setShowAddHelperModal(true);
                  }}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#18181d] border border-[#222227] text-zinc-300 flex items-center justify-center shrink-0">
                    <Icons.CrownWatcher className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-extrabold text-white">Добавить хелпера</h4>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: СОСТАВ ХЕЛПЕРОВ (С КНОПКОЙ УДАЛЕНИЯ НА КАРТОЧКЕ)      */}
          {/* ============================================================== */}
          {activeTab === 'roster' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-black text-white">Состав хелперов</h2>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Icons.SearchLens className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Поиск по нику или рангу..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-xs text-white placeholder-zinc-600"
                    />
                  </div>
                  <button
                    onClick={() => setShowAddHelperModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs flex items-center gap-2 transition cursor-pointer"
                  >
                    <Icons.PlusBolt className="w-4 h-4" />
                    Добавить хелпера
                  </button>
                </div>
              </div>

              {filteredHelpers.length === 0 ? (
                <EmptyState
                  title={searchQuery ? 'Ничего не найдено' : 'В составе пока никого нет'}
                  hint={searchQuery ? 'Попробуйте изменить запрос поиска.' : 'Добавьте первого хелпера, и он появится здесь.'}
                  action={searchQuery ? null : { label: '+ Добавить хелпера', onClick: () => setShowAddHelperModal(true) }}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredHelpers.map((helper) => {
                    const daysOnPost = Math.max(0, Math.floor((nowTs - helper.hiredAt) / DAY_MS));
                    const msSincePromo = Math.max(0, nowTs - helper.lastPromotedAt);
                    const isPromoReady = msSincePromo >= 7 * DAY_MS;
                    const pct = Math.min(100, Math.round((msSincePromo / (7 * DAY_MS)) * 100));
                    const helperReps = activeReprimands.filter(
                      (r) =>
                        r.helperId === helper.id ||
                        r.helperNickname.toLowerCase() === helper.nickname.toLowerCase()
                    );
                    const latestNote = helper.notes?.[0];
                    const RankIcon =
                      helper.rank === 'Мл. Адм' ? Icons.JuniorAdmin : Icons.HelperBadge;

                    return (
                      <div
                        key={helper.id}
                        onClick={() => setSelectedHelperId(helper.id)}
                        className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex flex-col justify-between gap-4 transition cursor-pointer"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-extrabold text-white group-hover:text-[#ef4444] transition">
                                  {helper.nickname}
                                </h3>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#18181d] border border-[#222227] text-[11px] font-bold text-zinc-300">
                                  <RankIcon className="w-3.5 h-3.5 text-[#ef4444]" />
                                  {helper.rank}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-1.5">
                                <Icons.CalendarEvent className="w-3.5 h-3.5 text-zinc-500" />
                                <span>
                                  Постановлен: {formatDateShort(helper.hiredAt)} ({daysOnPost} дн.)
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {isPromoReady && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-extrabold uppercase">
                                  Готов
                                </span>
                              )}
                              {helperReps.length > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-[#ef4444]/15 border border-[#ef4444]/30 text-[#ef4444] text-[10px] font-extrabold uppercase">
                                  Выг: {helperReps.length}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteHelper(helper);
                                }}
                                className="p-1.5 rounded-lg bg-[#18181d] hover:bg-[#ef4444]/20 border border-[#222227] text-zinc-400 hover:text-[#ef4444] transition cursor-pointer"
                              >
                                <Icons.TrashBin className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-zinc-400">Таймер 7 дней:</span>
                              <span
                                className={`font-mono font-bold ${
                                  isPromoReady ? 'text-emerald-400' : 'text-white'
                                }`}
                              >
                                {formatLiveTimer(msSincePromo)}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#09090b] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isPromoReady ? 'bg-emerald-400' : 'bg-white'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {latestNote && (
                            <div className="p-3 rounded-xl bg-[#09090b] border border-[#222227]">
                              <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-1">
                                <span className="font-bold uppercase tracking-wider">
                                  Заметки ({helper.notes?.length || 0})
                                </span>
                                <span className={NOTE_TAGS[latestNote.tag]?.text || 'text-zinc-400'}>
                                  {NOTE_TAGS[latestNote.tag]?.label}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-300 line-clamp-2">{latestNote.text}</p>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#222227] text-xs">
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <Icons.FileDossier className="w-3.5 h-3.5" />
                            Заметки ({helper.notes?.length || 0})
                          </span>
                          <span className="text-white font-bold">Открыть досье &rarr;</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: СРОКИ ВЫГОВОРОВ                                       */}
          {/* ============================================================== */}
          {activeTab === 'reprimands' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-black text-white">Сроки выговоров</h2>
                <button
                  onClick={() => setShowAddRepModal(true)}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs flex items-center gap-2 transition cursor-pointer shrink-0"
                >
                  <Icons.PlusBolt className="w-4 h-4" />
                  Выдать выговор
                </button>
              </div>

              <div className="space-y-3.5">
                {activeReprimands.length === 0 ? (
                  <EmptyState title="Активных выговоров нет" hint="Выданные выговоры и их таймеры появятся здесь." />
                ) : (
                  activeReprimands.map((rep) => {
                    const msLeft = rep.expiresAt - nowTs;
                    const isExpired = msLeft <= 0;
                    const total = Math.max(1, rep.expiresAt - rep.issuedAt);
                    const elapsed = Math.min(total, Math.max(0, nowTs - rep.issuedAt));
                    const percent = Math.round((elapsed / total) * 100);

                    return (
                      <div
                        key={rep.id}
                        className={`rounded-[18px] p-5 border transition ${
                          isExpired
                            ? 'bg-[#181113]/95 border-[#ef4444]/60 shadow-[0_0_25px_rgba(239,68,68,0.18)]'
                            : 'bg-[#111114]/90 border-[#222227]'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-extrabold text-white">
                                {rep.helperNickname}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                  rep.type === 'Строгий'
                                    ? 'bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30'
                                    : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                }`}
                              >
                                {rep.type} ({rep.durationDays} дн.)
                              </span>

                              {isExpired ? (
                                <span className="px-2.5 py-0.5 rounded-md bg-[#ef4444] text-white text-[10px] font-black uppercase">
                                  СРОК ИСТЁК — СНЯТЬ ВЫГОВОР
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#18181d] border border-[#222227] font-mono text-xs font-bold text-white">
                                  <Icons.ClockTimer className="w-3.5 h-3.5 text-[#ef4444]" />
                                  {formatLiveTimer(msLeft)}
                                </span>
                              )}
                            </div>

                            <p className="text-xs sm:text-sm text-zinc-300">{rep.reason}</p>

                            <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400 pt-1">
                              <span>Выдан: {formatDateTime(rep.issuedAt)}</span>
                              <span>Снятие: {formatDateTime(rep.expiresAt)}</span>
                              <span>Выдал: {rep.issuedBy}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!isExpired && isHeadOrAbove && (
                              <button
                                onClick={() => handleSimulateExpire(rep.id)}
                                className="px-3 py-2.5 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-[11px] font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
                              >
                                Завершить срок
                              </button>
                            )}
                            <button
                              onClick={() => handleRemoveReprimand(rep)}
                              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                                isExpired
                                  ? 'bg-[#ef4444] hover:bg-red-500 text-white'
                                  : 'bg-white hover:bg-zinc-200 text-black'
                              }`}
                            >
                              <Icons.CheckMark className="w-4 h-4" />
                              Снять выговор
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 h-1.5 w-full rounded-full bg-[#09090b] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isExpired ? 'bg-[#ef4444]' : 'bg-white'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: ПОВЫШЕНИЯ (7 ДНЕЙ) С КНОПКОЙ УДАЛЕНИЯ НА КАРТОЧКЕ     */}
          {/* ============================================================== */}
          {activeTab === 'promotions' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-black text-white">Повышения (7 дней)</h2>
                <button
                  onClick={() => setShowAddHelperModal(true)}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs flex items-center gap-2 transition cursor-pointer shrink-0"
                >
                  <Icons.PlusBolt className="w-4 h-4" />
                  Добавить хелпера
                </button>
              </div>

              {data.helpers.length === 0 ? (
                <EmptyState title="Некого повышать" hint="Когда в составе появятся хелперы, здесь пойдут их таймеры до повышения." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {data.helpers.map((helper) => {
                    const msElapsed = Math.max(0, nowTs - helper.lastPromotedAt);
                    const msRemaining = Math.max(0, 7 * DAY_MS - msElapsed);
                    const isReady = msElapsed >= 7 * DAY_MS;
                    const daysDecimal = Math.min(7, +(msElapsed / DAY_MS).toFixed(1));
                    const pct = Math.min(100, Math.round((msElapsed / (7 * DAY_MS)) * 100));
                    const RankIcon =
                      helper.rank === 'Мл. Адм' ? Icons.JuniorAdmin : Icons.HelperBadge;

                    return (
                      <div
                        key={helper.id}
                        className={`rounded-[18px] p-5 border flex flex-col justify-between gap-4 transition ${
                          isReady
                            ? 'bg-[#101914]/95 border-emerald-500/45 shadow-[0_0_25px_rgba(16,185,129,0.14)]'
                            : 'bg-[#111114]/90 border-[#222227]'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-extrabold text-white">
                                  {helper.nickname}
                                </h3>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#18181d] border border-[#222227] text-[11px] font-bold text-zinc-300">
                                  <RankIcon className="w-3.5 h-3.5 text-[#ef4444]" />
                                  {helper.rank}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-1.5">
                                <Icons.CalendarEvent className="w-3.5 h-3.5 text-zinc-500" />
                                <span>Постановлен: {formatDateShort(helper.hiredAt)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {isReady ? (
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-black text-[10px] font-black uppercase">
                                  ПОРА ПОВЫШАТЬ
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#18181d] border border-[#222227] font-mono text-[11px] font-bold text-zinc-300">
                                  <Icons.ClockTimer className="w-3.5 h-3.5 text-zinc-400" />
                                  {formatLiveTimer(msRemaining)}
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => handleDeleteHelper(helper)}
                                className="p-1.5 rounded-lg bg-[#18181d] hover:bg-[#ef4444]/20 border border-[#222227] text-zinc-400 hover:text-[#ef4444] transition cursor-pointer"
                              >
                                <Icons.TrashBin className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className={isReady ? 'text-emerald-400 font-bold' : 'text-zinc-400'}
                              >
                                Прошло: {daysDecimal} / 7 дней
                              </span>
                              <span className="text-zinc-500">{pct}%</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[#09090b] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isReady ? 'bg-emerald-400' : 'bg-white'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#222227] gap-2">
                          <button
                            onClick={() => setSelectedHelperId(helper.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white underline cursor-pointer"
                          >
                            <Icons.FileDossier className="w-3.5 h-3.5" />
                            Заметки ({helper.notes?.length || 0})
                          </button>

                          <button
                            onClick={() => handlePromoteHelper(helper)}
                            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                              isReady
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                                : 'bg-[#18181d] hover:bg-[#222228] text-white border border-[#222227]'
                            }`}
                          >
                            <Icons.PromoUp className="w-3.5 h-3.5" />
                            {helper.rank === 'Хелпер' ? 'Повысить до Мл. Адм' : 'Сбросить таймер'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: ЗАЯВКИ НА ДОСТУП И УПРАВЛЕНИЕ РОЛЯМИ                  */}
          {/* ============================================================== */}
          {activeTab === 'access' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6">
                <h2 className="text-2xl font-black text-white">Заявки на доступ и роли</h2>
              </div>

              <div className="space-y-3">
                <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 px-1">
                  Ожидают решения ({pendingApps.length})
                </h3>

                {pendingApps.length === 0 ? (
                  <EmptyState compact title="Новых заявок нет" hint="Возьмите заявку из очереди, когда она появится." />
                ) : (
                  pendingApps.map((app) => (
                    <div
                      key={app.id}
                      className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-base font-extrabold text-white">{app.nickname}</div>
                        <div className="text-[11px] text-zinc-400 mt-1">
                          {formatDateTime(app.createdAt)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleAppDecision(app, 'approved', 'watcher')}
                          className="px-3.5 py-2.5 rounded-xl bg-[#18181d] hover:bg-emerald-500 hover:text-black border border-[#222227] text-white font-bold text-xs transition cursor-pointer"
                        >
                          Следящий за хелперами
                        </button>

                        {isHeadOrAbove && (
                          <button
                            onClick={() => handleAppDecision(app, 'approved', 'head')}
                            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition cursor-pointer"
                          >
                            Гл. следящий за хелперами
                          </button>
                        )}

                        {isSupreme && (
                          <button
                            onClick={() => handleAppDecision(app, 'approved', 'supreme')}
                            className="px-3.5 py-2.5 rounded-xl bg-[#ef4444] hover:bg-red-500 text-white font-extrabold text-xs transition cursor-pointer"
                          >
                            Следящий за происходящим
                          </button>
                        )}

                        <button
                          onClick={() => handleAppDecision(app, 'rejected')}
                          className="px-3.5 py-2.5 rounded-xl bg-[#09090b] hover:bg-red-950/50 border border-[#222227] text-zinc-400 hover:text-[#ef4444] font-bold text-xs transition cursor-pointer"
                        >
                          Отклонить
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3 pt-2">
                <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 px-1">
                  Состав следящих ({approvedWatchers.length})
                </h3>
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px]">
                  {approvedWatchers.length === 0 ? (
                    <div className="p-4">
                      <EmptyState compact title="Одобренных пользователей нет" hint="Одобрите заявку, и человек появится в списке." />
                    </div>
                  ) : (
                    <div className="divide-y divide-[#222227]">
                      {approvedWatchers.map((staff) => {
                        const rDef = ROLE_DEFINITIONS[staff.roleKey] || ROLE_DEFINITIONS.watcher;
                        return (
                          <div
                            key={staff.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-extrabold text-white">
                                {staff.nickname}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold ${rDef.badgeClass}`}
                              >
                                {rDef.label}
                              </span>
                            </div>

                            {isHeadOrAbove && (
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="w-64">
                                  <TacticalSelect
                                    value={staff.roleKey || 'watcher'}
                                    onChange={(val) => handleChangeStaffRole(staff.id, val)}
                                    options={staffRoleOptions}
                                  />
                                </div>

                                <button
                                  onClick={() => handleRevokeStaff(staff)}
                                  className="px-3 py-2.5 rounded-xl bg-[#18181d] hover:bg-[#ef4444]/20 border border-[#222227] text-xs font-bold text-zinc-400 hover:text-[#ef4444] transition cursor-pointer"
                                >
                                  Забрать доступ
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: ЗАМЕТКИ И СИСТЕМНЫЕ ЛОГИ                              */}
          {/* ============================================================== */}
          {activeTab === 'notes_logs' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5">
                  <h2 className="text-lg font-black text-white">Заметки о составе</h2>
                </div>

                {data.helpers.flatMap((h) => h.notes || []).length === 0 ? (
                  <EmptyState compact title="Заметок пока нет" hint="Заметки из досье хелперов собираются здесь." />
                ) : (
                  <div className="space-y-3">
                    {data.helpers
                      .flatMap((h) =>
                        (h.notes || []).map((n) => ({
                          ...n,
                          helperId: h.id,
                          helperNick: h.nickname
                        }))
                      )
                      .sort((a, b) => b.createdAt - a.createdAt)
                      .map((note) => {
                        const tagMeta = NOTE_TAGS[note.tag] || NOTE_TAGS.info;
                        return (
                          <div
                            key={note.id}
                            onClick={() => setSelectedHelperId(note.helperId)}
                            className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] rounded-[18px] p-4 space-y-2 cursor-pointer transition"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-extrabold text-white">
                                  {note.helperNick}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tagMeta.bg} ${tagMeta.text} ${tagMeta.border}`}
                                >
                                  {tagMeta.label}
                                </span>
                              </div>
                              <span className="text-[11px] text-zinc-500">
                                {formatDateTime(note.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-300 leading-relaxed">{note.text}</p>
                            <div className="text-[11px] text-zinc-500">{note.author}</div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <h2 className="text-lg font-black text-white">Журнал действий</h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDownloadLogs}
                        className="px-3 py-2 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        Скачать .txt
                      </button>
                      {isSupreme && (
                        <button
                          onClick={handleClearLogs}
                          className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-[11px] font-extrabold cursor-pointer"
                        >
                          Очистить журнал
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[['all', 'Все'], ...Object.entries(LOG_CATS)].map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setLogFilter(key)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-2 cursor-pointer border ${
                          logFilter === key
                            ? 'bg-white text-black border-white'
                            : 'bg-[#18181d] text-zinc-300 border-[#222227] hover:border-zinc-600'
                        }`}
                      >
                        {label}
                        <span
                          className={`px-1.5 rounded-md text-[10px] ${
                            logFilter === key ? 'bg-zinc-200 text-black' : 'bg-[#09090b] text-zinc-400'
                          }`}
                        >
                          {logCounts[key]}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Записей: {visibleLogs.length}
                  </div>
                </div>

                {visibleLogs.length === 0 ? (
                  <EmptyState
                    compact
                    title="Журнал пуст"
                    hint={logFilter === 'all' ? 'Действия сотрудников будут записываться сюда.' : 'В этой категории записей пока нет.'}
                  />
                ) : (
                  <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] divide-y divide-[#222227] max-h-[640px] overflow-y-auto">
                    {visibleLogs.slice(0, 300).map((log) => (
                      <div key={log.id} className="log-row p-4 flex items-center gap-3 text-xs">
                        <span className="text-[11px] text-zinc-500 shrink-0 w-24 sm:w-28">{logTime(log.timestamp)}</span>
                        <span className="shrink-0 px-2 py-1 rounded-lg bg-white text-black text-[10px] font-black uppercase">
                          {LOG_CATS[logCategory(log)]}
                        </span>
                        <div className="min-w-0">
                          <span className="font-black text-white">{log.actor}</span>{' '}
                          <span className="text-zinc-400">{log.action}:</span>{' '}
                          <span className="font-black text-zinc-200">{log.target}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================================================================== */}
      {/* МОДАЛКА 1: ДОСЬЕ И ЗАМЕТКИ                                           */}
      {/* ==================================================================== */}
      {selectedHelper && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111114] border border-[#222227] anim-pop rounded-[22px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#222227] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-xl font-black text-white">{selectedHelper.nickname}</h3>
                  <span className="px-2.5 py-0.5 rounded-lg bg-white text-black text-xs font-extrabold">
                    {selectedHelper.rank}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Постановлен: {formatDateShort(selectedHelper.hiredAt)} (
                  {Math.max(0, Math.floor((nowTs - selectedHelper.hiredAt) / DAY_MS))} дн.)
                </p>
              </div>
              <button
                onClick={() => setSelectedHelperId(null)}
                className="p-1.5 rounded-xl bg-[#18181d] text-zinc-400 hover:text-white cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#09090b] border border-[#222227]">
                <div className="text-[10px] font-bold uppercase text-zinc-500">
                  С постановления
                </div>
                <div className="text-xs font-mono font-black text-white mt-1.5">
                  {formatLiveTimer(nowTs - selectedHelper.lastPromotedAt)}
                </div>
              </div>

              <button
                onClick={() => handlePromoteHelper(selectedHelper)}
                className="p-3.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-left transition cursor-pointer"
              >
                <div className="text-[10px] font-bold uppercase text-emerald-400">
                  Повысить ранг
                </div>
                <div className="text-xs font-bold text-white mt-1">
                  {selectedHelper.rank === 'Хелпер' ? 'До Мл. Адм' : 'Сбросить 7 дн.'} &rarr;
                </div>
              </button>

              <button
                onClick={() => {
                  setNewRep((prev) => ({ ...prev, helperId: selectedHelper.id }));
                  setShowAddRepModal(true);
                }}
                className="p-3.5 rounded-2xl bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/30 text-left transition cursor-pointer"
              >
                <div className="text-[10px] font-bold uppercase text-[#ef4444]">
                  Выдать выговор
                </div>
                <div className="text-xs font-bold text-white mt-1">Запустить таймер &rarr;</div>
              </button>
            </div>

            {isHeadOrAbove && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] text-[11px]">
                <span className="text-zinc-400">Корректировка дней:</span>
                <div className="flex items-center gap-1.5">
                  {[0, 3, 6, 7].map((d) => (
                    <button
                      key={d}
                      onClick={() => handleSetHelperDays(selectedHelper.id, d)}
                      className="px-2.5 py-1 rounded-lg bg-[#18181d] hover:bg-white hover:text-black text-zinc-300 font-bold transition cursor-pointer"
                    >
                      {d} дн.
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleAddNote}
              className="space-y-3 bg-[#09090b] border border-[#222227] rounded-2xl p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">Новая заметка</span>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(NOTE_TAGS).map(([key, meta]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNoteTag(key)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                        noteTag === key
                          ? `${meta.bg} ${meta.text} ${meta.border}`
                          : 'bg-[#141418] text-zinc-500 border-transparent hover:text-zinc-300'
                      }`}
                    >
                      {meta.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Текст заметки..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#111114] border border-[#222227] focus:border-zinc-500 focus:outline-none text-xs text-white placeholder-zinc-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition cursor-pointer shrink-0"
                >
                  Добавить
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Заметки ({selectedHelper.notes?.length || 0})
              </div>
              {(selectedHelper.notes || []).length === 0 ? (
                <EmptyState compact title="Заметок нет" hint="Добавьте первую заметку к досье." />
              ) : (
                (selectedHelper.notes || []).map((note) => {
                  const tagMeta = NOTE_TAGS[note.tag] || NOTE_TAGS.info;
                  return (
                    <div
                      key={note.id}
                      className="p-3.5 rounded-xl bg-[#09090b] border border-[#222227] flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${tagMeta.bg} ${tagMeta.text} ${tagMeta.border}`}
                          >
                            {tagMeta.label}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            {note.author} &bull; {formatDateTime(note.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-200 leading-relaxed">{note.text}</p>
                      </div>
                      {isHeadOrAbove && (
                        <button
                          onClick={() => handleDeleteNote(selectedHelper.id, note.id)}
                          className="text-zinc-600 hover:text-[#ef4444] p-1 transition cursor-pointer"
                        >
                          <Icons.TrashBin className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {isHeadOrAbove && (
              <div className="pt-2 border-t border-[#222227] flex justify-end">
                <button
                  onClick={() => handleDeleteHelper(selectedHelper)}
                  className="text-xs text-zinc-500 hover:text-[#ef4444] flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Icons.TrashBin className="w-3.5 h-3.5" />
                  Удалить из состава
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* МОДАЛКА 2: ДОБАВИТЬ ХЕЛПЕРА (ХЕЛПЕР / МЛ. АДМ + КАЛЕНДАРЬ)           */}
      {/* ==================================================================== */}
      {showAddHelperModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111114] border border-[#222227] rounded-[22px] max-w-md w-full p-6 space-y-5 shadow-2xl anim-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">Добавить хелпера</h3>
              <button
                onClick={() => setShowAddHelperModal(false)}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddHelper} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Игровой Никнейм *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Введите никнейм..."
                  value={newHelper.nickname}
                  onChange={(e) => setNewHelper({ ...newHelper, nickname: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Ранг
                  </label>
                  <TacticalSelect
                    value={newHelper.rank}
                    onChange={(val) => setNewHelper({ ...newHelper, rank: val })}
                    options={helperRankOptions}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    День постановления
                  </label>
                  <TacticalCalendarPicker
                    value={newHelper.appointedDate}
                    onChange={(ymd) => setNewHelper({ ...newHelper, appointedDate: ymd })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Заметка
                </label>
                <input
                  type="text"
                  placeholder="Комментарий..."
                  value={newHelper.initialNote}
                  onChange={(e) => setNewHelper({ ...newHelper, initialNote: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddHelperModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#18181d] text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-extrabold cursor-pointer"
                >
                  Добавить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* МОДАЛКА 3: ВЫДАТЬ ВЫГОВОР                                            */}
      {/* ==================================================================== */}
      {showAddRepModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111114] border border-[#222227] rounded-[22px] max-w-md w-full p-6 space-y-5 shadow-2xl anim-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">Выдать выговор</h3>
              <button
                onClick={() => setShowAddRepModal(false)}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueReprimand} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Хелпер из состава
                </label>
                <TacticalSelect
                  value={newRep.helperId}
                  onChange={(val) => setNewRep({ ...newRep, helperId: val })}
                  options={reprimandHelperOptions}
                  placeholder="Выбрать из состава"
                />
              </div>

              {!newRep.helperId && (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Никнейм вручную *
                  </label>
                  <input
                    type="text"
                    required={!newRep.helperId}
                    placeholder="Введите никнейм..."
                    value={newRep.customNick}
                    onChange={(e) => setNewRep({ ...newRep, customNick: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Тип
                  </label>
                  <TacticalSelect
                    value={newRep.type}
                    onChange={(val) => setNewRep({ ...newRep, type: val })}
                    options={reprimandTypeOptions}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Срок (дней)
                  </label>
                  <TacticalSelect
                    value={newRep.days}
                    onChange={(val) => setNewRep({ ...newRep, days: Number(val) })}
                    options={reprimandDaysOptions}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Причина выговора *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Укажите причину..."
                  value={newRep.reason}
                  onChange={(e) => setNewRep({ ...newRep, reason: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddRepModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#18181d] text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#ef4444] hover:bg-red-500 text-white text-xs font-extrabold cursor-pointer"
                >
                  Выдать выговор
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* МОДАЛКА 4: БЭКАП БАЗЫ                                               */}
      {/* ==================================================================== */}
      {showCloudflareModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="anim-pop bg-[#111114] border border-[#222227] rounded-[22px] max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Icons.CloudDeploy className="w-5 h-5 text-[#ef4444]" />
                <h3 className="text-lg font-black text-white">Экспорт и бэкап базы</h3>
              </div>
              <button
                onClick={() => setShowCloudflareModal(false)}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleExportJson}
                className="py-3 px-4 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition cursor-pointer"
              >
                Экспорт базы (JSON)
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="py-3 px-4 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-white font-bold text-xs transition cursor-pointer"
              >
                Импорт базы (JSON)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            <div className="bg-[#09090b] border border-[#222227] rounded-2xl p-4 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Хранение данных</div>
              <div className="text-xs text-zinc-300 leading-relaxed">
                {syncStatus === 'offline'
                  ? 'Сервер недоступен: данные пока только в этом браузере. Сделайте экспорт.'
                  : 'База хранится на сервере и общая для всех. Обновления сайта её не стирают.'}
              </div>
            </div>

            {isSupreme && (
              <div className="flex items-center justify-between pt-2 border-t border-[#222227]">
                <span className="text-[11px] text-zinc-500">Очистить всю базу:</span>
                <button
                  onClick={() => {
                    setData(createInitialState());
                    showToast('База очищена');
                  }}
                  className="text-xs font-bold text-[#ef4444] hover:underline cursor-pointer"
                >
                  Очистить всё
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="anim-toast fixed bottom-5 right-5 z-50 bg-[#111114] border border-[#222227] text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              toast.variant === 'error' ? 'bg-[#ef4444]' : 'bg-emerald-400'
            }`}
          />
          {toast.text}
        </div>
      )}
    </div>
  );
}
