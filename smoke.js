const VERTEX = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
const FRAGMENT = `
precision highp float;
uniform vec2 res;
uniform float flow, glow, power, wash, breath;
uniform vec3 tint;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
// Where a swimmer is at time t: slow wandering loops that reach across the screen.
vec2 path(float n, float t){
  float a = res.x / res.y;
  return vec2(a * 0.43 * sin(t * (0.31 + 0.07 * n) + n * 2.4) + 0.07 * sin(t * 1.3 + n),
              0.38 * sin(t * (0.43 - 0.05 * n) + n * 4.1) + 0.06 * cos(t * 1.1 + n * 2.0));
}
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;
  vec2 drift = vec2(fbm(uv * 3.2 + flow * 0.12), fbm(uv * 3.2 + vec2(5.2, 1.3) - flow * 0.1)) - 0.47;
  vec2 fine = vec2(fbm(uv * 8.0 + drift * 3.0), fbm(uv * 8.0 - drift * 3.0 + 7.0)) - 0.47;
  float swell = 0.85 + breath * 0.3 + glow * 0.5;
  vec3 colour = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float n = float(i), smoke = 0.0, head = 0.0;
    vec2 before = path(n, flow);
    for (int j = 1; j <= 26; j++) {
      float age = float(j) / 26.0;
      vec2 point = path(n, flow - age * 4.2);
      // The older the trail, the more the water has curled and spread it.
      vec2 q = uv + drift * age * 0.42 + fine * age * 0.14;
      vec2 ab = point - before, aq = q - before;
      float h = clamp(dot(aq, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
      float d = length(aq - ab * h);
      float at = age - (1.0 - h) / 26.0;
      float width = (0.008 + at * 0.065) * swell;
      smoke = max(smoke, exp(-d * d / (width * width)) * pow(1.0 - at, 1.3));
      before = point;
    }
    float strands = 0.35 + 1.3 * smoothstep(0.25, 0.8, fbm((uv + drift * 0.5) * 11.0 + n * 3.0 - flow * 0.2));
    float r = length(uv - path(n, flow));
    head = exp(-r * r / (0.0016 * swell * swell)) * (0.5 + glow);
    vec3 shade = i == 0 ? tint : i == 1 ? mix(tint, tint.brg, 0.55) : mix(tint, tint.gbr, 0.35);
    colour += shade * (smoke * strands * (0.55 + breath * 0.2 + glow * 0.5 + wash * 0.3) + head * 0.7);
    colour += vec3(head * 0.35);
  }
  colour = vec3(1.0) - exp(-colour * power * 1.5);
  gl_FragColor = vec4(vec3(0.012, 0.013, 0.02) + colour + (hash(gl_FragCoord.xy) - 0.5) / 128.0, 1.0);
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
    uniform = Object.fromEntries(['res', 'flow', 'glow', 'power', 'wash', 'breath', 'tint']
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
    for (const n of ['flow', 'glow', 'power', 'wash', 'breath']) gl.uniform1f(uniform[n], v[n]);
    gl.uniform3f(uniform.tint, ...v.tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
