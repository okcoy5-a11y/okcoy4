import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const app = document.getElementById('app');

// ---------- 渲染器 ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
app.appendChild(renderer.domElement);

// ---------- 场景 / 相机 ----------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(90, 55, 140);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 30;
controls.maxDistance = 400;
controls.maxPolarAngle = Math.PI * 0.495;
controls.target.set(0, 20, 0);
const homeCam = camera.position.clone();

// ---------- 天空渐变 ----------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: { top: { value: new THREE.Color(0x2b6fd6) }, bottom: { value: new THREE.Color(0xdfeaf7) } },
  vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
    void main(){ float h=normalize(vP).y; float t=clamp(h*1.1+0.15,0.0,1.0);
    gl_FragColor=vec4(mix(bottom,top,t),1.0);}`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), skyMat);
sky.frustumCulled = false;
scene.add(sky);

// 星空
const starPos = [];
for (let i = 0; i < 900; i++) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(800);
  if (v.y > 40) starPos.push(v.x, v.y, v.z);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, transparent: true, opacity: 0 });
scene.add(new THREE.Points(starGeo, starMat));

// ---------- 灯光 ----------
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0xd9b98a, 0.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 600;
const sc = sun.shadow.camera;
sc.left = -220; sc.right = 220; sc.top = 220; sc.bottom = -220;
scene.add(sun);
scene.add(sun.target);
const ambient = new THREE.AmbientLight(0xffffff, 0.25);
scene.add(ambient);

const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(14, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff4d6, fog: false })
);
scene.add(sunDisc);

// ---------- 地面 / 沙丘 ----------
const groundGeo = new THREE.PlaneGeometry(1400, 1400, 80, 80);
groundGeo.rotateX(-Math.PI / 2);
const gp = groundGeo.attributes.position;
for (let i = 0; i < gp.count; i++) {
  const x = gp.getX(i), z = gp.getZ(i);
  const d = Math.hypot(x, z);
  let y = Math.sin(x * 0.012) * Math.cos(z * 0.012) * 6 + Math.sin(x * 0.04 + z * 0.03) * 1.6;
  if (d < 120) y *= 0.15;
  gp.setY(i, y);
}
groundGeo.computeVertexNormals();
const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0xcba874, roughness: 1 }));
ground.receiveShadow = true;
scene.add(ground);

// ---------- 工具 ----------
function tag(obj, key) { obj.traverse(o => (o.userData.key = key)); }
function shadowAll(obj) { obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }

// ---------- 金字塔 ----------
function pyramid(size, height, color) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(
    new THREE.ConeGeometry(size, height, 4, 1),
    new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true })
  );
  p.rotation.y = Math.PI / 4;
  p.position.y = height / 2;
  g.add(p);
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(size * 0.12, height * 0.1, 4, 1),
    new THREE.MeshStandardMaterial({ color: 0xe8c870, metalness: 0.6, roughness: 0.4 })
  );
  cap.rotation.y = Math.PI / 4;
  cap.position.y = height;
  g.add(cap);
  shadowAll(g);
  return g;
}
const khufu = pyramid(78, 95, 0xd8b483); khufu.position.set(0, 0, 0); scene.add(khufu); tag(khufu, 'khufu');
const khafre = pyramid(70, 88, 0xd3ad7a); khafre.position.set(-130, 0, -60); scene.add(khafre); tag(khafre, 'khafre');
const menk = pyramid(42, 50, 0xcea972); menk.position.set(150, 0, -30); scene.add(menk); tag(menk, 'menkaure');

// ---------- 狮身人面像 ----------
const sphinx = new THREE.Group();
const smat = new THREE.MeshStandardMaterial({ color: 0xcaa36b, roughness: 0.95, flatShading: true });
const body = new THREE.Mesh(new THREE.BoxGeometry(46, 14, 20), smat); body.position.set(0, 7, 0); sphinx.add(body);
const chest = new THREE.Mesh(new THREE.BoxGeometry(16, 22, 16), smat); chest.position.set(20, 11, 0); sphinx.add(chest);
const head = new THREE.Mesh(new THREE.BoxGeometry(12, 14, 13), smat); head.position.set(24, 26, 0); sphinx.add(head);
const nemes = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 15), new THREE.MeshStandardMaterial({ color: 0x1c3a7a, roughness: 0.7 }));
nemes.position.set(23, 33, 0); sphinx.add(nemes);
for (const dz of [-6, 6]) {
  const paw = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 6), smat);
  paw.position.set(30, 3, dz); sphinx.add(paw);
}
shadowAll(sphinx);
sphinx.position.set(70, 0, 80); sphinx.rotation.y = -0.5; scene.add(sphinx); tag(sphinx, 'sphinx');

// ---------- 方尖碑 ----------
function obelisk() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4, 46, 4),
    new THREE.MeshStandardMaterial({ color: 0xb5724a, roughness: 0.8, flatShading: true }));
  shaft.rotation.y = Math.PI / 4; shaft.position.y = 23; g.add(shaft);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 7, 4),
    new THREE.MeshStandardMaterial({ color: 0xe8c870, metalness: 0.6, roughness: 0.35 }));
  cap.rotation.y = Math.PI / 4; cap.position.y = 49; g.add(cap);
  shadowAll(g);
  return g;
}
const ob = obelisk(); ob.position.set(-70, 0, 110); scene.add(ob); tag(ob, 'obelisk');

// ---------- 神庙 ----------
const temple = new THREE.Group();
const colMat = new THREE.MeshStandardMaterial({ color: 0xd9c39a, roughness: 0.9 });
for (let i = 0; i < 5; i++) for (const z of [-18, 18]) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 34, 12), colMat);
  col.position.set(-180 + i * 18, 17, z); temple.add(col);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 9), colMat);
  cap.position.set(-180 + i * 18, 36, z); temple.add(cap);
}
const roof = new THREE.Mesh(new THREE.BoxGeometry(92, 5, 46), new THREE.MeshStandardMaterial({ color: 0xcbb589, roughness: 0.9 }));
roof.position.set(-144, 40.5, 0); temple.add(roof);
shadowAll(temple);
temple.position.set(0, 0, 150); scene.add(temple); tag(temple, 'temple');

// ---------- 尼罗河 + 棕榈树 ----------
const nile = new THREE.Mesh(
  new THREE.PlaneGeometry(1400, 150),
  new THREE.MeshStandardMaterial({ color: 0x2f7fb0, metalness: 0.4, roughness: 0.15, transparent: true, opacity: 0.9 })
);
nile.rotation.x = -Math.PI / 2; nile.position.set(0, 0.6, 330); scene.add(nile); tag(nile, 'nile');

const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7d34, roughness: 0.9, flatShading: true });
function palm() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 26, 8), trunkMat);
  trunk.position.y = 13; g.add(trunk);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(2.2, 18, 4), leafMat);
    leaf.position.y = 26;
    leaf.rotation.y = (i / 7) * Math.PI * 2;
    leaf.rotation.z = Math.PI / 2.4;
    leaf.translateY(8);
    g.add(leaf);
  }
  shadowAll(g);
  return g;
}
const palmSpots = [[80, 290], [140, 300], [-60, 285], [-150, 305], [20, 315], [200, 295], [-200, 300]];
palmSpots.forEach(([x, z]) => {
  const t = palm(); t.position.set(x, 0, z); t.scale.setScalar(0.9 + Math.random() * 0.5); scene.add(t);
});

// ========== 昼夜系统 ==========
const COL = {
  dayTop: new THREE.Color(0x2b6fd6), dayBot: new THREE.Color(0xdfeaf7),
  setTop: new THREE.Color(0x24306b), setBot: new THREE.Color(0xff9148),
  nightTop: new THREE.Color(0x05070f), nightBot: new THREE.Color(0x0c1430),
  sunDay: new THREE.Color(0xfff6df), sunSet: new THREE.Color(0xff8a3c)
};
const tTop = new THREE.Color(), tBot = new THREE.Color(), tSun = new THREE.Color();
scene.fog = new THREE.Fog(0xdfeaf7, 300, 1100);
const clockEl = document.getElementById('clock');
const dir = new THREE.Vector3();

function setTime(hour) {
  const el = Math.sin(((hour - 6) / 12) * Math.PI);
  const az = ((hour - 6) / 12) * Math.PI;
  const elRad = (el * Math.PI) / 2;
  const horiz = Math.cos(elRad);
  dir.set(horiz * Math.cos(az), Math.sin(elRad), horiz * Math.sin(az));
  sunDisc.position.copy(dir).multiplyScalar(460);
  sun.position.copy(dir).multiplyScalar(300);
  sun.target.position.set(0, 0, 0);

  const dayF = THREE.MathUtils.clamp(el, 0, 1);
  const setF = THREE.MathUtils.clamp(1 - Math.abs(el) / 0.35, 0, 1);
  const night = el < -0.05;

  if (el > 0.2) {
    const k = THREE.MathUtils.clamp((el - 0.2) / 0.6, 0, 1);
    tTop.lerpColors(COL.setTop, COL.dayTop, k);
    tBot.lerpColors(COL.setBot, COL.dayBot, k);
  } else if (el > -0.15) {
    const k = THREE.MathUtils.clamp((el + 0.15) / 0.35, 0, 1);
    tTop.lerpColors(COL.nightTop, COL.setTop, k);
    tBot.lerpColors(COL.nightBot, COL.setBot, k);
  } else { tTop.copy(COL.nightTop); tBot.copy(COL.nightBot); }
  skyMat.uniforms.top.value.copy(tTop);
  skyMat.uniforms.bottom.value.copy(tBot);
  scene.fog.color.copy(tBot);

  tSun.lerpColors(COL.sunSet, COL.sunDay, THREE.MathUtils.clamp((el - 0.1) / 0.5, 0, 1));
  sun.color.copy(tSun);
  sun.intensity = dayF * 1.9 + setF * 0.4 + 0.05;
  sunDisc.material.color.copy(tSun);
  sunDisc.visible = el > -0.2;
  hemi.intensity = 0.15 + dayF * 0.7;
  ambient.intensity = night ? 0.12 : 0.18 + dayF * 0.15;
  starMat.opacity = THREE.MathUtils.clamp(-el * 2.2, 0, 0.9);
  renderer.toneMappingExposure = 0.9 + dayF * 0.25;

  const h = Math.floor(hour) % 24, m = Math.floor((hour % 1) * 60);
  let label = '夜晚';
  if (hour >= 5 && hour < 8) label = '日出';
  else if (hour >= 8 && hour < 16) label = '白天';
  else if (hour >= 16 && hour < 18) label = '黄昏';
  else if (hour >= 18 && hour < 20) label = '日落';
  clockEl.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${label}`;
}

