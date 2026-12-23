/* Renders the app icon: a gold system hex with a warship cut out of it.
 * Flat, faceted metal on black and nothing else: no frame, no glow, no
 * scenery. It has to read at 29px, so it is one shape inside another, and the
 * ship's stern and wingtips run parallel to the hex around them.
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
uniform float uMark;     /* 1: the hex alone on transparency, ship cut through */

const float APO = 0.70;  /* apothem of the hex */
const vec3 HOT = vec3(1.0, 0.93, 0.80);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

/* distance to a pointy-top hexagon */
float sdHex(vec2 p, float r) {
  const vec3 k = vec3(-0.8660254, 0.5, 0.57735);
  p = abs(p.yx);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}

/* distance to the ship: half its outline, prow to stern, mirrored */
float sdShip(vec2 p) {
  p.x = abs(p.x);
  vec2 v[15];
  v[0]=vec2(-0.2000,0.4000);
  v[1]=vec2(0.0000,0.6680);
  v[2]=vec2(0.0600,0.1600);
  v[3]=vec2(0.1040,0.0950);
  v[4]=vec2(0.1120,-0.0500);
  v[5]=vec2(0.3980,-0.2620);
  v[6]=vec2(0.4140,0.0600);
  v[7]=vec2(0.4380,0.0600);
  v[8]=vec2(0.4760,-0.2350);
  v[9]=vec2(0.4760,-0.4280);
  v[10]=vec2(0.1960,-0.4700);
  v[11]=vec2(0.1500,-0.5600);
  v[12]=vec2(0.0740,-0.5600);
  v[13]=vec2(0.0000,-0.6900);
  v[14]=vec2(-0.2000,-0.6900);
  float d = 1e9, sg = 1.0;
  vec2 b = v[14];
  for (int k = 0; k < 15; k++) {
    vec2 a = v[k], e = b - a, w = p - a;
    vec2 q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(q, q));
    bool c1 = p.y >= a.y, c2 = p.y < b.y, c3 = e.x * w.y > e.y * w.x;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) sg = -sg;
    b = a;
  }
  return sg * sqrt(d);
}

vec3 stars(vec2 uv) {
  vec3 c = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float sc = k == 0 ? 7.0 : 15.0;
    vec2 g = uv * sc + float(k) * 11.0, id = floor(g);
    vec2 o = vec2(hash(id + 7.7), hash(id + 1.3)) * 0.6 + 0.2;
    float d = length(fract(g) - o);
    c += step(0.86, hash(id + 3.1)) * mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.88, 0.7), hash(id + 5.0)) * smoothstep(k == 0 ? 0.05 : 0.06, 0.0, d) * (k == 0 ? 0.8 : 0.45);
  }
  return c;
}

/* pale gold down to ember, on six facets lit from the upper left */
vec3 gold(vec2 uv) {
  float v = uv.y / (APO * 1.155);
  vec3 s = mix(vec3(0.30, 0.060, 0.012), vec3(0.80, 0.33, 0.075), smoothstep(-1.05, -0.05, v));
  s = mix(s, vec3(1.18, 0.70, 0.27), smoothstep(-0.25, 0.95, v));
  s = mix(s, vec3(1.50, 1.08, 0.62), smoothstep(0.45, 1.05, v));
  float f = mod(floor(atan(uv.x, uv.y) / 6.2831853 * 6.0 + 6.0), 6.0);
  s *= f < 0.5 ? 1.00 : f < 1.5 ? 0.74 : f < 2.5 ? 0.62 : f < 3.5 ? 0.86 : f < 4.5 ? 1.10 : 1.30;
  return s * (1.0 + 0.05 * (vnoise(vec2(uv.x * 3.0 + uv.y * 260.0, uv.x * 2.0)) - 0.5));
}

void main() {
  vec2 uv = ((gl_FragCoord.xy + uOff) / uSize) * 2.0 - 1.0;
  float px = 1.0 / uSize;
  float hd = sdHex(uv, APO), sd = sdShip(uv);
  float hex = smoothstep(px, -px, hd), ship = smoothstep(px, -px, sd);

  vec3 c = mix(vec3(0.013, 0.018, 0.042), vec3(0.004, 0.006, 0.014), smoothstep(-0.8, 1.0, length(uv - vec2(-0.3, 0.7)) - 0.4));
  c += stars(uv) * 0.55 * smoothstep(0.05, 0.2, hd);

  vec3 g = gold(uv);
  /* a hair of light along the upper edges */
  g += HOT * 0.55 * max(dot(normalize(uv), normalize(vec2(-0.35, 0.94))), 0.0) * smoothstep(0.012, 0.0, abs(hd + 0.006));
  c = mix(c, g, uMark > 0.5 ? 1.0 : hex);
  vec3 dark = mix(vec3(0.005, 0.007, 0.017), vec3(0.014, 0.019, 0.042), smoothstep(0.6, -0.6, uv.y)) * (uv.x > 0.0 ? 0.6 : 1.35);
  if (uMark < 0.5) c = mix(c, dark, ship);

  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 1.6));
  c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  float a = uMark > 0.5 ? hex * (1.0 - ship) : 1.0;
  gl_FragColor = vec4(c * a, a);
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
