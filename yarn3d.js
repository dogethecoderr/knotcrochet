// 3D yarn for the hero frame and the footer chain, drawn with three.js (vendored, so the
// security policy's script-src 'self' still holds). site.js loads this only when WebGL works;
// the SVG drawings stay in the page as the fallback.
import * as THREE from './vendor/three.module.min.js';

// Read a colour token from the stylesheet (they are oklch) and hand it to three as sRGB.
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function token(name) {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

// Diagonal light and dark bands, repeated along a tube, so it reads as twisted, plied yarn.
let plyCache = null;
function ply() {
  if (plyCache) return plyCache;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#b9b9b9';
  g.lineWidth = 12;
  for (let x = -64; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, 64); g.stroke(); }
  plyCache = new THREE.CanvasTexture(c);
  plyCache.wrapS = plyCache.wrapT = THREE.RepeatWrapping;
  plyCache.colorSpace = THREE.SRGBColorSpace;
  return plyCache;
}

function yarnMaterial(color, repeat) {
  const map = ply().clone();
  map.needsUpdate = true;
  map.repeat.set(repeat, 1);
  return new THREE.MeshStandardMaterial({ color, map, roughness: 0.85, metalness: 0 });
}

// A canvas laid over a host element, `pad` px bigger on every side, with an orthographic camera in
// page pixels (x right, y down), so shapes can be placed with the same numbers as the SVG.
function stage(host, pad) {
  const canvas = document.createElement('canvas');
  canvas.className = 'yarn3d';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -500, 500);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4250, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(-1, 1.4, 2);
  scene.add(sun);
  return {
    canvas, scene,
    size(w, h) {
      renderer.setSize(w + 2 * pad, h + 2 * pad);
      canvas.style.left = canvas.style.top = -pad + 'px';
      Object.assign(camera, { left: -pad, right: w + pad, top: pad, bottom: -(h + pad) });
      camera.updateProjectionMatrix();
    },
    render: () => renderer.render(scene, camera),
  };
}

const at = (x, y, z = 0) => new THREE.Vector3(x, -y, z);

// A ball of yarn: a plied sphere with strands wound round it at different angles.
function yarnBall(radius, base, wrap) {
  const ball = new THREE.Group();
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), yarnMaterial(base, 6)));
  const strand = yarnMaterial(wrap, 10);
  [[0.3, 0.2], [1.2, -0.4], [-0.7, 0.9], [0.2, 1.6], [2.1, 0.5]].forEach(([rx, ry]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.09, 8, 48), strand);
    ring.rotation.set(rx, ry, 0);
    ball.add(ring);
  });
  return ball;
}

// A crochet hook, built along +y with the hook end at the origin; turn it with rotation.z.
function crochetHook(scale, grip, shaft) {
  const hook = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: shaft, roughness: 0.35, metalness: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.6 * scale, 1.6 * scale, 30 * scale, 12), metal);
  body.position.y = 15 * scale;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(3.4 * scale, 3 * scale, 22 * scale, 16),
    new THREE.MeshStandardMaterial({ color: grip, roughness: 0.6 }));
  handle.position.y = 38 * scale;
  const tip = new THREE.Mesh(new THREE.TorusGeometry(2.4 * scale, 1.2 * scale, 8, 16, Math.PI), metal);
  tip.position.set(-2.4 * scale, 0, 0);
  tip.rotation.z = Math.PI;
  hook.add(body, handle, tip);
  hook.rotation.x = 0.5; // leaning toward the viewer, so it reads as 3D
  return hook;
}

// The hero frame: a yarn tube along the SVG path, the ball it runs out of, and the hook drawing it.
export function heroYarn(host, pathEl) {
  const PAD = 70;
  const s = stage(host, PAD);
  const accent = token('--color-accent'), pale = token('--color-accent-2');
  const paper = token('--color-paper');
  let tube = null, ball = null, mid = { x: 0, y: 0 }, length = 0, perSegment = 0, segments = 0;
  const hook = crochetHook(1, accent, paper);
  s.scene.add(hook);

  function build(w, h, ballAt) {
    s.size(w, h);
    if (tube) { s.scene.remove(tube); tube.geometry.dispose(); }
    if (ball) s.scene.remove(ball);
    length = pathEl.getTotalLength();
    const pts = [];
    for (let i = 0, n = Math.ceil(length / 4); i <= n; i++) {
      const p = pathEl.getPointAtLength((length * i) / n);
      pts.push(at(p.x, p.y));
    }
    segments = pts.length * 2;
    const radius = w < 420 ? 1.6 : 2.1, radial = 10;
    perSegment = radial * 6;
    tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segments, radius, radial, false),
      yarnMaterial(accent, length / 6));
    s.scene.add(tube);
    ball = yarnBall(ballAt.r * 1.1, accent, pale);
    ball.position.copy(at(ballAt.x, ballAt.y, 10));
    s.scene.add(ball);
    mid = { x: w / 2, y: h / 2 };
  }

  function draw(fraction) {
    tube.geometry.setDrawRange(0, Math.floor(segments * fraction) * perSegment);
    const p = pathEl.getPointAtLength(length * fraction);
    hook.position.copy(at(p.x, p.y, 20));
    hook.rotation.z = Math.atan2(-(p.y - mid.y), p.x - mid.x) - Math.PI / 2; // handle points away from the words
    ball.rotation.set(fraction * 2.4, -fraction * 5, fraction * 1.2); // unwinding as the yarn is drawn off it
    s.render();
  }

  return { build, draw };
}

// The footer: a row of chain stitches worked off a ball of yarn, with the hook at the newest stitch.
export function footChain(host) {
  const W = 300, H = 100, PAD = 10, LINKS = 8;
  const s = stage(host, PAD);
  s.size(W, H);
  const accent = token('--color-accent'), pale = token('--color-accent-2'), paper = token('--color-paper');
  const linkMat = yarnMaterial(pale, 3);
  const links = [];
  for (let i = 0; i < LINKS; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(9, 2.6, 10, 32), linkMat);
    link.position.copy(at(205 - i * 17, 62));
    link.scale.set(1.15, 0.7, 1);
    link.rotation.x = i % 2 ? 0.55 : -0.55; // neighbouring stitches lean opposite ways, like a real chain
    links.push(link);
    s.scene.add(link);
  }
  const strand = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(at(247, 70), at(232, 82), at(214, 64)), 20, 2.6, 8),
    yarnMaterial(pale, 3));
  const ball = yarnBall(24, accent, pale);
  ball.position.copy(at(262, 56, 5));
  const hook = crochetHook(0.85, accent, paper);
  s.scene.add(strand, ball, hook);

  function draw(fraction) {
    const made = fraction * LINKS;
    links.forEach((link, i) => link.scale.setScalar(Math.min(Math.max(made - i, 0), 1) || 0.0001).multiply(new THREE.Vector3(1.15, 0.7, 1)));
    const last = Math.min(Math.max(Math.ceil(made) - 1, 0), LINKS - 1);
    const tip = links[last].position;
    hook.position.set(tip.x - 8, tip.y + 2, 30);
    hook.rotation.z = 0.55;
    ball.rotation.set(fraction * 1.5, -fraction * 6, 0);
    s.render();
  }
  return { draw };
}
