import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const ss = (p, a, b) => smoothstep(p, a, b);
const YELLOW = '#f3e900', INK = '#1b1e1e', IVORY = '#f4eddb';

// Every scene is a function of p (0-1 through the story), so scrolling back plays it in reverse.
const CAPS = [[-1, .075], [.17, .29], [.36, .49], [.545, .655], [.70, .81], [.92, 2]];
const STILLS = [0, .25, .44, .60, .765, 1];

const story = document.getElementById('story');
const stage = story.querySelector('.story__stage');
const canvas = story.querySelector('canvas');
const caps = [...story.querySelectorAll('.cap')];
const tags = [...document.querySelectorAll('#tags li')];
const hourEl = document.getElementById('hour');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const scrollP = () => clamp((scrollY - story.offsetTop) / (story.offsetHeight - stage.offsetHeight), 0, 1);
const targetP = () => {
  const p = scrollP();
  if (!reduced.matches) return p;
  return STILLS[clamp(Math.round(p * 5), 0, 5)];
};

function showCaptions(p) {
  caps.forEach((el, i) => {
    const [a, b] = CAPS[i];
    const o = Math.min(ss(p, a, a + .025), 1 - ss(p, b - .025, b));
    el.style.opacity = o;
    el.style.visibility = o > .01 ? 'visible' : 'hidden';
  });
  stage.style.setProperty('--shade', 1 - ss(p, .06, .1));
  hourEl.textContent = Math.round(ss(p, .35, .5) * 16);
}

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a);

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/* ---------- pouch ---------- */
const PW = 1.3, PH = 2.1;
const FLAVOURS = {
  original: { name: 'Original', bg: '#f7101a', uses: [['Stir through', 'Spag Bol'], ['Spoon over', 'Meatballs'], ['Squeeze on a', 'Bacon Roll']] },
  garlic: { name: 'Garlic', bg: '#4fcb00', uses: [['Layer into', 'Lasagne'], ['Swirl over a', 'Pizza Base'], ['Spread on', 'Bruschetta']] },
  chilli: { name: 'Chilli', bg: '#f30f70', uses: [['Mix through', 'Chilli'], ['Spice up a', 'Shakshuka'], ['Pour over', 'Nachos']] },
};
const SHAPES = {
  original: 'M590 1010C560 950 610 915 672 938C715 915 800 905 838 965C872 1030 820 1130 720 1138C640 1140 600 1080 590 1010ZM672 940C650 925 640 925 632 930C640 912 655 912 664 916C660 900 664 890 676 880C680 895 682 905 682 914C694 902 706 900 716 904C708 914 698 920 690 922C696 934 694 942 688 950Z',
  garlic: 'M668 870C684 858 696 880 704 905C710 930 716 945 760 955C830 965 868 1010 858 1055C850 1085 812 1092 795 1078C780 1108 735 1108 722 1090C700 1120 650 1115 640 1092C605 1100 575 1070 580 1030C586 985 640 960 676 945C684 925 672 900 668 870Z',
  chilli: 'M770 905C800 900 838 925 836 970C830 1050 760 1105 670 1100C610 1096 570 1070 540 1035C610 1048 665 1035 700 995C726 962 738 925 770 905ZM784 900C776 892 790 885 802 888C818 885 812 862 818 850C828 842 836 850 834 862C834 880 840 895 848 910C836 912 826 906 818 902C808 908 796 910 784 900Z',
};
function label(key, logo, badge) {
  const f = FLAVOURS[key];
  return makeCanvas(1024, 1654, (g, w, h) => {
    g.fillStyle = f.bg; g.fillRect(0, 0, w, h);
    const G = '"ITC Garamond", "EB Garamond", serif';
    g.fillStyle = '#161616';
    g.save(); g.transform(1, 0, -.18, 1, 34, 0); g.font = `50px ${G}`;
    ['Smoked with peat, not wood.', 'For a distinctively deeper,', 'richer taste, naturally.'].forEach((t, i) => g.fillText(t, 92, 190 + i * 54));
    g.restore();
    g.fill(new Path2D(SHAPES[key]));
    g.fillStyle = YELLOW;
    g.font = `100px ${G}`;
    g.font = `${100 * 700 / g.measureText('SMOKED').width}px ${G}`;
    ['PEAT', 'SMOKED', 'TOMATO', 'SAUCE'].forEach((t, i) => g.fillText(t, 88, 545 + i * 178));
    g.fillStyle = f.bg; g.textAlign = 'center'; g.font = `72px ${G}`;
    g.fillText(f.name, { original: 722, garlic: 716, chilli: 725 }[key], { original: 1052, garlic: 1048, chilli: 1066 }[key]);
    g.save(); g.translate(925, 95); g.rotate(Math.PI / 2); g.drawImage(logo, 0, 0, 500, 104); g.restore();
    if (badge) g.drawImage(badge, 560, 335, 175, 175);
    g.fillStyle = '#161616'; g.textAlign = 'left'; g.font = `42px ${G}`;
    g.fillText('Not just a pasta sauce…', 92, 1205);
    g.fillStyle = YELLOW; g.textAlign = 'center'; g.font = `46px ${G}`;
    f.uses.forEach((u, i) => { const x = 205 + i * 300; g.fillText(u[0], x, 1282); g.fillText(u[1], x, 1330); });
    g.fillRect(352, 1240, 2, 100); g.fillRect(655, 1240, 2, 100);
    g.fillStyle = '#161616'; g.font = `42px ${G}`;
    g.fillText('Creators of The Peatland Restoration Foundation', 512, 1420);
    g.font = `34px ${G}`; g.fillText('Working together to fund the restoration of more peatlands', 512, 1462);
    g.fillText('305g', 850, 1560);
  });
}
const sealBump = () => tex(makeCanvas(512, 827, (g, w, h) => {
  g.fillStyle = '#888'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 6) for (let x = (y / 6 % 2) * 4; x < w; x += 8) {
    if (x > 28 && x < w - 34 && y > 28 && y < h - 70) continue;
    g.fillStyle = '#ddd'; g.fillRect(x, y, 5, 3);
  }
}), false);

