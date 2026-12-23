/* Renders the app icon: Mecatol Rex, lit from behind, held in a faceted gold
 * hex. Drawn by a fragment shader in real Chrome, so the gold has actual
 * facets and reflections rather than a painted gradient.
 *
 *   node tools/icon.js                 icon.png (180) and icon-512.png
 *   node tools/icon.js --out /tmp/x    also a 1024 master, for looking at
 *
 * It is full bleed with no border: iOS cuts the rounded corners itself, and a
 * frame drawn into the art never lines up with that cut.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const i = process.argv.indexOf("--out");
const OUT = i > 0 ? process.argv[i + 1] : null;

const FRAG = `
precision highp float;
uniform vec2 uOff;       /* sub-pixel offset, for anti-aliasing */
uniform float uSize;
uniform float uMark;     /* 1: the mark alone on transparency */

const float APO = 0.690;     /* outer apothem of the hex */
const float WID = 0.196;     /* width of the gold band */

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int k = 0; k < 6; k++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
  return s;
}

/* pointy-top hexagon: distance to its edge, and which face we are nearest */
float hexDist(vec2 p, out vec2 n) {
  float best = -1e9;
  for (int k = 0; k < 6; k++) {
    float a = radians(60.0 * float(k));
    vec2 d = vec2(cos(a), sin(a));
    float v = dot(p, d);
    if (v > best) { best = v; n = d; }
  }
  return best;
}

/* a studio for the gold to reflect: a big soft key above left, a cool fill
   low on the right, a hot strip, and dark between them for contrast */
vec3 studio(vec3 r) {
  vec3 c = mix(vec3(0.05, 0.035, 0.03), vec3(0.20, 0.15, 0.10), smoothstep(-0.6, 0.9, r.y));
  float key = pow(max(dot(r, normalize(vec3(-0.55, 0.78, 0.45))), 0.0), 5.0);
  float strip = smoothstep(0.10, 0.0, abs(r.y - 0.30 + r.x * 0.35));
  float fill = pow(max(dot(r, normalize(vec3(0.8, -0.45, 0.4))), 0.0), 6.0);
  float top = pow(max(dot(r, normalize(vec3(0.15, 0.95, 0.35))), 0.0), 16.0);
  c += vec3(1.55, 1.38, 1.12) * key;
  c += vec3(0.55, 0.46, 0.34) * strip;
  c += vec3(0.30, 0.42, 0.62) * fill * 0.85;
  c += vec3(1.3, 1.22, 1.05) * top;
  return c;
}

vec4 over(vec4 a, vec4 b) { return vec4(b.rgb * b.a + a.rgb * (1.0 - b.a), b.a + a.a * (1.0 - b.a)); }

