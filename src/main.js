import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const app = document.getElementById('app');

// ---------- 硬件 / 软件 WebGL 探测（仅用于调节渲染开销） ----------
const isSoftwareGl = (() => {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

// ---------- 渲染器与工作区环境反射 ----------
const renderer = new THREE.WebGLRenderer({
  antialias: !isSoftwareGl,
  powerPreference: 'high-performance',
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = !isSoftwareGl;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const pmremGenerator = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
scene.environment = envRT.texture;
roomEnv.dispose();
pmremGenerator.dispose();

// ---------- 相机与轨道控制器 ----------
const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.5, 2200);
function updateResponsiveFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.fov = aspect < 1 ? Math.min(76, 52 + (1 - aspect) * 32) : 52;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
updateResponsiveFov();
const DEFAULT_CAM = new THREE.Vector3(115, 52, 165);
const DEFAULT_TARGET = new THREE.Vector3(10, 18, 12);
camera.position.copy(DEFAULT_CAM);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = !isSoftwareGl;
controls.dampingFactor = 0.08;
controls.minDistance = 24;
controls.maxDistance = 420;
controls.maxPolarAngle = Math.PI * 0.492;
controls.target.copy(DEFAULT_TARGET);
controls.update();

// 平滑相机转场（用户拖拽时立即释放控制权）
const camAnim = {
  active: false,
  pos: new THREE.Vector3(),
  target: new THREE.Vector3(),
};
controls.addEventListener('start', () => {
  camAnim.active = false;
});

const CAM_PRESETS = {
  overview: { pos: new THREE.Vector3(115, 52, 165), target: new THREE.Vector3(10, 18, 12) },
  sphinx: { pos: new THREE.Vector3(142, 34, 126), target: new THREE.Vector3(76, 17, 74) },
  khufu: { pos: new THREE.Vector3(82, 48, 92), target: new THREE.Vector3(0, 36, 0) },
  temple: { pos: new THREE.Vector3(-42, 34, 212), target: new THREE.Vector3(-120, 18, 150) },
};

// ---------- 零依赖程序化材质纹理 ----------
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const limestoneTex = makeCanvasTex(256, (ctx, s) => {
  ctx.fillStyle = '#d4af7a';
  ctx.fillRect(0, 0, s, s);
  const rows = 8;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const cw = s / cols;
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 200 + ((r * 17 + c * 29) % 24) - 12;
      ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.82)}, ${Math.round(shade * 0.56)})`;
      ctx.fillRect(c * cw + offset + 1, r * rh + 1, cw - 2, rh - 2);
    }
    ctx.fillStyle = 'rgba(92, 66, 36, 0.22)';
    ctx.fillRect(0, r * rh, s, 1.5);
  }
}, 6, 6, true);

const turaTex = makeCanvasTex(128, (ctx, s) => {
  ctx.fillStyle = '#efe2c7';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = 'rgba(186, 162, 122, 0.16)';
    ctx.fillRect(0, (i * s) / 6, s, 1);
  }
}, 4, 4, true);

const nemesTex = makeCanvasTex(256, (ctx, s) => {
  const stripes = 16;
  const sw = s / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#162f6b' : '#dfae48';
    ctx.fillRect(i * sw, 0, sw, s);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,245,200,0.22)';
    ctx.fillRect(i * sw + sw * 0.25, 0, sw * 0.2, s);
  }
}, 2, 1, true);

const graniteTex = makeCanvasTex(256, (ctx, s) => {
  ctx.fillStyle = '#9c5b3e';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 380; i++) {
    const x = (i * 73) % s;
    const y = (i * 137) % s;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(235, 194, 156, 0.22)' : 'rgba(54, 28, 18, 0.22)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(238, 198, 128, 0.36)';
  ctx.lineWidth = 2;
  for (let row = 32; row < s; row += 64) {
    ctx.strokeRect(24, row - 14, s - 48, 28);
    for (let x = 38; x < s - 38; x += 26) {
      ctx.beginPath();
      ctx.arc(x, row, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}, 1, 3, true);

const sandTex = makeCanvasTex(256, (ctx, s) => {
  ctx.fillStyle = '#cba46c';
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(242, 210, 158, 0.16)' : 'rgba(136, 98, 52, 0.12)';
    ctx.fillRect(0, y, s, 3);
  }
}, 24, 24, true);

const nileTex = makeCanvasTex(256, (ctx, s) => {
  ctx.fillStyle = '#246692';
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 12) {
    ctx.fillStyle = y % 24 === 0 ? 'rgba(128, 206, 238, 0.18)' : 'rgba(14, 48, 76, 0.2)';
    ctx.fillRect(0, y, s, 4);
  }
}, 14, 3, true);

// ---------- 3段式绯红沙漠日落天空 Shader ----------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uTop: { value: new THREE.Color(0x1f2152) },
    uMid: { value: new THREE.Color(0xb82725) },
    uBot: { value: new THREE.Color(0xff5a2b) },
    uSunDir: { value: new THREE.Vector3(-0.9, 0.08, -0.3) },
    uSunGlowColor: { value: new THREE.Color(0xff4e22) },
    uSunGlowStrength: { value: 1.0 },
  },
  vertexShader: `
    varying vec3 vWorldDir;
    void main() {
      vWorldDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uTop;
    uniform vec3 uMid;
    uniform vec3 uBot;
    uniform vec3 uSunDir;
    uniform vec3 uSunGlowColor;
    uniform float uSunGlowStrength;
    varying vec3 vWorldDir;
    void main() {
      vec3 dir = normalize(vWorldDir);
      float h = clamp(dir.y, -0.15, 1.0);
      float lowMix = smoothstep(-0.04, 0.24, h);
      float highMix = smoothstep(0.18, 0.85, h);
      vec3 skyCol = mix(uBot, uMid, lowMix);
      skyCol = mix(skyCol, uTop, highMix);

      float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
      float horizonMask = smoothstep(-0.08, 0.06, h) * (1.0 - smoothstep(0.08, 0.65, h));
      float corona = pow(sunDot, 5.0) * 0.62 + pow(sunDot, 28.0) * 0.55;
      skyCol += uSunGlowColor * corona * (0.45 + 0.55 * horizonMask) * uSunGlowStrength;

      gl_FragColor = vec4(skyCol, 1.0);
    }
  `,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 36, 20), skyMat);
sky.frustumCulled = false;
scene.add(sky);

// 星空
const starPos = [];
for (let i = 0; i < 900; i++) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(860);
  if (v.y > 45) starPos.push(v.x, v.y, v.z);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: 0xfff3de, size: 1.7, transparent: true, opacity: 0 });
scene.add(new THREE.Points(starGeo, starMat));

// ---------- 灯光系统（最多 1 个主投阴影光源） ----------
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x9c6e46, 0.65);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.castShadow = !isSoftwareGl;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 680;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.025;
const sc = sun.shadow.camera;
sc.left = -240;
sc.right = 240;
sc.top = 240;
sc.bottom = -240;
scene.add(sun);
scene.add(sun.target);

const ambient = new THREE.AmbientLight(0xffe6cc, 0.18);
scene.add(ambient);

const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(18, 28, 28),
  new THREE.MeshBasicMaterial({ color: 0xff6e38, fog: false })
);
scene.add(sunDisc);

// ---------- 地形高度函数（保证所有建筑稳稳贴地，绝不悬空） ----------
function groundHeightAt(x, z) {
  const d = Math.hypot(x, z);
  const plateauMask = THREE.MathUtils.smoothstep(d, 175, 290);
  const riverMask = THREE.MathUtils.smoothstep(Math.abs(z - 335), 75, 115);
  const dune =
    Math.sin(x * 0.011) * Math.cos(z * 0.011) * 7.2 +
    Math.sin(x * 0.036 + z * 0.028) * 1.9;
  const riverBed = z > 255 && z < 415 ? -2.4 * (1 - THREE.MathUtils.smoothstep(Math.abs(z - 335), 40, 82)) : 0;
  return dune * plateauMask * riverMask + riverBed;
}

const groundGeo = new THREE.PlaneGeometry(1600, 1600, 96, 96);
groundGeo.rotateX(-Math.PI / 2);
const gp = groundGeo.attributes.position;
for (let i = 0; i < gp.count; i++) {
  const x = gp.getX(i);
  const z = gp.getZ(i);
  gp.setY(i, groundHeightAt(x, z));
}
groundGeo.computeVertexNormals();
const groundMat = new THREE.MeshStandardMaterial({
  map: sandTex,
  color: 0xd9b37c,
  roughness: 0.96,
  metalness: 0.0,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.receiveShadow = true;
scene.add(ground);

// 远景沙漠岩脊，消除世界边界悬空感
const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x9b7752, roughness: 0.95, flatShading: true });
for (let i = 0; i < 16; i++) {
  const ang = (i / 16) * Math.PI * 2;
  if (Math.sin(ang) > 0.35 && Math.abs(Math.cos(ang)) < 0.7) continue;
  const rad = 540 + (i % 3) * 65;
  const rx = Math.cos(ang) * rad;
  const rz = Math.sin(ang) * rad;
  const ridge = new THREE.Mesh(new THREE.ConeGeometry(85 + (i % 4) * 24, 34 + (i % 3) * 16, 6), ridgeMat);
  ridge.position.set(rx, groundHeightAt(rx, rz) + 12, rz);
  ridge.rotation.y = ang * 1.7;
  ridge.scale.set(1.6, 0.7, 1.0);
  scene.add(ridge);
}

// ---------- 工具 ----------
function tag(obj, key) {
  obj.traverse((o) => {
    o.userData.key = key;
  });
}
function shadowAll(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
}

// 共享材质库
const matLimestone = new THREE.MeshStandardMaterial({
  map: limestoneTex,
  color: 0xdcb986,
  roughness: 0.92,
  metalness: 0.02,
});
const matTura = new THREE.MeshStandardMaterial({
  map: turaTex,
  color: 0xf4e8cf,
  roughness: 0.58,
  metalness: 0.04,
});
const matElectrum = new THREE.MeshStandardMaterial({
  color: 0xebb954,
  metalness: 0.88,
  roughness: 0.22,
});
const matGranite = new THREE.MeshStandardMaterial({
  map: graniteTex,
  color: 0xb97150,
  roughness: 0.76,
  metalness: 0.05,
});
const matNemes = new THREE.MeshStandardMaterial({
  map: nemesTex,
  color: 0xffffff,
  roughness: 0.48,
  metalness: 0.18,
});
const matLapis = new THREE.MeshStandardMaterial({
  color: 0x1a3470,
  roughness: 0.42,
  metalness: 0.25,
});
const matSphinxStone = new THREE.MeshStandardMaterial({
  map: limestoneTex,
  color: 0xd0a76c,
  roughness: 0.86,
  metalness: 0.02,
});
const matGoldTrim = new THREE.MeshStandardMaterial({
  color: 0xf0be54,
  roughness: 0.34,
  metalness: 0.45,
  emissive: 0x382104,
  emissiveIntensity: 0.45,
});

// ---------- 组合式地标 1：三大金字塔（底座 + 主体 + 顶石 + 神道） ----------
function buildPyramid({ size, height, hasTuraTop = false, hasGraniteBase = false }) {
  const g = new THREE.Group();

  const baseW = size * 1.54;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(baseW, 2.4, baseW), matLimestone);
  plinth.position.y = 1.0;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.ConeGeometry(size, height, 4, 1), matLimestone);
  body.rotation.y = Math.PI / 4;
  body.position.y = height / 2 + 1.4;
  g.add(body);

  if (hasTuraTop) {
    const topCap = new THREE.Mesh(new THREE.ConeGeometry(size * 0.36, height * 0.35, 4, 1), matTura);
    topCap.rotation.y = Math.PI / 4;
    topCap.position.y = height * 0.828 + 1.4;
    g.add(topCap);
  }

  if (hasGraniteBase) {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.56, size * 0.71, height * 0.26, 4),
      matGranite
    );
    skirt.rotation.y = Math.PI / 4;
    skirt.position.y = height * 0.13 + 1.4;
    g.add(skirt);
  }

  const cap = new THREE.Mesh(new THREE.ConeGeometry(size * 0.085, height * 0.08, 4, 1), matElectrum);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = height + 1.3;
  g.add(cap);

  const causeway = new THREE.Mesh(new THREE.BoxGeometry(size * 0.9, 1.2, 7.5), matLimestone);
  causeway.position.set(size * 0.95, 0.6, 0);
  g.add(causeway);

  shadowAll(g);
  return g;
}

const khufu = buildPyramid({ size: 78, height: 95 });
khufu.position.set(0, groundHeightAt(0, 0), 0);
scene.add(khufu);
tag(khufu, 'khufu');

const khafre = buildPyramid({ size: 70, height: 88, hasTuraTop: true });
khafre.position.set(-130, groundHeightAt(-130, -60), -60);
scene.add(khafre);
tag(khafre, 'khafre');

const menk = buildPyramid({ size: 42, height: 50, hasGraniteBase: true });
menk.position.set(150, groundHeightAt(150, -30), -30);
scene.add(menk);
tag(menk, 'menkaure');

// ---------- 组合式地标 2：狮身人面像（修复头巾位置偏高 + 精修造型） ----------
function buildSphinx() {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(60, 2.4, 26), matLimestone);
  plinth.position.set(8, 1.1, 0);
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(40, 13, 18), matSphinxStone);
  body.position.set(0, 8.7, 0);
  g.add(body);

  const haunch = new THREE.Mesh(new THREE.BoxGeometry(14, 14.5, 19.2), matSphinxStone);
  haunch.position.set(-15, 9.4, 0);
  g.add(haunch);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(12, 2.6, 2.6), matSphinxStone);
  tail.position.set(-15, 3.6, 10.2);
  g.add(tail);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(16, 19, 17.2), matSphinxStone);
  chest.position.set(17.5, 11.7, 0);
  g.add(chest);

  for (const dz of [-6.2, 6.2]) {
    const paw = new THREE.Mesh(new THREE.BoxGeometry(24, 5.2, 5.4), matSphinxStone);
    paw.position.set(27, 4.8, dz);
    g.add(paw);
    const claw = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 5.8), matSphinxStone);
    claw.position.set(39, 4.1, dz);
    g.add(claw);
  }
  const stele = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.2, 4.8), matGranite);
  stele.position.set(28.5, 5.8, 0);
  g.add(stele);

  const head = new THREE.Mesh(new THREE.BoxGeometry(10.6, 11.8, 10.8), matSphinxStone);
  head.position.set(22.2, 24.2, 0);
  g.add(head);

  // 眉骨与深邃双目、鼻梁、王室唇部雕刻
  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 8.8), matSphinxStone);
  browRidge.position.set(27.2, 26.8, 0);
  g.add(browRidge);

  for (const ez of [-2.2, 2.2]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 2.0), matLapis);
    eye.position.set(27.3, 25.5, ez);
    g.add(eye);
  }

  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 1.8), matSphinxStone);
  nose.position.set(27.8, 24.3, 0);
  g.add(nose);

  const lips = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 3.4), matSphinxStone);
  lips.position.set(27.4, 21.8, 0);
  g.add(lips);

  const beard = new THREE.Mesh(new THREE.BoxGeometry(2.0, 6.4, 2.2), matLapis);
  beard.position.set(26.6, 18.0, 0);
  beard.rotation.z = 0.14;
  g.add(beard);

  // 额前鎏金蓝额带：压实贴合眉骨上方 (y = 28.4)
  const browBand = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.8, 13.8), matGoldTrim);
  browBand.position.set(22.1, 28.4, 0);
  g.add(browBand);

  // 尼美斯顶冠：上窄下宽梯形轮廓紧贴颅顶往下展开 (y = 27.2..31.4)
  const nemesCrown = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 9.6, 4.4, 4), matNemes);
  nemesCrown.rotation.y = Math.PI / 4;
  nemesCrown.scale.set(1.0, 1.0, 1.18);
  nemesCrown.position.set(20.6, 29.5, 0);
  nemesCrown.rotation.z = 0.1;
  g.add(nemesCrown);

  // 左右耳翼垂片 (Lappets)：向外舒展并垂落至胸前
  for (const side of [-1, 1]) {
    const lappet = new THREE.Mesh(new THREE.BoxGeometry(7.6, 13.8, 3.4), matNemes);
    lappet.position.set(21.4, 22.8, side * 7.4);
    lappet.rotation.x = side * -0.18;
    lappet.rotation.z = -0.06;
    g.add(lappet);
  }

  // 后脑垂布与发辫
  const rearDrape = new THREE.Mesh(new THREE.BoxGeometry(8.2, 11.4, 12.2), matNemes);
  rearDrape.position.set(14.8, 24.4, 0);
  rearDrape.rotation.z = -0.28;
  g.add(rearDrape);

  const rearTail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 2.8), matLapis);
  rearTail.position.set(11.6, 19.4, 0);
  rearTail.rotation.z = -0.36;
  g.add(rearTail);

  // 圣蛇乌拉埃乌斯金冠 (精致比例)
  const uraeusStem = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 2.4, 8), matGoldTrim);
  uraeusStem.position.set(27.9, 29.4, 0);
  uraeusStem.rotation.z = -0.22;
  g.add(uraeusStem);

  const uraeusHood = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 10), matGoldTrim);
  uraeusHood.scale.set(0.68, 1.35, 1.15);
  uraeusHood.position.set(28.3, 30.6, 0);
  g.add(uraeusHood);

  shadowAll(g);
  return g;
}

const sphinx = buildSphinx();
sphinx.position.set(70, groundHeightAt(70, 80), 80);
sphinx.rotation.y = -0.48;
scene.add(sphinx);
tag(sphinx, 'sphinx');

// ---------- 组合式地标 3：阿斯旺花岗岩方尖碑 ----------
function buildObelisk() {
  const g = new THREE.Group();
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(14, 2.6, 14), matLimestone);
  base1.position.y = 1.3;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(10.2, 3.2, 10.2), matGranite);
  base2.position.y = 4.2;
  g.add(base2);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 4.1, 44, 4), matGranite);
  shaft.rotation.y = Math.PI / 4;
  shaft.position.y = 27.6;
  g.add(shaft);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 2.0, 4), matElectrum);
  collar.rotation.y = Math.PI / 4;
  collar.position.y = 49.0;
  g.add(collar);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.25, 7.2, 4), matElectrum);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 53.6;
  g.add(cap);

  shadowAll(g);
  return g;
}

const ob = buildObelisk();
ob.position.set(-70, groundHeightAt(-70, 110), 110);
scene.add(ob);
tag(ob, 'obelisk');

// ---------- 组合式地标 4：列柱神庙 + 塔门 + 黄昏祭坛火光 ----------
const temple = new THREE.Group();
const templeY = groundHeightAt(-144, 150);

const templeDeck = new THREE.Mesh(new THREE.BoxGeometry(118, 3.2, 62), matLimestone);
templeDeck.position.set(-140, 1.5, 0);
temple.add(templeDeck);

for (const pz of [-21, 21]) {
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(14, 44, 22), matLimestone);
  pylon.position.set(-88, 23, pz);
  temple.add(pylon);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 24), matGranite);
  cornice.position.set(-88, 45.8, pz);
  temple.add(cornice);
}

for (let i = 0; i < 5; i++) {
  for (const z of [-18, 18]) {
    const cx = -182 + i * 18;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 2.2, 12), matLimestone);
    plinth.position.set(cx, 3.8, z);
    temple.add(plinth);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.6, 31, 14), matLimestone);
    col.position.set(cx, 20.4, z);
    temple.add(col);

    const bellCap = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.0, 4.2, 14), matTura);
    bellCap.position.set(cx, 37.8, z);
    temple.add(bellCap);

    const abacus = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.4, 8.8), matLimestone);
    abacus.position.set(cx, 41.0, z);
    temple.add(abacus);
  }
}

const roof = new THREE.Mesh(new THREE.BoxGeometry(92, 4.6, 46), matLimestone);
roof.position.set(-146, 44.5, 0);
temple.add(roof);

const brazierStand = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.8, 6.2, 10), matElectrum);
brazierStand.position.set(-108, 6.2, 0);
temple.add(brazierStand);

const brazierGlowMat = new THREE.MeshBasicMaterial({ color: 0xff7b2e });
const brazierFlame = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 12), brazierGlowMat);
brazierFlame.position.set(-108, 9.8, 0);
temple.add(brazierFlame);

const brazierLight = new THREE.PointLight(0xff7630, 0, 95, 1.6);
brazierLight.position.set(-108, 13, 0);
temple.add(brazierLight);

shadowAll(temple);
temple.position.set(0, templeY, 150);
scene.add(temple);
tag(temple, 'temple');

// ---------- 尼罗河 + 绿色河岸 + InstancedMesh 棕榈林 ----------
const nileMat = new THREE.MeshStandardMaterial({
  map: nileTex,
  color: 0x3582b5,
  metalness: 0.48,
  roughness: 0.16,
  transparent: true,
  opacity: 0.92,
});
const nile = new THREE.Mesh(new THREE.PlaneGeometry(1600, 150), nileMat);
nile.rotation.x = -Math.PI / 2;
nile.position.set(0, -0.35, 335);
nile.receiveShadow = true;
scene.add(nile);
tag(nile, 'nile');

const bankMat = new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.94 });
for (const bz of [255, 415]) {
  const bank = new THREE.Mesh(new THREE.BoxGeometry(1600, 0.8, 28), bankMat);
  bank.position.set(0, -0.1, bz);
  bank.receiveShadow = true;
  scene.add(bank);
}

const palmSpots = [
  [-240, 260], [-195, 256], [-150, 263], [-105, 257], [-60, 254], [-15, 262],
  [30, 258], [75, 255], [120, 261], [165, 257], [215, 263], [260, 256],
  [-175, 416], [-85, 414], [10, 418], [95, 415], [185, 417], [255, 414],
];

const trunkGeo = new THREE.CylinderGeometry(0.95, 1.75, 26, 8);
trunkGeo.translate(0, 13, 0);
const trunkMatInst = new THREE.MeshStandardMaterial({ color: 0x7c5432, roughness: 0.95 });
const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMatInst, palmSpots.length);
trunkInst.castShadow = !isSoftwareGl;
trunkInst.receiveShadow = true;

const leafGeo = new THREE.ConeGeometry(2.1, 17.5, 4);
leafGeo.rotateZ(Math.PI / 2.35);
leafGeo.translate(7.6, 0, 0);
const leafMatInst = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true });
const frondsPerTree = 7;
const leafInst = new THREE.InstancedMesh(leafGeo, leafMatInst, palmSpots.length * frondsPerTree);
leafInst.castShadow = !isSoftwareGl;

const _dummy = new THREE.Object3D();
const _tint = new THREE.Color();
let leafIdx = 0;

palmSpots.forEach(([px, pz], idx) => {
  const py = groundHeightAt(px, pz);
  const scale = 0.88 + ((idx * 37) % 10) * 0.045;
  const lean = ((idx % 5) - 2) * 0.03;

  _dummy.position.set(px, py - 0.3, pz);
  _dummy.rotation.set(lean, idx * 0.7, -lean * 0.6);
  _dummy.scale.setScalar(scale);
  _dummy.updateMatrix();
  trunkInst.setMatrixAt(idx, _dummy.matrix);

  const canopyY = py - 0.3 + 25.5 * scale;
  for (let f = 0; f < frondsPerTree; f++) {
    const yaw = (f / frondsPerTree) * Math.PI * 2 + idx * 0.4;
    _dummy.position.set(px, canopyY, pz);
    _dummy.rotation.set(0, yaw, -0.12 - (f % 2) * 0.08);
    _dummy.scale.setScalar(scale);
    _dummy.updateMatrix();
    leafInst.setMatrixAt(leafIdx, _dummy.matrix);
    _tint.setHSL(0.28 + ((idx + f) % 4) * 0.015, 0.46, 0.31 + ((idx * 3 + f) % 3) * 0.03);
    leafInst.setColorAt(leafIdx, _tint);
    leafIdx++;
  }
});

trunkInst.instanceMatrix.needsUpdate = true;
leafInst.instanceMatrix.needsUpdate = true;
if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
trunkInst.computeBoundingSphere();
leafInst.computeBoundingSphere();
scene.add(trunkInst);
scene.add(leafInst);

// ========== 昼夜系统（深化绯红沙漠日落氛围） ==========
const COL = {
  dayTop: new THREE.Color(0x2869cf),
  dayMid: new THREE.Color(0x7fb4e8),
  dayBot: new THREE.Color(0xe6dfd0),
  setTop: new THREE.Color(0x1e1b44),
  setMid: new THREE.Color(0xb82422),
  setBot: new THREE.Color(0xff5a26),
  nightTop: new THREE.Color(0x04060e),
  nightMid: new THREE.Color(0x0b1228),
  nightBot: new THREE.Color(0x161b36),
  sunDay: new THREE.Color(0xfff5dc),
  sunSet: new THREE.Color(0xff3e1f),
};

const tTop = new THREE.Color();
const tMid = new THREE.Color();
const tBot = new THREE.Color();
const tSun = new THREE.Color();
const tHemiSky = new THREE.Color();
const tHemiGround = new THREE.Color();
const _sunDir = new THREE.Vector3();

scene.fog = new THREE.FogExp2(0xff5a26, 0.00068);
const clockEl = document.getElementById('clock');

function setTime(hour) {
  const el = Math.sin(((hour - 6) / 12) * Math.PI);
  const az = ((hour - 6) / 12) * Math.PI;
  const elRad = (el * Math.PI) / 2;
  const horiz = Math.cos(elRad);
  _sunDir.set(horiz * Math.cos(az), Math.sin(elRad), horiz * Math.sin(az)).normalize();

  sunDisc.position.copy(_sunDir).multiplyScalar(540);
  sun.position.copy(_sunDir).multiplyScalar(320);
  sun.target.position.set(0, 0, 0);

  const dayF = THREE.MathUtils.clamp(el, 0, 1);
  const setF = THREE.MathUtils.clamp(1 - Math.abs(el) / 0.36, 0, 1);
  const night = el < -0.06;

  if (el > 0.22) {
    const k = THREE.MathUtils.clamp((el - 0.22) / 0.58, 0, 1);
    tTop.lerpColors(COL.setTop, COL.dayTop, k);
    tMid.lerpColors(COL.setMid, COL.dayMid, k);
    tBot.lerpColors(COL.setBot, COL.dayBot, k);
  } else if (el > -0.18) {
    const k = THREE.MathUtils.clamp((el + 0.18) / 0.4, 0, 1);
    tTop.lerpColors(COL.nightTop, COL.setTop, k);
    tMid.lerpColors(COL.nightMid, COL.setMid, k);
    tBot.lerpColors(COL.nightBot, COL.setBot, k);
  } else {
    tTop.copy(COL.nightTop);
    tMid.copy(COL.nightMid);
    tBot.copy(COL.nightBot);
  }

  skyMat.uniforms.uTop.value.copy(tTop);
  skyMat.uniforms.uMid.value.copy(tMid);
  skyMat.uniforms.uBot.value.copy(tBot);
  skyMat.uniforms.uSunDir.value.copy(_sunDir);
  skyMat.uniforms.uSunGlowStrength.value = THREE.MathUtils.clamp(setF * 1.35 + dayF * 0.25, 0, 1.35);

  scene.fog.color.copy(tBot).lerp(tMid, 0.22);
  scene.fog.density = 0.00048 + setF * 0.00038;

  const sunWarmth = THREE.MathUtils.clamp((el - 0.06) / 0.48, 0, 1);
  tSun.lerpColors(COL.sunSet, COL.sunDay, sunWarmth);
  sun.color.copy(tSun);
  sun.intensity = dayF * 1.85 + setF * 0.95 + 0.08;

  sunDisc.material.color.copy(tSun);
  sunDisc.visible = el > -0.18;

  tHemiSky.lerpColors(tMid, COL.dayMid, dayF);
  tHemiGround.setHex(0x8e4c2e).lerp(new THREE.Color(0xcfa878), dayF);
  hemi.color.copy(tHemiSky);
  hemi.groundColor.copy(tHemiGround);
  hemi.intensity = 0.24 + dayF * 0.62 + setF * 0.2;

  ambient.intensity = night ? 0.14 : 0.16 + dayF * 0.14;
  starMat.opacity = THREE.MathUtils.clamp(-el * 2.4, 0, 0.92);
  renderer.toneMappingExposure = 0.96 + dayF * 0.18 + setF * 0.14;

  const fireFactor = THREE.MathUtils.clamp((0.28 - el) * 2.2, 0.15, 1.0);
  brazierLight.intensity = fireFactor * 2.8;
  brazierFlame.scale.setScalar(0.75 + fireFactor * 0.45);

  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  let label = '夜晚';
  if (hour >= 5 && hour < 8) label = '日出';
  else if (hour >= 8 && hour < 16) label = '白天';
  else if (hour >= 16 && hour < 17.8) label = '黄昏';
  else if (hour >= 17.8 && hour < 19.8) label = '绯红日落';
  clockEl.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${label}`;
}

// ---------- 景点考古资料 ----------
const DATA = {
  khufu: {
    tag: '世界奇迹',
    t: '胡夫金字塔',
    s: 'Great Pyramid of Khufu',
    d: '古埃及第四王朝法老胡夫的陵墓，是现存最大、唯一仍存的古代世界七大奇迹，约在公元前2560年完工，由约230万块巨石砌成。',
    m: [['建成', '约前2560'], ['原高', '146.6 米'], ['石块', '约 230 万块']],
  },
  khafre: {
    tag: '金字塔群',
    t: '卡夫拉金字塔',
    s: 'Pyramid of Khafre',
    d: '胡夫之子卡夫拉的金字塔，因建于更高地势且顶部至今保留部分白色图拉石灰岩外壳，外观常显比胡夫金字塔更高。狮身人面像即属其建筑群。',
    m: [['建成', '约前2570'], ['高度', '136.4 米'], ['特征', '顶部存外壳']],
  },
  menkaure: {
    tag: '金字塔群',
    t: '门卡乌拉金字塔',
    s: 'Pyramid of Menkaure',
    d: '吉萨三大金字塔中最小的一座，下部基座包覆红色阿斯旺花岗岩，展现出古王国晚期更精细的石材工艺。',
    m: [['建成', '约前2510'], ['高度', '约 65 米'], ['石料', '阿斯旺花岗岩']],
  },
  sphinx: {
    tag: '守护者 · 已精修头巾',
    t: '狮身人面像',
    s: 'Great Sphinx of Giza',
    d: '以整块天然石灰岩雕成的狮身人面巨像，面朝正东迎接太阳神。精修后的尼美斯（Nemes）条纹头巾紧贴眉额，额前嵌金质圣蛇乌拉埃乌斯，双颊垂翼自然垂落胸前。',
    m: [['长度', '约 73 米'], ['高度', '约 20 米'], ['朝向', '正东']],
  },
  obelisk: {
    tag: '太阳石碑',
    t: '花岗岩方尖碑',
    s: 'Aswan Granite Obelisk',
    d: '由整块红色阿斯旺花岗岩雕琢而成的锥顶纪念碑，碑身刻满象形文字，顶部包覆琥珀金（Electrum）以在日出日落时反射绯红阳光。',
    m: [['材质', '整块花岗岩'], ['碑顶', '琥珀金锥顶'], ['用途', '崇拜太阳神']],
  },
  temple: {
    tag: '神圣祭祀区',
    t: '列柱神庙与塔门',
    s: 'Pylon & Hypostyle Temple',
    d: '经双塔门步入十柱神庙大厅，立柱仿纸莎草与莲花造型，日落后圣火盆自幽暗圣殿亮起，与远处金字塔剪影呼应。',
    m: [['结构', '塔门 + 列柱'], ['柱头', '莲花 / 纸莎草'], ['功能', '祭祀圣地']],
  },
  nile: {
    tag: '生命之河',
    t: '尼罗河绿洲带',
    s: 'The Nile & Palm Groves',
    d: '古埃及文明的命脉，两岸椰枣棕榈林沿河而生。每年泛滥带来沃土，也是古埃及水运巨石兴建吉萨金字塔群的通道。',
    m: [['地位', '文明命脉'], ['泛滥', '带来沃土'], ['作用', '运石水道']],
  },
};

// ---------- 交互：点击景点（移动 > 8px 判定为拖拽旋转，不触发弹卡） ----------
const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downXY = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  downXY = [e.clientX, e.clientY];
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downXY) return;
  const moved = Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]);
  downXY = null;
  if (moved > 8) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  ray.setFromCamera(pointer, camera);
  const hits = ray.intersectObjects(scene.children, true);
  for (const h of hits) {
    let o = h.object;
    let key;
    while (o) {
      if (o.userData.key) {
        key = o.userData.key;
        break;
      }
      o = o.parent;
    }
    if (key && DATA[key]) {
      showPanel(key);
      return;
    }
  }
});