// ---------- 景点文案 ----------
const DATA = {
  khufu: { tag: '世界奇迹', t: '胡夫金字塔', s: 'Great Pyramid of Khufu',
    d: '古埃及第四王朝法老胡夫的陵墓，是现存最大、唯一仍存的古代世界七大奇迹，约在公元前2560年完工，由约230万块巨石砌成。',
    m: [['建成', '约前2560'], ['原高', '146.6 米'], ['石块', '约 230 万块']] },
  khafre: { tag: '金字塔群', t: '卡夫拉金字塔', s: 'Pyramid of Khafre',
    d: '胡夫之子卡夫拉的金字塔，因建于更高地势、顶部保留部分外壳石，看上去常比胡夫金字塔更高。狮身人面像即属于其建筑群。',
    m: [['建成', '约前2570'], ['高度', '136.4 米'], ['特征', '顶部存外壳']] },
  menkaure: { tag: '金字塔群', t: '门卡乌拉金字塔', s: 'Pyramid of Menkaure',
    d: '吉萨三大金字塔中最小的一座，下部曾包覆红色阿斯旺花岗岩，是法老门卡乌拉的陵墓。',
    m: [['建成', '约前2510'], ['高度', '约 65 米'], ['规模', '三者最小']] },
  sphinx: { tag: '守护者', t: '狮身人面像', s: 'Great Sphinx of Giza',
    d: '以整块天然岩石雕成的狮身人面巨像，面朝正东迎接日出，被认为守护着整个吉萨陵区，面容可能取自法老卡夫拉。',
    m: [['长度', '约 73 米'], ['高度', '约 20 米'], ['朝向', '正东']] },
  obelisk: { tag: '石碑', t: '方尖碑', s: 'Obelisk',
    d: '由整块花岗岩雕成的锥顶石柱，顶部曾包金以反射阳光，用于祭祀太阳神拉，碑身常刻有象形文字铭文。',
    m: [['材质', '整块花岗岩'], ['碑顶', '锥形 Pyramidion'], ['用途', '崇拜太阳神']] },
  temple: { tag: '神庙', t: '列柱神庙', s: 'Temple Colonnade',
    d: '古埃及神庙以巨大的石质列柱大厅著称，柱头仿纸莎草与莲花，是祭司举行仪式、法老朝拜神明的圣地。',
    m: [['结构', '多柱大厅'], ['柱头', '纸莎草 / 莲花'], ['功能', '祭祀中心']] },
  nile: { tag: '生命之河', t: '尼罗河', s: 'The Nile',
    d: '世界最长河流之一，古埃及文明的命脉。每年泛滥带来肥沃淤泥，孕育农业，也是运送金字塔巨石的水上通道。',
    m: [['地位', '文明命脉'], ['泛滥', '带来沃土'], ['作用', '运石水道']] }
};