void main() {
  vec2 uv = ((gl_FragCoord.xy + uOff) / uSize) * 2.0 - 1.0;
  float r = length(uv);
  float px = 2.0 / uSize;

  /* ---- deep space ---- */
  vec3 col = mix(vec3(0.075, 0.095, 0.210), vec3(0.018, 0.026, 0.070), smoothstep(0.0, 1.35, r));
  vec2 q = uv * 1.5 + 3.0;
  float n1 = fbm(q + 1.4 * vec2(fbm(q + 2.0), fbm(q + 9.0)));
  float n2 = fbm(q * 1.3 + 14.0 + 1.6 * vec2(fbm(q * 1.2 + 5.0), fbm(q + 3.0)));
  col += vec3(0.46, 0.17, 0.78) * pow(smoothstep(0.42, 0.86, n1), 1.5) * smoothstep(1.7, 0.1, length(uv - vec2(-0.7, 0.75)));
  col += vec3(0.05, 0.46, 0.66) * pow(smoothstep(0.40, 0.86, n2), 1.5) * smoothstep(1.6, 0.1, length(uv - vec2(0.8, -0.75)));
  col += vec3(0.60, 0.30, 0.07) * 0.42 * exp(-r * r * 2.6) * (0.35 + 0.65 * n1);
  for (int k = 0; k < 2; k++) {
    float sc = k == 0 ? 9.0 : 19.0;
    vec2 g = uv * sc + float(k) * 11.0, id = floor(g);
    float h = hash(id + 3.1);
    vec2 o = vec2(hash(id + 7.7), hash(id + 1.3)) * 0.6 + 0.2;
    float d = length(fract(g) - o);
    float s = smoothstep(0.86, 1.0, h);
    col += s * mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.86, 0.62), hash(id + 5.0)) * (k == 0 ? 1.0 : 0.8) * (smoothstep(0.085, 0.0, d) * 1.3 + 0.20 * smoothstep(0.28, 0.0, d));
  }
  vec4 pix = vec4(col, 1.0);
  if (uMark > 0.5) pix = vec4(0.0);

  vec2 fn; float hd = hexDist(uv, fn);
  float mid = APO - WID * 0.5;
  float inner = APO - WID;

  /* shadow the hex throws on the sky, and the glow around it */
  vec2 fs; float sd = hexDist(uv + vec2(-0.012, 0.045), fs);
  if (uMark < 0.5) {
    pix.rgb *= mix(0.16, 1.0, smoothstep(APO - 0.03, APO + 0.20, sd));
    pix.rgb += vec3(1.0, 0.56, 0.14) * 0.30 * exp(-max(hd - APO, 0.0) * 13.0) * smoothstep(APO - 0.01, APO + 0.01, hd);
  }

  /* ---- the window: Mecatol against its own sun ---- */
  float win = smoothstep(px, -px, hd - inner - 0.004);
  if (win > 0.0) {
    vec3 w = vec3(0.012, 0.014, 0.034);
    vec2 sun = vec2(-0.170, 0.205);
    float ds = length(uv - sun);
    w += vec3(1.0, 0.50, 0.14) * 0.95 * exp(-ds * 5.6);
    w += vec3(1.0, 0.86, 0.60) * 0.85 * exp(-ds * 15.0);
    vec2 pc = uv - vec2(0.038, -0.052);
    float R = 0.325, pr = length(pc);
    /* atmosphere, brightest where the sun is behind it */
    float side = max(dot(normalize(pc), normalize(vec2(-0.62, 0.78))), 0.0);
    w += vec3(1.0, 0.72, 0.36) * exp(-max(pr - R, 0.0) * 34.0) * (0.10 + 1.25 * pow(side, 2.2)) * step(R, pr);
    if (pr < R + px) {
      float z = sqrt(max(R * R - pr * pr, 0.0));
      vec3 n = vec3(pc, z) / R;
      vec3 L = normalize(vec3(-0.60, 0.74, 0.12));
      float lam = max(dot(n, L), 0.0);
      vec2 sph = vec2(atan(n.x, n.z), asin(clamp(n.y, -1.0, 1.0)));
      float land = fbm(sph * 2.6 + 4.0), fine = fbm(sph * 11.0);
      vec3 base = mix(vec3(0.36, 0.15, 0.05), vec3(0.98, 0.62, 0.24), smoothstep(0.30, 0.70, land));
      base *= 0.72 + 0.56 * fine;
      vec3 p = base * (lam * 2.0 + 0.030);
      /* the city that covers the whole world, still lit on the night side */
      vec2 cg = sph * 34.0;
      float cell = hash(floor(cg));
      float dotc = smoothstep(0.46, 0.05, length(fract(cg) - 0.5));
      float belt = smoothstep(0.42, 0.62, fbm(sph * 3.4 + 21.0));
      p += vec3(1.0, 0.60, 0.22) * dotc * step(0.50, cell) * belt * smoothstep(0.30, 0.0, lam) * 1.9;
      float rim = pow(1.0 - n.z, 3.0);
      p += vec3(1.0, 0.74, 0.40) * rim * (0.10 + 1.9 * pow(side, 1.6));
      w = mix(w, p, smoothstep(R + px, R - px, pr));
    }
    /* the band throws a shadow into the window */
    w *= mix(0.42, 1.0, smoothstep(0.0, 0.055, inner - hd));
    pix = over(pix, vec4(w, win));
  }

  /* ---- the gold: a band with a ridge, two facets on every side ---- */
  float t = (hd - mid) / (WID * 0.5);             /* -1 inner edge .. 1 outer */
  float band = smoothstep(px, -px, abs(hd - mid) - WID * 0.5);
  if (band > 0.0) {
    float edge = 1.0 - abs(t);
    /* outer facet leans out, inner facet leans in, a polished flat on top */
    float flat_ = smoothstep(0.30, 0.24, abs(t));
    float lean = sign(t) * mix(0.95, 0.0, flat_);
    vec3 n = normalize(vec3(fn * lean, 1.0));
    /* a fine engraved line along the middle */
    float groove = smoothstep(0.075, 0.035, abs(t));
    n = normalize(n + vec3(fn, 0.0) * groove * sign(t) * -0.9);
    vec2 tang = vec2(-fn.y, fn.x);
    float along = dot(uv, tang);
    n = normalize(n + vec3(tang, 0.0) * (vnoise(vec2(hd * 520.0, along * 5.0)) - 0.5) * 0.045);
    vec3 V = normalize(vec3(uv * 0.55, -1.7));
    vec3 rr = reflect(V, n);
    vec3 env = studio(rr);
    vec3 F0 = vec3(1.00, 0.625, 0.255);
    float fres = pow(1.0 - max(-dot(V, n), 0.0), 5.0);
    vec3 g = env * mix(F0, vec3(1.0), fres);
    float diff = max(dot(n, normalize(vec3(-0.5, 0.75, 0.55))), 0.0);
    g += F0 * vec3(0.62, 0.55, 0.42) * (0.10 + 0.66 * diff);
    /* the sun inside warms the facets that face it */
    if (t < 0.0) g += vec3(1.0, 0.60, 0.22) * 0.50 * (1.0 - flat_) * pow(max(dot(normalize(uv - vec2(-0.10, 0.13)), fn), 0.0), 1.0) * smoothstep(0.75, 0.2, length(uv - vec2(-0.2, 0.25)));
    g *= mix(1.0, 0.36, groove);
    /* knife edges catch the light */
    float knife = smoothstep(0.045, 0.0, abs(abs(t) - 0.27)) + smoothstep(0.07, 0.0, edge) * 0.55;
    g += vec3(1.0, 0.86, 0.58) * knife * (0.16 + 0.62 * pow(diff, 1.5));
    /* mitred corners */
    float corner = abs(along) - hd * tan(radians(30.0));
    g *= 1.0 - 0.42 * smoothstep(-0.008, 0.0, corner);
    pix = over(pix, vec4(g, band));
  }

  /* ---- bloom where the sun clears the planet, crossing the frame ---- */
  vec2 fl = uv - vec2(-0.182, 0.222);
  float fd = length(fl);
  float star = exp(-abs(fl.x) * 60.0) * exp(-abs(fl.y) * 4.6) + exp(-abs(fl.y) * 60.0) * exp(-abs(fl.x) * 3.4);
  vec3 bloom = vec3(1.0, 0.90, 0.70) * (1.5 * exp(-fd * fd * 1500.0) + 0.55 * star + 0.40 * exp(-fd * 13.0));
  pix.rgb += bloom * (uMark > 0.5 ? smoothstep(APO, inner, hd) : 1.0);

  /* filmic curve, a light vignette and dither */
  vec3 c = pix.rgb;
  if (uMark < 0.5) c *= 1.0 - 0.32 * smoothstep(0.85, 1.42, r);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 1.22));
  c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c * (uMark > 0.5 ? pix.a : 1.0), uMark > 0.5 ? pix.a : 1.0);
}`;

(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const pg = await b.newPage();
  pg.on("console", (m) => m.type() === "error" && console.error(m.text()));
  const render = (size, out, { mark = 0, type = "image/png", q } = {}) => pg.evaluate(async ({ FRAG, size, out, mark, type, q }) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = size;
    const gl = cv.getContext("webgl", { preserveDrawingBuffer: true, premultipliedAlpha: true });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }"));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "a"); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, size, size);
    gl.uniform1f(gl.getUniformLocation(p, "uSize"), size);
    gl.uniform1f(gl.getUniformLocation(p, "uMark"), mark);
    /* nine samples a pixel, averaged */
    const acc = new Float32Array(size * size * 4), buf = new Uint8Array(size * size * 4);
    for (let k = 0; k < 9; k++) {
      gl.uniform2f(gl.getUniformLocation(p, "uOff"), ((k % 3) - 1) / 3, (Math.floor(k / 3) - 1) / 3);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      for (let j = 0; j < buf.length; j++) acc[j] += buf[j] / 9;
    }
    /* flip upright, undo the premultiply, step down to the wanted size */
    const src = new ImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const s = ((size - 1 - y) * size + x) * 4, d = (y * size + x) * 4, a = acc[s + 3];
      for (let ch = 0; ch < 3; ch++) src.data[d + ch] = a ? Math.min(255, acc[s + ch] * 255 / a) : 0;
      src.data[d + 3] = a;
    }
    let cur = document.createElement("canvas");
    cur.width = cur.height = size;
    cur.getContext("2d").putImageData(src, 0, 0);
    const res = {};
    for (const o of out) {
      const c2 = document.createElement("canvas");
      c2.width = c2.height = o;
      const x = c2.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(cur, 0, 0, o, o);
      res[o] = c2.toDataURL(type, q).split(",")[1];
    }
    return res;
  }, { FRAG, size, out, mark, type, q });

  const save = (f, b64) => { fs.writeFileSync(f, Buffer.from(b64, "base64")); console.log("wrote", f, (fs.statSync(f).size / 1024).toFixed(0) + "KB"); };
  const [icon, mark] = [await render(1024, [180, 512, 1024]), await render(1024, [360], { mark: 1, type: "image/webp", q: 0.9 })];
  if (OUT) {
    fs.mkdirSync(OUT, { recursive: true });
    save(path.join(OUT, "icon-1024.png"), icon[1024]);
    save(path.join(OUT, "icon-180.png"), icon[180]);
    save(path.join(OUT, "mark.webp"), mark[360]);
  }
  if (!OUT || process.argv.includes("--write")) {
    save(path.join(ROOT, "icon.png"), icon[180]);
    save(path.join(ROOT, "icon-512.png"), icon[512]);
    fs.mkdirSync(path.join(ROOT, "assets", "brand"), { recursive: true });
    save(path.join(ROOT, "assets", "brand", "mark.webp"), mark[360]);
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