const NX = 36, NY = 56;
function shapePouch(geo, side, fill, open) {
  const pos = geo.attributes.position;
  const R = .13, half = PW / 2;
  let k = 0;
  for (let j = 0; j <= NY; j++) {
    const v = j / NY, y = v * PH;
    const dy = Math.min(y, PH - y);
    const hw = dy < R ? half - R + Math.sqrt(R * R - (R - dy) ** 2) : half;
    const up = 1 - ss(v, .45, .95);
    const vp = (.62 + .38 * ss(v, 0, .3)) * up;
    for (let i = 0; i <= NX; i++) {
      const u = (i / NX) * 2 - 1, x = u * hw;
      const inner = clamp(1 - (Math.abs(x) / (half - .06)) ** 2, 0, 1);
      const belly = .36 * vp * inner ** .75 * lerp(.25, 1, fill);
      const mouth = open * .3 * inner ** .6 * ss(v, .5, 1);
      const wrinkle = .008 * Math.sin(v * 23 + u * 4) * inner * up;
      pos.setXYZ(k++, x, y, side * (.008 + belly + mouth + wrinkle));
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}
function makePouch(labelTex, bump, colour) {
  const g = new THREE.Group();
  const mk = (map, side) => {
    const geo = new THREE.PlaneGeometry(PW, PH, NX, NY);
    // PlaneGeometry rows run top to bottom, the pouch is built bottom to top
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    const idx = geo.index;
    if (side > 0) for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 1)); idx.setX(i + 1, a); }
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      map, color: map ? '#fff' : colour, bumpMap: bump, bumpScale: .5, roughness: .5, clearcoat: .25, clearcoatRoughness: .28, envMapIntensity: .8, side: THREE.DoubleSide,
    }));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return geo;
  };
  const front = mk(labelTex, 1), back = mk(null, -1);
  let last = '';
  g.userData.shape = (fill, open) => {
    const key = fill.toFixed(3) + open.toFixed(3);
    if (key === last) return;
    last = key;
    shapePouch(front, 1, fill, open); shapePouch(back, -1, fill, open);
  };
  g.userData.shape(1, 0);
  return g;
}