const panel = document.getElementById('panel');
function showPanel(key) {
  const d = DATA[key];
  document.getElementById('ptag').textContent = d.tag;
  document.getElementById('ptitle').textContent = d.t;
  document.getElementById('psub').textContent = d.s;
  document.getElementById('pdesc').textContent = d.d;
  document.getElementById('pmeta').innerHTML = d.m.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
  panel.classList.add('show');
}
document.getElementById('pclose').onclick = () => panel.classList.remove('show');

// ---------- 底部控制栏 & 快捷视角预设 ----------
const timeEl = document.getElementById('time');
const playBtn = document.getElementById('play');
const dockEl = document.getElementById('dock');
const toggleDockBtn = document.getElementById('toggleDock');
const camBtns = Array.from(document.querySelectorAll('[data-cam]'));
const sunsetBtn = document.getElementById('sunsetPreset');

let auto = false;

function focusPreset(key, immediate = false) {
  const preset = CAM_PRESETS[key] || CAM_PRESETS.overview;
  camBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.cam === key));
  if (immediate) {
    camAnim.active = false;
    camera.position.copy(preset.pos);
    controls.target.copy(preset.target);
    controls.update();
    return;
  }
  camAnim.pos.copy(preset.pos);
  camAnim.target.copy(preset.target);
  camAnim.active = true;
}

