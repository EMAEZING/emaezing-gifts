// 3D gift box for the home page. Tap to open: the lid swings back and five 3D gifts float out.
import * as THREE from './vendor/three.module.min.js';

const target = document.querySelector('#giftClickTarget');
const OPEN_SECONDS = 2.6;
const AUTO_CLOSE_MS = 9000;

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch {
  target.classList.add('hidden'); // no WebGL: the rest of the page still works
}
if (renderer) start();

function start() {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  target.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.environment = studioLight();

  const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
  key.position.set(-4, 6, 7);
  const rim = new THREE.DirectionalLight(0xffc65c, 1.6);
  rim.position.set(5, 3, -5);
  scene.add(key, rim);

  /* ---------- Materials ---------- */
  const mat = (color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...extra });
  const M = {
    gold: mat(0xe0b040, 0.24, 1),
    ribbon: mat(0xd4a52c, 0.38, 0.75, { side: THREE.DoubleSide }),
    box: mat(0x17171b, 0.42, 0.1, { clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    lining: mat(0x5a4212, 0.9, 0, { envMapIntensity: 0.35 }),
    gem: mat(0xcfeaff, 0.03, 0.25, { flatShading: true, envMapIntensity: 2.6, emissive: 0x4a9fe0, emissiveIntensity: 0.25 }),
    shirt: mat(0x12805c, 0.75, 0, { sheen: 0.35, sheenColor: 0x7fe0b8, sheenRoughness: 0.5 }),
    shirtTrim: mat(0xf1e6c8, 0.7),
    bag: mat(0x9c2536, 0.4, 0, { clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    bagDark: mat(0x741828, 0.4, 0, { clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    lens: mat(0x2b1d4d, 0.06, 0.4, { clearcoat: 1, envMapIntensity: 1.8 }),
    dial: mat(0xf7f0de, 0.5),
    ink: mat(0x1a1a22, 0.5),
    strap: mat(0x6b3a1c, 0.6, 0, { side: THREE.DoubleSide }),
  };

  /* ---------- Shape helpers ---------- */
  const mesh = (geo, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    return m;
  };
  const group = (...children) => new THREE.Group().add(...children);
  // Extrudes a 2D outline with soft edges, centred on z = 0
  const extrude = (shape, depth, bevel) =>
    new THREE.ExtrudeGeometry(shape, {
      depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 28,
    }).translate(0, 0, -depth / 2);
  const outline = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const roundRect = (w, h, r) => {
    const s = new THREE.Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  };
  const slab = (w, h, d, material, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z);

  /* ---------- Gift box ---------- */
  const box = new THREE.Group();
  const W = 2, H = 1.6, T = 0.06, R = 0.34;
  for (let i = 0; i < 4; i++) {
    const side = group(
      slab(W, H, T, M.box, 0, 0, W / 2 - T / 2),
      slab(W - T * 2, H - 0.02, 0.01, M.lining, 0, 0, W / 2 - T - 0.006),
      slab(R, H, 0.02, M.ribbon, 0, 0, W / 2 + 0.008),
    );
    side.rotation.y = (i * Math.PI) / 2;
    box.add(side);
  }
  box.add(slab(W, T, W, M.box, 0, -H / 2, 0), slab(W - 0.12, 0.01, W - 0.12, M.lining, 0, -H / 2 + 0.04, 0));

  const LW = W + 0.14, LH = 0.34;
  const lid = new THREE.Group(); // pivots on the back edge like a hinge
  lid.position.set(0, H / 2 - 0.12, -LW / 2);
  const lidBody = new THREE.Group();
  lidBody.position.z = LW / 2;
  const lidTop = mesh(extrude(roundRect(LW - 0.04, LW - 0.04, 0.05), 0.04, 0.02), M.box, 0, LH, 0);
  lidTop.rotation.x = -Math.PI / 2;
  lidBody.add(lidTop, slab(LW - T * 2, 0.01, LW - T * 2, M.lining, 0, LH - 0.03, 0), slab(R, 0.02, LW + 0.02, M.ribbon, 0, LH + 0.045, 0), slab(LW + 0.02, 0.02, R, M.ribbon, 0, LH + 0.046, 0));
  for (let i = 0; i < 4; i++) {
    const rimSide = group(
      slab(LW, LH, T, M.box, 0, LH / 2, LW / 2 - T / 2),
      slab(R, LH + 0.05, 0.02, M.ribbon, 0, LH / 2 + 0.02, LW / 2 + 0.008),
    );
    rimSide.rotation.y = (i * Math.PI) / 2;
    lidBody.add(rimSide);
  }

  const bow = new THREE.Group();
  bow.position.y = LH + 0.05;
  const loop = new THREE.Shape();
  loop.moveTo(0, 0).bezierCurveTo(0.35, 0.75, 1.05, 0.75, 0.95, 0.25).bezierCurveTo(0.85, -0.05, 0.4, 0.02, 0, 0);
  const hole = new THREE.Path();
  hole.moveTo(0.14, 0.08).bezierCurveTo(0.42, 0.62, 0.95, 0.62, 0.87, 0.27).bezierCurveTo(0.8, 0.06, 0.4, 0.1, 0.14, 0.08);
  loop.holes.push(hole);
  const loopGeo = extrude(loop, 0.26, 0.012);
  for (let i = 0; i < 4; i++) {
    const l = mesh(loopGeo, M.ribbon);
    l.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    l.scale.setScalar(0.8);
    bow.add(l);
  }
  const knot = mesh(new THREE.SphereGeometry(0.15, 24, 16), M.ribbon, 0, 0.1, 0);
  knot.scale.y = 0.8;
  bow.add(knot);
  lidBody.add(bow);
  lid.add(lidBody);
  box.add(lid);

  const innerLight = new THREE.PointLight(0xffc95e, 0, 7, 1.6);
  innerLight.position.y = 0.1;
  box.add(innerLight);

  /* ---------- Gifts ---------- */
  function makeRing() {
    const band = mesh(new THREE.TorusGeometry(0.36, 0.055, 24, 72), M.gold, 0, -0.14, 0);
    const pavilion = mesh(new THREE.ConeGeometry(0.23, 0.22, 8), M.gem, 0, 0.37, 0);
    pavilion.rotation.x = Math.PI;
    const crown = mesh(new THREE.CylinderGeometry(0.14, 0.23, 0.09, 8), M.gem, 0, 0.525, 0);
    const g = group(band, pavilion, crown);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const prong = mesh(new THREE.CapsuleGeometry(0.018, 0.24, 4, 8), M.gold, Math.cos(a) * 0.17, 0.39, Math.sin(a) * 0.17);
      prong.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      g.add(prong);
    }
    return g;
  }

  function makeShirt() {
    const s = outline([[-0.3, -0.5], [0.3, -0.5], [0.29, 0.1], [0.45, -0.03], [0.62, 0.17], [0.32, 0.45], [0.15, 0.5]]);
    s.quadraticCurveTo(0, 0.32, -0.15, 0.5);
    for (const [x, y] of [[-0.32, 0.45], [-0.62, 0.17], [-0.45, -0.03], [-0.29, 0.1]]) s.lineTo(x, y);
    const collar = mesh(new THREE.TorusGeometry(0.155, 0.032, 12, 32, Math.PI), M.shirtTrim, 0, 0.53, 0.15);
    collar.rotation.z = Math.PI;
    collar.scale.y = 0.75;
    const pocket = mesh(extrude(roundRect(0.17, 0.17, 0.03), 0.02, 0.01), M.shirtTrim, 0.14, 0.1, 0.165);
    return group(mesh(extrude(s, 0.16, 0.07), M.shirt), collar, pocket);
  }

  function makeBag() {
    const body = outline([[-0.44, -0.36], [0.44, -0.36], [0.34, 0.2], [-0.34, 0.2]]);
    const flap = outline([[-0.35, 0.21], [0.35, 0.21], [0.38, 0]]);
    flap.quadraticCurveTo(0, -0.3, -0.38, 0);
    const handle = mesh(new THREE.TorusGeometry(0.23, 0.034, 16, 48, Math.PI), M.bagDark, 0, 0.24, 0);
    handle.scale.y = 1.25;
    return group(
      mesh(extrude(body, 0.24, 0.06), M.bag),
      mesh(extrude(flap, 0.02, 0.025), M.bagDark, 0, 0.02, 0.2),
      handle,
      mesh(new THREE.SphereGeometry(0.05, 16, 12), M.gold, -0.23, 0.25, 0),
      mesh(new THREE.SphereGeometry(0.05, 16, 12), M.gold, 0.23, 0.25, 0),
      mesh(extrude(roundRect(0.13, 0.1, 0.03), 0.03, 0.012), M.gold, 0, -0.12, 0.25),
    );
  }

  function makeGlasses() {
    const g = new THREE.Group();
    for (const side of [-1, 1]) {
      const lensShape = new THREE.Shape();
      lensShape.moveTo(-0.25, 0.15).quadraticCurveTo(0, 0.21, 0.25, 0.15);
      lensShape.bezierCurveTo(0.29, -0.12, 0.14, -0.23, 0, -0.23).bezierCurveTo(-0.16, -0.23, -0.29, -0.1, -0.25, 0.15);
      const edge = new THREE.CatmullRomCurve3(lensShape.getPoints(14).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0)), true);
      const arm = new THREE.CatmullRomCurve3([[0.57, 0.13, 0], [0.6, 0.12, -0.12], [0.59, 0.1, -0.6], [0.57, -0.06, -0.76]].map(([x, y, z]) => new THREE.Vector3(x * side, y, z)));
      g.add(
        mesh(extrude(lensShape, 0.02, 0.015), M.lens, side * 0.32, 0, 0),
        mesh(new THREE.TubeGeometry(edge, 90, 0.026, 12, true), M.gold, side * 0.32, 0, 0),
        mesh(new THREE.TubeGeometry(arm, 40, 0.024, 10), M.gold),
      );
    }
    const bridge = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.08, 0.08, 0), new THREE.Vector3(0, 0.17, 0.03), new THREE.Vector3(0.08, 0.08, 0));
    g.add(mesh(new THREE.TubeGeometry(bridge, 16, 0.024, 10), M.gold));
    return g;
  }

  function makeWatch() {
    const g = new THREE.Group();
    const strap = new THREE.Shape().absellipse(0, 0, 0.36, 0.5, 0, Math.PI * 2);
    strap.holes.push(new THREE.Path().absellipse(0, 0, 0.32, 0.46, 0, Math.PI * 2));
    const band = mesh(extrude(strap, 0.24, 0.015), M.strap, 0, 0, -0.32);
    band.rotation.y = Math.PI / 2;
    const disc = (r, h, material, z) => {
      const d = mesh(new THREE.CylinderGeometry(r, r, h, 56), material, 0, 0, z);
      d.rotation.x = Math.PI / 2;
      return d;
    };
    g.add(band, disc(0.31, 0.12, M.gold, 0.06), disc(0.26, 0.01, M.dial, 0.124), mesh(new THREE.TorusGeometry(0.285, 0.03, 14, 64), M.gold, 0, 0, 0.12));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const mark = slab(0.018, i % 3 ? 0.035 : 0.06, 0.01, M.ink, Math.sin(a) * 0.215, Math.cos(a) * 0.215, 0.133);
      mark.rotation.z = -a;
      g.add(mark);
    }
    const hand = (length, width, angle) => {
      const h = group(slab(width, length, 0.012, M.ink, 0, length / 2, 0.142));
      h.rotation.z = angle;
      return h;
    };
    const crown = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 16), M.gold, 0.345, 0, 0.06);
    crown.rotation.z = Math.PI / 2;
    g.add(hand(0.12, 0.028, 1.0), hand(0.18, 0.02, -1.0), disc(0.022, 0.03, M.gold, 0.145), crown);
    return g;
  }

  const stage = new THREE.Group();
  scene.add(stage);
  stage.add(box);

  const glowMap = glowTexture();
  const glow = (size, color) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    s.scale.setScalar(size);
    return s;
  };

  // to: landing spot, tilt: resting pitch/yaw, delay: seconds after the tap
  const gifts = [
    { make: makeGlasses, to: [-2.15, 0.05, 0.5], tilt: [0.12, 0.4], size: 0.95, delay: 0.75 },
    { make: makeShirt, to: [-1.55, 1.75, 0.2], tilt: [0, 0.3], size: 1.0, delay: 0.9 },
    { make: makeRing, to: [0, 2.4, 0.1], tilt: [0.3, 0.4], size: 1.05, delay: 1.05 },
    { make: makeBag, to: [1.55, 1.75, 0.2], tilt: [0.12, -0.35], size: 1.0, delay: 0.9 },
    { make: makeWatch, to: [2.15, 0.05, 0.5], tilt: [0.1, -0.45], size: 1.05, delay: 0.75 },
  ].map((g, i) => {
    const model = g.make();
    const halo = glow(2.1, 0xd49a2a);
    halo.position.z = -0.7;
    const holder = group(halo, model);
    holder.visible = false;
    stage.add(holder);
    return { ...g, model, halo, holder, phase: i * 1.3 };
  });

  const mouthGlow = glow(4.6, 0xffb93c);
  stage.add(mouthGlow);

  /* ---------- Rising gold dust ---------- */
  const DUST = 70;
  const seeds = Array.from({ length: DUST }, () => [Math.random(), Math.random() * Math.PI * 2, Math.random(), 0.5 + Math.random() * 0.8]);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    map: glowMap, color: 0xffd98a, size: 0.13, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  dust.frustumCulled = false;
  stage.add(dust);

  /* ---------- Open / close ---------- */
  let isOpen = false, clock = 0, closeTimer = null;
  target.addEventListener('click', () => {
    setOpen(!isOpen);
  });
  function setOpen(open) {
    isOpen = open;
    target.classList.toggle('open', open);
    clearTimeout(closeTimer);
    if (open) closeTimer = setTimeout(() => setOpen(false), AUTO_CLOSE_MS);
  }

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (from, to) => { const u = clamp01((clock - from) / (to - from)); return u * u * u * (u * (u * 6 - 15) + 10); };
  const easeOut = (from, to) => 1 - Math.pow(1 - clamp01((clock - from) / (to - from)), 3.2);

  const REST_YAW = -0.5;
  let yaw = REST_YAW, time = 0;

  // Everything is a function of `clock`, so closing is the same motion played backwards
  function pose(dt) {
    time += dt;
    const before = clock;
    clock = Math.min(OPEN_SECONDS, Math.max(0, clock + (isOpen ? dt : -dt * 1.5)));

    // Tied to the animation clock so the burst matches the lid on slow devices too
    if (isOpen && before < 0.85 && clock >= 0.85) {
      const r = target.getBoundingClientRect();
      window.burstConfetti(r.left + r.width / 2, r.top + r.height * 0.55);
    }

    const settle = smooth(0, 0.9);
    yaw += dt * 0.45 * (1 - settle);
    if (isOpen) {
      const rest = REST_YAW + Math.round((yaw - REST_YAW) / (Math.PI * 2)) * Math.PI * 2;
      yaw += (rest - yaw) * (1 - Math.exp(-dt * 5));
    }
    box.rotation.y = yaw;

    const squash = Math.sin(clamp01(clock / 0.5) * Math.PI) * 0.07;
    const float = Math.sin(time * 1.1) * 0.06;
    const scale = 1.42 - settle * 0.47;
    box.scale.set(scale * (1 + squash * 0.5), scale * (1 - squash), scale * (1 + squash * 0.5));
    box.position.y = -0.1 - settle * 1.3 + float;

    lid.rotation.x = -2.15 * smooth(0.35, 1.45);
    const light = smooth(0.4, 1.3);
    innerLight.intensity = light * 16;
    mouthGlow.position.set(0, box.position.y + 0.75, 0);
    mouthGlow.material.opacity = light * (0.4 + Math.sin(time * 1.8) * 0.05);

    for (const g of gifts) {
      const k = easeOut(g.delay, g.delay + 1.45);
      g.holder.visible = k > 0;
      if (!k) continue;
      const [x, y, z] = g.to;
      const inv = 1 - k, startY = box.position.y - 0.2;
      // Curve up through the box mouth first, then outwards
      g.holder.position.set(
        2 * inv * k * x * 0.15 + k * k * x,
        inv * inv * startY + 2 * inv * k * (Math.max(y, 0.8) + 0.5) + k * k * y + Math.sin(time * 1.3 + g.phase) * 0.07 * k,
        k * k * z,
      );
      g.holder.scale.setScalar(g.size * (0.15 + 0.85 * k));
      g.model.rotation.set(
        g.tilt[0] + Math.sin(time * 0.9 + g.phase) * 0.08,
        g.tilt[1] + inv * -Math.PI * 2 + Math.sin(time * 0.8 + g.phase) * 0.5 * k,
        Math.sin(time * 0.7 + g.phase) * 0.06,
      );
      g.halo.material.opacity = 0.42 * k;
    }

    const p = dustGeo.attributes.position;
    seeds.forEach(([offset, angle, spread, speed], i) => {
      const life = (offset + time * 0.16 * speed) % 1;
      const radius = 0.3 + spread * 0.5 + life * 1.5;
      const a = angle + life * 1.6;
      p.setXYZ(i, Math.cos(a) * radius, box.position.y + 0.5 + life * 3.6, Math.sin(a) * radius * 0.6);
    });
    p.needsUpdate = true;
    dust.material.opacity = light * 0.75;
  }

  /* ---------- Sizing and render loop ---------- */
  function resize() {
    const w = target.clientWidth, h = target.clientHeight;
    if (!w || !h) return; // another view is showing
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // Keep all five gifts in frame on narrow screens
    const distance = Math.max(3.15, 3.2 / camera.aspect) / Math.tan(THREE.MathUtils.degToRad(15));
    camera.position.set(0, distance * 0.24 + 0.3, distance * 0.97);
    camera.lookAt(0, 0.3, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(target);
  resize();

  let last = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    pose(dt);
    renderer.render(scene, camera);
  }
  // Stop drawing while the box is off screen to save phone battery
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) raf = requestAnimationFrame(frame);
  }).observe(target);

  /* ---------- Generated textures ---------- */
  function studioLight() {
    const room = new THREE.Scene();
    const panel = (w, h, power, x, y, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * 0.93, power * 0.8), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    room.background = new THREE.Color(0x1c1a18);
    panel(6, 6, 7, 0, 8, 1);
    panel(3, 8, 6, -8, 2, 3);
    panel(2, 8, 5, 8, 1, 3);
    panel(5, 2, 3, 0, 1, 9);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(room, 0.03).texture;
    pmrem.dispose();
    return env;
  }

  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
}