/* ---------- textures ---------- */
const skyTex = () => tex(makeCanvas(1024, 512, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#6fa6cc'); s.addColorStop(.6, '#a9cbe0'); s.addColorStop(1, '#dfe8e6');
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.filter = 'blur(14px)';
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(255,255,255,${rr(.05, .2)})`;
    g.beginPath(); g.ellipse(rr(0, w), rr(h * .1, h * .9), rr(70, 240), rr(5, 20), rr(-.08, .02), 0, 7); g.fill();
  }
}));
const earthTex = () => tex(makeCanvas(2048, 1536, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  [[0, '#6b5a2c'], [.05, '#4f3a20'], [.2, '#5b3d24'], [.33, '#3d2718'], [.5, '#2a1a12'], [1, '#140d0a']].forEach(([a, c]) => s.addColorStop(a, c));
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { // strata
    const y = rr(.08, .98) * h;
    g.strokeStyle = `rgba(${rnd() > .5 ? '150,105,65' : '0,0,0'},${rr(.1, .28)})`; g.lineWidth = rr(3, 26);
    g.beginPath(); g.moveTo(0, y);
    const f = rr(2, 5), q = rr(0, 6);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * f * 6 + q) * 16 + rr(-4, 4));
    g.stroke();
  }
  for (let i = 0; i < 60000; i++) { g.fillStyle = rnd() > .55 ? `rgba(165,120,78,${rr(.04, .3)})` : `rgba(0,0,0,${rr(.1, .4)})`; g.fillRect(rnd() * w, rnd() * h, rr(1, 5), rr(1, 2.4)); }
  for (let i = 0; i < 260; i++) { // roots
    let x = rnd() * w, y = rnd() ** 2 * h * .5, a = rr(1.1, 2.0);
    g.strokeStyle = `rgba(${rnd() > .5 ? '176,136,88' : '96,66,42'},${rr(.15, .5)})`; g.lineCap = 'round';
    let lw = rr(.8, 2.6);
    for (let k = 0; k < 26; k++) {
      a = clamp(a + rr(-.3, .3), .5, 2.6); g.lineWidth = lw; lw *= .95;
      g.beginPath(); g.moveTo(x, y); x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); g.stroke();
    }
  }
}));
const peatTex = () => tex(makeCanvas(512, 256, (g, w, h) => {
  g.fillStyle = '#4a3022'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7000; i++) { g.fillStyle = rnd() > .5 ? `rgba(150,105,70,${rr(.05, .4)})` : `rgba(8,4,2,${rr(.1, .5)})`; g.fillRect(rnd() * w, rnd() * h, rr(2, 26), rr(1, 3)); }
}));
const brickTex = () => tex(makeCanvas(1024, 1024, (g, w, h) => {
  g.fillStyle = '#17110e'; g.fillRect(0, 0, w, h);
  for (let y = 0, r = 0; y < h; y += 64, r++) for (let x = -(r % 2) * 80; x < w; x += 160) {
    const l = rr(15, 25); g.fillStyle = `hsl(${rr(12, 24)} ${rr(18, 32)}% ${l}%)`; g.fillRect(x + 4, y + 4, 152, 56);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${rr(.05, .3)})`; g.fillRect(x + rr(4, 150), y + rr(4, 56), rr(2, 12), rr(1, 4)); }
  }
}));
const puffTex = () => tex(makeCanvas(256, 256, (g, w) => {
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 7, d = rnd() ** .7 * 74, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = rr(18, 50);
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(255,255,255,.17)'); s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s; g.fillRect(0, 0, w, w);
  }
}));
const clockTex = () => tex(makeCanvas(512, 512, g => {
  g.fillStyle = IVORY; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill();
  g.translate(256, 256); g.fillStyle = INK; g.font = '78px "ITC Garamond", "EB Garamond", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(i, Math.sin(a) * 194, -Math.cos(a) * 194 + 6); }
}));