camBtns.forEach((btn) => {
  btn.addEventListener('click', () => focusPreset(btn.dataset.cam, false));
});

function jumpToCrimsonSunset() {
  auto = false;
  playBtn.textContent = '▶';
  timeEl.value = '18.35';
  setTime(18.35);
  sunsetBtn.classList.add('active');
}
sunsetBtn.addEventListener('click', jumpToCrimsonSunset);

timeEl.addEventListener('input', () => {
  auto = false;
  playBtn.textContent = '▶';
  sunsetBtn.classList.remove('active');
  setTime(+timeEl.value);
});

playBtn.onclick = () => {
  auto = !auto;
  playBtn.textContent = auto ? '⏸' : '▶';
};

document.getElementById('reset').onclick = () => {
  focusPreset('overview', false);
};

toggleDockBtn.onclick = () => {
  const collapsed = dockEl.classList.toggle('collapsed');
  toggleDockBtn.setAttribute('aria-expanded', String(!collapsed));
  toggleDockBtn.textContent = collapsed ? '显示面板' : '隐藏面板';
};

document.getElementById('enter').onclick = () => {
  document.getElementById('hint').classList.add('hide');
};

// ---------- URL 参数直达（方便 MotionHarness / Playwright 嵌入预览） ----------
const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  document.getElementById('hint').classList.add('hide');
}
const initHourParam = Number(params.get('t'));
const initialHour = Number.isFinite(initHourParam) && initHourParam >= 0 && initHourParam <= 24 ? initHourParam : 18.25;
timeEl.value = String(initialHour);
setTime(initialHour);
if (initialHour >= 17.8 && initialHour <= 19.6) {
  sunsetBtn.classList.add('active');
}