// ---------- 交互：点击景点 ----------
const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downXY = null;
renderer.domElement.addEventListener('pointerdown', e => { downXY = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!downXY) return;
  const moved = Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]);
  downXY = null;
  if (moved > 8) return;
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  ray.setFromCamera(pointer, camera);
  const hits = ray.intersectObjects(scene.children, true);
  for (const h of hits) {
    let o = h.object, key;
    while (o) { if (o.userData.key) { key = o.userData.key; break; } o = o.parent; }
    if (key && DATA[key]) { showPanel(key); return; }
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

// ---------- 控制条 ----------
const timeEl = document.getElementById('time');
const playBtn = document.getElementById('play');
let auto = false;
timeEl.addEventListener('input', () => { auto = false; playBtn.textContent = '▶'; setTime(+timeEl.value); });
playBtn.onclick = () => { auto = !auto; playBtn.textContent = auto ? '⏸' : '▶'; };
document.getElementById('reset').onclick = () => { camera.position.copy(homeCam); controls.target.set(0, 20, 0); };
document.getElementById('enter').onclick = () => document.getElementById('hint').classList.add('hide');

// ---------- 循环 ----------
setTime(12);
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = clock.getDelta();
  if (auto) {
    const h = (+timeEl.value + dt * 1.2) % 24;
    timeEl.value = h;
    setTime(h);
  }
  controls.update();
  renderer.render(scene, camera);
}
loop();
document.getElementById('loading').style.display = 'none';

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