/* ---------- build ---------- */
async function start() {
  const small = innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NoToneMapping;

  const [logoSvg, badge] = await Promise.all([
    fetch('assets/img/peatd_logo.svg').then(r => r.text()), loadImg('assets/img/great-taste-badge.webp'),
    document.fonts.load('80px "ITC Garamond"').catch(() => document.fonts.load('80px "EB Garamond"')).catch(() => {}) /* a missing font must not stop the 3D */,
  ]);
  const logo = await loadImg('data:image/svg+xml,' + encodeURIComponent(logoSvg.replaceAll('#191E1E', YELLOW)));

  const scene = new THREE.Scene();
  const bg = scene.background = new THREE.Color();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  pmrem.dispose();
  const cam = new THREE.PerspectiveCamera(35, 1, .1, 120);

  const sun = new THREE.DirectionalLight('#fff3dc', 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  const ember = new THREE.PointLight('#ff6a1c', 0, 14, 1.6);
  scene.add(ember);

  const M = (o) => new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .5, ...o });
  const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const sets = Array.from({ length: 5 }, () => { const g = new THREE.Group(); scene.add(g); return g; });
  const [hill, smokehouse, seasoning, kitchen, finale] = sets;

  const bump = sealBump();
  const wraps = Object.fromEntries(Object.keys(FLAVOURS).map(k => [k, tex(label(k, logo, k === 'chilli' && badge))]));
  const pouch = k => makePouch(wraps[k], bump, FLAVOURS[k].bg);

  /* 1. hill */
  const sky = mesh(new THREE.PlaneGeometry(90, 45), new THREE.MeshBasicMaterial({ map: skyTex(), toneMapped: false }), hill, 0, 9, -26);
  sky.castShadow = sky.receiveShadow = false;
  const groundY = (x, z) => .16 * Math.sin(x * .7 + 1) + .1 * Math.sin(x * 1.9 + z) - .02 * z * z * (z < 0 ? .5 : 0) - .012 * x * x;
  const EDGE = 2.6;
  const top = new THREE.PlaneGeometry(26, 14, 80, 40); top.rotateX(-Math.PI / 2); top.translate(0, 0, EDGE - 7);
  for (let i = 0, a = top.attributes.position; i < a.count; i++) a.setY(i, groundY(a.getX(i), a.getZ(i)));
  top.computeVertexNormals();
  mesh(top, M({ color: '#6d5a30' }), hill);
  const soil = earthTex(); soil.wrapS = THREE.MirroredRepeatWrapping; soil.repeat.x = 2;
  const wall = new THREE.PlaneGeometry(26, 15, 80, 1);
  for (let i = 0, a = wall.attributes.position; i < a.count; i++) a.setY(i, a.getY(i) > 0 ? groundY(a.getX(i), EDGE) : -20);
  mesh(wall, M({ map: soil, roughness: 1, envMapIntensity: .8 }), hill, 0, 0, EDGE).castShadow = false;

  const blade = new THREE.PlaneGeometry(.035, 1, 1, 4); blade.translate(0, .5, 0);
  for (let i = 0, a = blade.attributes.position; i < a.count; i++) { const y = a.getY(i); a.setX(i, a.getX(i) * (1 - y * .92)); a.setZ(i, y * y * .3); }
  blade.computeVertexNormals();
  const time = { value: 0 };
  const grassMat = M({ color: '#fff', side: THREE.DoubleSide, roughness: 1 });
  grassMat.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz; transformed.x += sin(uT * 1.6 + ip.x * 1.3 + ip.z) * .16 * position.y * position.y;`);
  };
  const N = small ? 5000 : 13000;
  const grass = new THREE.InstancedMesh(blade, grassMat, N);
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const front = i < N * .25;
    const x = rr(-9, 9), z = front ? rr(EDGE - .35, EDGE + .03) : EDGE - rnd() ** 1.4 * 10;
    d.position.set(x, groundY(x, z) - .03, z);
    d.rotation.set(rr(-.3, .3), rr(0, 6.3), rr(-.35, .35));
    d.scale.set(1, rr(.18, .62), 1);
    d.updateMatrix(); grass.setMatrixAt(i, d.matrix);
    grass.setColorAt(i, c.setHSL(rr(.1, .15), rr(.34, .52), rr(.13, .4)));
  }
  grass.receiveShadow = true; grass.frustumCulled = false; hill.add(grass);
  const heroes = [['original', -1.75, .1, .16], ['garlic', 0, -.35, -.05], ['chilli', 1.75, .15, -.2]].map(([k, x, z, ry]) => {
    const p = pouch(k); p.position.set(x, groundY(x, z) + .04, z); p.rotation.set(-.05, ry, ry * -.12); hill.add(p); return p;
  });

  /* 2 and 3. peat bricks: cut from the wall, then stacked in the smokehouse. One set of bricks makes both moves. */
  const HY = -30;
  const peatMap = peatTex();
  const brickGeo = new THREE.BoxGeometry(1.05, .34, .36, 14, 5, 5);
  for (let i = 0, a = brickGeo.attributes.position; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = Math.sin(x * 19 + y * 31) * Math.sin(z * 27 + x * 11) * .022;
    a.setXYZ(i, x * (1 + n) + n * .4, y * (1 + n * 3) + n * .5, z * (1 + n * 3));
  }
  brickGeo.computeVertexNormals();
  const peatMat = M({ map: peatMap, roughness: 1, emissive: '#ff4a0a', emissiveMap: peatMap, emissiveIntensity: 0 });
  const bricks = [];
  for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) {
    const from = new THREE.Vector3(-2.1 + q * 1.4 + (r % 2) * .35, -6.1 - r * .72, EDGE - .12);
    const slot = mesh(new THREE.PlaneGeometry(1.09, .38), new THREE.MeshBasicMaterial({ color: '#070403' }), hill, from.x, from.y, EDGE + .012);
    slot.castShadow = false;
    const b = mesh(brickGeo, peatMat, scene);
    const i = bricks.length, lay = Math.floor(i / 4), n = i % 4;
    const to = new THREE.Vector3(0, HY + .18 + lay * .35, 0), rotY = lay % 2 ? Math.PI / 2 : 0;
    if (lay % 2) to.x = -.6 + n * .4; else to.z = -.6 + n * .4;
    bricks.push({ b, from, to, rotY: rotY + rr(-.12, .12), spin: rr(-1, 1), lag: rnd() * .03 });
  }

  /* 3. smokehouse */
  const brickMap = brickTex(); brickMap.wrapS = brickMap.wrapT = THREE.RepeatWrapping; brickMap.repeat.set(3, 2);
  const wallMat = M({ map: brickMap, roughness: 1, transparent: true });
  mesh(new THREE.PlaneGeometry(18, 12), wallMat, smokehouse, 0, HY + 5, -3.4);
  const floor = mesh(new THREE.PlaneGeometry(18, 24), M({ color: '#2a211c', roughness: 1 }), smokehouse, 0, HY, 7.5); floor.rotation.x = -Math.PI / 2;
  const clock = new THREE.Group(); clock.position.set(small ? .75 : 1.7, HY + 3.2, -3.25); smokehouse.add(clock);
  const rim = mesh(new THREE.TorusGeometry(.78, .07, 12, 60), M({ color: '#0f0f0f', metalness: .6, roughness: .4 }), clock); rim.castShadow = true;
  mesh(new THREE.CircleGeometry(.76, 60), M({ map: clockTex(), roughness: .6 }), clock, 0, 0, .01);
  const hand = (w, l, z) => { const g = new THREE.BoxGeometry(w, l, .02); g.translate(0, l / 2 - .06, 0); return mesh(g, M({ color: INK }), clock, 0, 0, z); };
  const hourHand = hand(.055, .42, .05), minHand = hand(.035, .62, .08);

  const puff = puffTex();
  const smoke = Array.from({ length: small ? 34 : 80 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, rotation: rnd() * 6 }));
    s.userData = { o: rnd(), x: rr(-1, 1), z: rr(-1, 1), s: rr(.7, 1.5), r: rr(-.3, .3) };
    scene.add(s); return s;
  });

  /* 4. seasonings */
  const SY = HY + 8.5;
  const cluster = (geo, n, spread, size, from, to, mat = {}) => {
    const m = new THREE.InstancedMesh(geo, M({ color: from, ...mat }), n);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(rnd() ** .5 * spread);
      d.position.copy(v); d.rotation.set(rr(0, 6), rr(0, 6), rr(0, 6)); d.scale.setScalar(size * rr(.55, 1.3)); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.castShadow = true; m.frustumCulled = false; seasoning.add(m);
    m.userData = { from: new THREE.Color(from), to: new THREE.Color(to) };
    return m;
  };
  const curve = new THREE.CatmullRomCurve3([[-.5, .12, 0], [-.2, -.03, 0], [.15, -.04, .02], [.5, .1, 0]].map(v => new THREE.Vector3(...v)));
  const chilliGeo = new THREE.TubeGeometry(curve, 26, .1, 12);
  for (let i = 0, a = chilliGeo.attributes.position; i < a.count; i++) { // taper to a point
    const t = Math.floor(i / 13) / 26, pt = curve.getPointAt(t), k = Math.min(1, (t / .07) ** .5) * Math.max(.02, Math.sin(Math.PI * Math.min(1, t * .55 + .42)) ** .8);
    a.setXYZ(i, pt.x + (a.getX(i) - pt.x) * k, pt.y + (a.getY(i) - pt.y) * k, pt.z + (a.getZ(i) - pt.z) * k);
  }
  chilliGeo.computeVertexNormals();
  const spices = [
    cluster(new THREE.BoxGeometry(1, 1, 1), 150, .62, .075, '#ffffff', '#c9ab86', { roughness: .25 }),
    cluster(new THREE.IcosahedronGeometry(1, 1), 120, .6, .055, '#4a4038', '#15110f', { flatShading: true }),
    cluster(chilliGeo, 9, .5, .8, '#e8230f', '#6e130a', { roughness: .25 }),
    cluster(new THREE.IcosahedronGeometry(1, 0), 520, .6, .026, '#ff4a26', '#96280f', { flatShading: true }),
    cluster(new THREE.SphereGeometry(1, 24, 16), 15, .55, .13, '#ffd23a', '#c27a12', { roughness: .05, envMapIntensity: 1.4 }),
  ];

  /* 5. pot */
  const KY = -52;
  const iron = M({ color: '#202323', roughness: .45, metalness: .35, side: THREE.DoubleSide, envMapIntensity: .9 });
  const pts = [[0, 0], [1.35, 0], [1.55, .1], [1.66, .4], [1.7, 1.45], [1.78, 1.5], [1.78, 1.58], [1.64, 1.58], [1.6, 1.4], [1.55, .4], [0, .2]].map(a => new THREE.Vector2(...a));
  mesh(new THREE.LatheGeometry(pts, 80), iron, kitchen, 0, KY, 0);
  for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.3, .075, 12, 30, Math.PI), iron, kitchen, s * 1.7, KY + 1.25, 0); h.rotation.set(Math.PI / 2, 0, -s * Math.PI / 2); }
  const table = mesh(new THREE.CircleGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .22 }), kitchen, 0, KY, 0); table.rotation.x = -Math.PI / 2; table.castShadow = false;
  const swirlU = { uT: time, uP: { value: 0 }, uMix: { value: 0 } };
  const sauce = mesh(new THREE.CircleGeometry(1.62, 80), new THREE.ShaderMaterial({
    uniforms: swirlU,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uP, uMix;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float field(vec2 p){ float r = length(p), a = 3.2 * (1.7 - r) + uP + uT * .25; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
        return n(p * vec2(2., 5.)) * .6 + n(p * vec2(6., 13.)) * .28 + n(p * 22.) * .12; }
      void main(){
        float f = field(vP), e = .012;
        vec2 g = vec2(field(vP + vec2(e, 0.)) - f, field(vP + vec2(0., e)) - f) / e;
        vec3 deep = vec3(.42, .02, .008), red = vec3(.80, .075, .02), pale = vec3(.95, .33, .09);
        vec3 col = mix(deep, red, smoothstep(.2, .62, f));
        col = mix(col, pale, smoothstep(.56, .8, f) * (1. - uMix));
        vec3 N = normalize(vec3(-g * .16, 1.));
        col += pow(max(dot(N, normalize(vec3(.35, .45, 1.))), 0.), 60.) * .3;
        col *= 1. - .45 * smoothstep(1.3, 1.62, length(vP));
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  }), kitchen, 0, KY + 1.12, 0); sauce.rotation.x = -Math.PI / 2; sauce.castShadow = false;

  const tomGeo = new THREE.SphereGeometry(.44, 40, 28);
  for (let i = 0, a = tomGeo.attributes.position; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), an = Math.atan2(z, x), r = Math.hypot(x, z) / .44;
    const lobe = 1 + .035 * Math.cos(an * 5) * r;
    a.setXYZ(i, x * lobe, y * .84 - (y > 0 ? .1 * Math.exp(-r * r * 9) : 0), z * lobe);
  }
  tomGeo.computeVertexNormals();
  const tomMat = new THREE.MeshPhysicalMaterial({ color: '#e3200d', roughness: .24, clearcoat: .6, clearcoatRoughness: .15, envMapIntensity: .8 });
  const leafGeo = new THREE.ConeGeometry(.05, .34, 5); leafGeo.scale(1, 1, .35); leafGeo.translate(0, .17, 0);
  const leafMat = M({ color: '#3d7a22' });
  const tomatoes = Array.from({ length: small ? 9 : 14 }, (_, i) => {
    const t = new THREE.Group(); mesh(tomGeo, tomMat, t);
    for (let k = 0; k < 5; k++) { const l = mesh(leafGeo, leafMat, t, 0, .28, 0); l.rotation.set(0, k * 1.257, 1.35, 'YXZ'); }
    mesh(new THREE.CylinderGeometry(.025, .035, .2, 7), leafMat, t, 0, .36, 0);
    const a = i * 2.4, r = Math.sqrt(rnd()) * .95;
    t.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, lag: i / 14, rx: rr(-4, 4), rz: rr(-4, 4) };
    t.scale.setScalar(rr(.8, 1.05)); kitchen.add(t); return t;
  });
  [[-2.5, .9, .4], [2.45, 1.05, -.3], [2.95, .2, .5]].forEach(([x, z, r]) => { const t = tomatoes[0].clone(); t.userData = {}; t.scale.setScalar(1); t.position.set(x, KY + .36, z); t.rotation.set(r, r * 5, r * .6); kitchen.add(t); });

  /* 6. filling and finale */
  const FY = -80;
  const deck = mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ color: YELLOW, toneMapped: false }), finale, 0, FY - .002, 15); deck.rotation.x = -Math.PI / 2; deck.castShadow = false;
  const shade = mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: .16 }), finale, 0, FY, 15); shade.rotation.x = -Math.PI / 2; shade.castShadow = false;
  const star = pouch('original'), left = pouch('garlic'), right = pouch('chilli');
  finale.add(star, left, right);
  const streamGeo = new THREE.CylinderGeometry(.13, .085, 5, 24, 50, true); streamGeo.translate(0, 2.5, 0);
  const stream = mesh(streamGeo, new THREE.MeshPhysicalMaterial({ color: '#c8190a', roughness: .16, clearcoat: .8, envMapIntensity: .8 }), finale);
  const streamBase = streamGeo.attributes.position.array.slice();

  /* sauce curtain that covers the cut from the pot to the pouch */
  const wipeU = { uA: { value: 0 }, uB: { value: 0 } };
  const wipe = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: wipeU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uA, uB;
      float w(float x, float s){ return sin(x * 9. + s) * .05 + sin(x * 21. + s * 2.) * .025 + sin(x * 4. + s * 3.) * .06; }
      void main(){
        float lo = 1.15 - uA * 1.3 + w(vUv.x, 1.) * (1. - uA * .2), hi = 1.15 - uB * 1.3 + w(vUv.x, 4.);
        float in1 = smoothstep(lo - .003, lo + .003, vUv.y), in2 = 1. - smoothstep(hi - .003, hi + .003, vUv.y);
        float edge = smoothstep(.06, 0., vUv.y - lo) + smoothstep(.05, 0., hi - vUv.y) * .5;
        gl_FragColor = vec4(mix(vec3(.46, .018, .006), vec3(.2, .006, .002), edge * .6), in1 * in2);
        #include <colorspace_fragment>
      }`,
  }));
  wipe.frustumCulled = false; wipe.renderOrder = 99; scene.add(wipe);

  /* ---------- camera ---------- p, position, look-at, how far the subject moves off centre */
  const KEYS = [
    [0, [0, 1.5, 8.6], [0, 1.42, 0], 1],
    [.05, [0, 1.45, 8.3], [0, 1.36, 0], 1],
    [.15, [0, -3.2, 9], [0, -3.8, 2], .6],
    [.22, [0, -6.6, 9], [0, -6.8, 2], 1],
    [.29, [0, -6.9, 8.4], [0, -6.9, 2], 1],
    [.36, [0, HY + 2.4, 9], [0, HY + 1.7, 0], 1],
    [.48, [0, HY + 2.3, 7.8], [0, HY + 1.8, 0], 1],
    [.55, [0, SY, 9.4], [0, SY - .35, 0], 0],
    [.65, [0, SY - .1, 8.8], [0, SY - .35, 0], 0],
    [.71, [0, KY + 4.2, 9.6], [0, KY + 1.3, 0], 1],
    [.77, [0, KY + 5.6, 7.4], [0, KY + 1.1, 0], .9],
    [.83, [0, KY + 5.4, .6], [0, KY + 1.1, 0], 0],
    [.8301, [0, FY + 2.2, 7.6], [0, FY + 1.7, 0], .9],
    [.90, [0, FY + 1.6, 7.2], [0, FY + 1.15, 0], .9],
    [1, [0, FY + 1.35, 8.6], [0, FY + 1.05, 0], 1],
  ];
  const at = new THREE.Vector3();
  let W = 1, H = 1;
  function placeCamera(p) {
    let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
    const [a, b] = [KEYS[i], KEYS[i + 1]], t = ss(p, a[0], b[0]);
    const v = (k, n) => lerp(a[k][n], b[k][n], t), off = lerp(a[3], b[3], t), tall = W / H < 1;
    at.set(v(2, 0), v(2, 1), v(2, 2));
    cam.position.set(v(1, 0), v(1, 1), v(1, 2)).sub(at);
    cam.position.multiplyScalar(tall ? lerp(1.15, 1.55, off) : clamp(1.62 / (W / H), 1, 1.35)).add(at);
    cam.lookAt(at);
    const dx = tall ? 0 : -W * .19 * off, dy = tall ? H * .13 * off : 0;
    cam.setViewOffset(W, H, dx, dy, W, H);
  }

  const BG = [[0, '#9cc3dc'], [.12, '#5b3d24'], [.2, '#24170f'], [.32, '#120c09'], [.5, '#1a1512'], [.64, '#241c17'], [.69, YELLOW], [.829, YELLOW], [.8301, IVORY], [1, IVORY]].map(([p, h]) => [p, new THREE.Color(h)]);
  const v3 = new THREE.Vector3();

  function draw(p, t) {
    time.value = t;
    placeCamera(p);
    let i = 0; while (i < BG.length - 2 && p > BG[i + 1][0]) i++;
    bg.lerpColors(BG[i][1], BG[i + 1][1], ss(p, BG[i][0], BG[i + 1][0]));

    hill.visible = p < .37; sky.visible = p < .17; smokehouse.visible = p > .28 && p < .55; wallMat.opacity = 1 - ss(p, .495, .54); seasoning.visible = p > .47 && p < .79;
    kitchen.visible = p > .62 && p <= .83; finale.visible = p > .83;
    const dark = ss(p, .1, .3) * (1 - ss(p, .64, .7));
    sun.intensity = lerp(1.9, 1.1, dark); scene.environmentIntensity = lerp(.62, .45, dark);
    const cy = p < .33 ? lerp(1, -7, ss(p, .06, .22)) : p < .52 ? HY + 1.5 : p < .66 ? SY : p <= .83 ? KY + 1 : FY + 1;
    sun.target.position.set(0, cy, 0); sun.position.set(-4, cy + 8, 9);

    // 1
    const tall = W / H < 1;
    heroes.forEach((h, k) => { h.position.x = (k - 1) * (tall ? 1.02 : 1.75); if (k !== 1) h.position.z = tall ? -.9 : .1; h.rotation.y = [.16, -.05, -.2][k] + Math.sin(t * .5 + k * 2) * .025; });

    // 2 -> 3
    const hot = ss(p, .37, .45) * (1 - ss(p, .52, .58));
    bricks.forEach(({ b, from, to, rotY, spin, lag }) => {
      const out = ss(p, .17 + lag, .23 + lag), go = ss(p, .28 + lag, .37 + lag);
      v3.copy(from); v3.z += out * (1 + lag * 12); v3.y += out * .12 + Math.sin(t * .8 + spin * 9) * .03 * out * (1 - go);
      b.position.lerpVectors(v3, to, go); b.position.z += Math.sin(go * Math.PI) * 1.5;
      b.rotation.set(out * (1 - go) * spin * .35, lerp(spin * .3 * out, rotY, go), go * (1 - go) * spin * 5);
      b.visible = p < .58;
    });
    peatMat.emissiveIntensity = hot * (1.7 + Math.sin(t * 3.1) * .3 + Math.sin(t * 7.3) * .2);
    ember.intensity = hot * (60 + Math.sin(t * 5) * 4 + Math.sin(t * 11) * 3); ember.position.set(0, HY + 1.2, 1.3);

    // 3 smoke and clock
    const hrs = ss(p, .35, .5) * 16;
    hourHand.rotation.z = -hrs / 12 * Math.PI * 2; minHand.rotation.z = -hrs * Math.PI * 2;
    const dens = ss(p, .37, .45) * (1 - ss(p, .62, .69)), lift = ss(p, .49, .56);
    smoke.forEach(s => {
      const u = s.userData, life = (u.o + t * .035 + p * 3) % 1, wide = lerp(.35 + life * 2.6, 5, lift);
      s.position.set(u.x * wide + Math.sin(t * .3 + u.o * 9) * .2, lerp(HY + 1 + life * 5, SY - 4 + life * 8, lift), lerp(u.z * .8, -1.6 + u.z * 1.5, lift));
      s.scale.setScalar(u.s * lerp(1 + life * 2.8, 4, lift));
      s.material.opacity = dens * Math.sin(life * Math.PI) * lerp(.62, .4, lift);
      s.material.color.setRGB(1, lerp(.8, .93, Math.max(life, lift)), lerp(.62, .86, Math.max(life, lift)));
      s.material.rotation = u.r * t * .3 + u.o * 6; s.visible = dens > .01;
    });

    // 4 seasonings drift in, darken, then drop into the pot
    const tint = ss(p, .56, .645), drop = ss(p, .645, .755);
    spices.forEach((m, k) => {
      const enter = ss(p, .5 + k * .008, .56 + k * .008), fall = clamp(drop * 1.5 - k * .1, 0, 1);
      const x = tall ? [-.85, .85, 0, -.85, .85][k] : (k - 2) * 1.75, y = tall ? [1.75, 1.75, .35, -1, -1][k] : [.25, -.15, .3, -.1, .2][k];
      m.position.set(x * (1 - ss(fall, 0, .8)), lerp(SY + .25 + y - (1 - enter) * 4 + Math.sin(t * .7 + k) * .06, KY + .9, fall ** 1.6), 0);
      m.rotation.set(p * 9 + k, t * .12 + p * 16 + k, 0);
      m.scale.setScalar((tall ? .8 : 1) * enter * (1 - ss(fall, .93, 1)));
      m.material.color.lerpColors(m.userData.from, m.userData.to, tint);
      m.visible = enter > .01 && fall < 1;
      const show = ss(p, .555 + k * .006, .58 + k * .006) * (1 - ss(p, .635, .655));
      v3.copy(m.position); v3.y -= tall ? .72 : 1; v3.project(cam);
      tags[k].style.opacity = show;
      tags[k].style.transform = `translate(${(v3.x * .5 + .5) * W}px,${(-v3.y * .5 + .5) * H}px) translate(-50%,0)`;
    });

    // 5 tomatoes tumble in and the sauce comes together
    tomatoes.forEach(o => {
      const u = o.userData, f = clamp((p - .665 - u.lag * .065) / .05, 0, 1), sink = ss(p, .725 + u.lag * .02, .79);
      o.position.set(u.x, lerp(KY + 8.5, KY + 1.2, f * f) - sink * .75 + (f === 1 ? Math.sin(t + u.x * 5) * .02 : 0), u.z);
      o.rotation.set(u.rx * (1 - f) + u.x, sink * 2, u.rz * (1 - f));
      o.visible = f > 0 && sink < 1;
    });
    swirlU.uP.value = p * 38; swirlU.uMix.value = ss(p, .75, .82);

    // cut
    wipeU.uA.value = ss(p, .795, .829); wipeU.uB.value = ss(p, .831, .865); wipe.visible = p > .79 && p < .87;

    // 6 fill, seal, turn, then the other two land
    if (finale.visible) {
      const fill = ss(p, .85, .9), open = 1 - ss(p, .9, .925), turn = ss(p, .915, .96);
      star.userData.shape(fill, open);
      star.position.set(0, FY + Math.sin(turn * Math.PI) * .35, .35);
      star.rotation.y = -.35 + turn * (Math.PI * 2 + .3);
      const end = 1 - ss(p, .892, .905), begin = ss(p, .835, .855);
      stream.visible = end > .01 && begin > .01;
      stream.position.set(0, FY + lerp(5, 1.1, begin), .35); stream.scale.set(end, 1, end);
      const a = streamGeo.attributes.position;
      for (let k = 0; k < a.count; k++) { const y = streamBase[k * 3 + 1], w = 1 + .14 * Math.sin(y * 5 + t * 6 + p * 160); a.setX(k, streamBase[k * 3] * w); a.setZ(k, streamBase[k * 3 + 2] * w); }
      a.needsUpdate = true;
      [[left, -1, .945], [right, 1, .955]].forEach(([o, s, st]) => {
        const f = clamp((p - st) / .035, 0, 1), b = 1 - (1 - f) ** 3;
        o.position.set(s * (tall ? .95 : 1.42), FY + (1 - b) * 5, tall ? -.6 : -.25); o.rotation.set(0, -s * .28, s * (1 - b) * .5); o.visible = f > 0;
      });
    }
    renderer.render(scene, cam);
  }

  /* ---------- loop ---------- */
  let cur = targetP(), dirty = true, near = true, prev = 0, clockT = 0, slow = 0;
  let ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.75);
  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix(); dirty = true;
  }
  new ResizeObserver(resize).observe(stage); resize();
  new IntersectionObserver(e => { near = e[0].isIntersecting; }).observe(story);
  reduced.addEventListener('change', () => { dirty = true; });

  renderer.setAnimationLoop(now => {
    const dt = Math.min((now - prev) / 1000, .25); prev = now;
    if (!near) { slow = 0; return; }
    // below ~35 fps for a while: draw fewer pixels
    slow = dt > .028 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 45 && ratio > .75) { ratio = Math.max(.75, ratio * .8); slow = 0; resize(); }
    const want = targetP();
    if (reduced.matches) {
      if (want === cur && !dirty) return;
      cur = want; clockT = 4;
    } else {
      clockT += dt;
      cur += (want - cur) * (1 - Math.exp(-dt * 7));
      if (Math.abs(want - cur) < .00005) cur = want;
    }
    dirty = false;
    showCaptions(cur); draw(cur, clockT);
  });
}

start().catch(err => {
  console.error('3D story unavailable, showing the photo version.', err);
  document.documentElement.classList.add('no-3d');
  const plain = () => showCaptions(targetP());
  addEventListener('scroll', plain, { passive: true }); plain();
});