const initCam = params.get('cam');
if (initCam && CAM_PRESETS[initCam]) {
  focusPreset(initCam, true);
} else {
  focusPreset('overview', true);
}

// ---------- WebGL 上下文丢失保护 ----------
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  cancelAnimationFrame(frameId);
  clearTimeout(frameId);
});

// ---------- 渲染主循环（GPU 使用 rAF；软件 WebGL 使用 afterDraw 节奏） ----------
let frameId = 0;
let lastTime = performance.now();

function afterDraw(cb) {
  const gl = renderer.getContext();
  if (!gl || typeof gl.fenceSync !== 'function') {
    frameId = window.setTimeout(cb, 80);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      frameId = window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      frameId = window.setTimeout(cb, 80);
    }
  };
  frameId = window.setTimeout(poll, 5);
}

function tick(now = performance.now()) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (auto) {
    const h = (+timeEl.value + dt * 0.9) % 24;
    timeEl.value = String(h);
    setTime(h);
  }

  nileTex.offset.x = (nileTex.offset.x + dt * 0.035) % 1;

  if (camAnim.active) {
    const lambda = 6.5;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, camAnim.pos.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camAnim.pos.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camAnim.pos.z, lambda, dt);
    controls.target.x = THREE.MathUtils.damp(controls.target.x, camAnim.target.x, lambda, dt);
    controls.target.y = THREE.MathUtils.damp(controls.target.y, camAnim.target.y, lambda, dt);
    controls.target.z = THREE.MathUtils.damp(controls.target.z, camAnim.target.z, lambda, dt);
    if (camera.position.distanceTo(camAnim.pos) < 0.2 && controls.target.distanceTo(camAnim.target) < 0.2) {
      camAnim.active = false;
    }
  }

  controls.update();
  renderer.render(scene, camera);

  if (isSoftwareGl) {
    afterDraw(() => tick(performance.now()));
  } else {
    frameId = requestAnimationFrame(tick);
  }
}

tick(performance.now());
document.getElementById('loading').style.display = 'none';

window.addEventListener('resize', () => {
  updateResponsiveFov();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
