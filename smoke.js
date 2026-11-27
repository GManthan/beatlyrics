const VERTEX = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
const FRAGMENT = `
precision highp float;
uniform vec2 res, sun;
uniform float flow, glow, power, wash, wave;
uniform vec3 tint;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;
  vec2 d = uv - sun * vec2(res.x / res.y, 1.0);
  float r = length(d);
  vec2 dir = d / max(r, 0.001);
  // Domain-warped noise drifting away from the sun gives curling smoke.
  vec2 q = d * 2.6 - dir * flow * 0.35;
  vec2 warp = vec2(fbm(q + flow * 0.11), fbm(q + vec2(5.2, 1.3) - flow * 0.09));
  float cloud = fbm(q + 3.6 * warp);
  float wisps = pow(smoothstep(0.28, 0.82, cloud), 2.2) * 1.5;
  // Thin curling filaments along the folds of the smoke.
  wisps += pow(1.0 - abs(2.0 * fbm(q * 1.4 + 3.0 * warp.yx) - 1.0), 7.0) * 0.55;
  float rays = pow(noise(dir * 7.0 + flow * 0.18) * noise(dir * 17.0 - flow * 0.12), 1.5);
  // A soft round pressure wave on each beat, broken up by the smoke itself.
  float ring = exp(-pow((r + (cloud - 0.5) * 0.35 - wave * 1.9) * 7.0, 2.0)) * (1.0 - wave);
  float core = 0.018 / (r * r + 0.018);
  float halo = exp(-r * (1.35 - glow * 0.4));
  float light = core * (0.75 + glow * 0.7)
    + wisps * halo * (1.15 + glow * 0.9 + wash * 0.6)
    + rays * exp(-r * 2.4) * (0.2 + glow * 0.35) * (0.3 + cloud)
    + ring * wisps * 0.8;
  vec3 colour = tint * light + vec3(1.0, 0.96, 0.9) * pow(core, 2.2) * 0.8;
  // Thin smoke far from the sun, lit near the edges.
  float edge = smoothstep(0.35, 1.05, length(uv * vec2(res.y / res.x, 1.0) * 1.7));
  colour += tint.brg * wisps * edge * (0.07 + wash * 0.2 + glow * 0.18);
  colour = vec3(1.0) - exp(-colour * power * 1.25);
  gl_FragColor = vec4(vec3(0.012, 0.012, 0.018) + colour + (hash(gl_FragCoord.xy) - 0.5) / 128.0, 1.0);
}`;

export function createSmoke(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return () => {};
  let uniform;
  function setup() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    uniform = Object.fromEntries(['res', 'sun', 'flow', 'glow', 'power', 'wash', 'wave', 'tint']
      .map(n => [n, gl.getUniformLocation(program, n)]));
  }
  setup();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', setup);

  return v => {
    // Smoke is soft, so a low resolution looks the same and keeps full screen smooth.
    const ratio = Math.min(0.6, 960 / Math.max(1, canvas.clientWidth));
    const W = Math.max(1, Math.round(canvas.clientWidth * ratio)), H = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H);
    gl.uniform2f(uniform.res, W, H);
    gl.uniform2f(uniform.sun, ...v.sun);
    for (const n of ['flow', 'glow', 'power', 'wash', 'wave']) gl.uniform1f(uniform[n], v[n]);
    gl.uniform3f(uniform.tint, ...v.tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
