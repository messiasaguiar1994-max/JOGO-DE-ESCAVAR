import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Terra, N, xDe, zDe } from './terra.js';
import { Efeitos } from './efeitos.js';
import { criaStreamer } from './streamer.js';
import * as som from './sons.js';
import * as F from './falas.js';
import * as D from './diego.js';
import { PERSONAGENS, TEMAS } from './personagens.js';

const MINUTOS = 15;           // tempo de uma fase sem ajuda nenhuma
const QUILOS = 100000;        // peso da terra em cima do bicho
const KG_MOEDA = 600;         // cada moeda vale 600 kg, limpando ou sujando
const TETO = 35;              // no máximo 35% por minuto com presentes: a fase nunca acaba em menos de ~3 min
const kg = n => Math.round(n).toLocaleString('pt-BR') + ' kg';
// opções do link: ?user=perfil&auto=1&piloto=1  (extras: teste=1, leve=1, fps=60, musica=0)
const qs = new URLSearchParams(location.search), TESTE = qs.get('teste') === '1', LEVE = qs.get('leve') === '1', FPS = Number(qs.get('fps')) || 30, SRV = window.io ? window.io() : null;
let souVoz = true, iniciou = false, vistoFrase = '';
const $ = s => document.querySelector(s), R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), suave = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const pilhas = {}; const tira = (k, l, visto) => { let p = pilhas[k]; if (!p?.length) p = pilhas[k] = l.map((_, i) => i).sort(() => Math.random() - .5); const x = l[p.pop()]; if (visto) vistoFrase = x; return x; };

// quem existe no jogo: sempre na mesma ordem, começando da fase 1; o quadradinho só mostra quem é depois de achado
const TODOS = Object.keys(PERSONAGENS), sorteia = () => [...TODOS];
let ordem = sorteia(), pos_ = 0, quem = null, PG = null, tema = TEMAS.terra, PARTES = {}, ORDEM = [];
const zeraAlbum = () => { $('#achados').innerHTML = TODOS.map((_, i) => `<div id="a-${i}">?</div>`).join(''); $('#nomes').textContent = `0 de ${TODOS.length} encontrados`; }; zeraAlbum();

// ---------- cena
const rend = new THREE.WebGLRenderer({ antialias: !LEVE, powerPreference: 'high-performance' }); $('#cena').append(rend.domElement);
rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.12; rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFShadowMap; rend.shadowMap.autoUpdate = false;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 9 / 16, .3, 70); cena.background = new THREE.Color(0x9cc7d8); cena.fog = new THREE.Fog(0x9cc7d8, 16, 40);
const ceu = cena.background.clone(), campo = {}, NOITE = new THREE.Color(0x07050b);
const hemi = new THREE.HemisphereLight(0xdcefff, 0x7a5433, 1.55), sol = new THREE.DirectionalLight(0xffe2b4, 3.3); sol.position.set(-5, 8, 2.5); sol.castShadow = true; sol.shadow.mapSize.set(LEVE ? 512 : 1024, LEVE ? 512 : 1024); Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5.5, bottom: -5.5, near: 1, far: 20 }); sol.shadow.bias = -.0012; sol.shadow.normalBias = .03;
const foco = new THREE.SpotLight(0xfff0d0, 0, 22, .5, .65, 1.2); foco.position.set(2.5, 8, 5); const contra = new THREE.PointLight(0x6fa8ff, 0, 18, 1.2); contra.position.set(-4, 4, -5); cena.add(hemi, sol, foco, foco.target, contra);
const terra = new Terra(), ef = new Efeitos(cena, terra); cena.add(terra.malha);
const cenario = new THREE.Group(), cercaD = new THREE.Group(); cena.add(cenario); cenario.add(cercaD); // na revelação o cenário some no escuro (a câmera passa por onde ficam as árvores)
{ // campo em volta
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = '#7c8238'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { x.fillStyle = ['#8c9444', '#6b7430', '#97904c', '#5f6b2c', '#8b7a45'][i % 5]; x.globalAlpha = .35; const r = R(1, 9); x.beginPath(); x.ellipse(R(0, 512), R(0, 512), r, r * R(.3, 1), R(0, 3), 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.anisotropy = 4;
  const ch = new THREE.Mesh(new THREE.CircleGeometry(40, 40), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); ch.rotation.x = -Math.PI / 2; ch.position.y = .012; ch.receiveShadow = true; cena.add(ch); campo.chao = ch.material; campo.mapa = t;
  // escavação: estacas com corda, caixotes, pedras grandes
  const mad = new THREE.MeshStandardMaterial({ color: 0xa8743f, roughness: .9 }), cor = new THREE.MeshStandardMaterial({ color: 0xf2e2b8, roughness: .9 }), pts = [];
  for (const [a, b] of [[-3.2, -4.6], [0, -4.8], [3.6, -4.6], [3.75, -1.6], [3.75, 1.4], [3.6, 4.4]]) pts.push([a, b]); const esq = [[-3.2, -4.6], [-3.35, -1.6], [-3.35, 1.4], [-3.2, 4.4]];
  for (const l of [pts, esq]) l.forEach(([a, b], i) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(.055, .045, .95, 7), mad); e.position.set(a, .45, b); e.rotation.z = R(-.08, .08); e.castShadow = true; (a > 3.7 ? cercaD : cenario).add(e); const n = l[i + 1]; if (n) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a, .8, b), new THREE.Vector3((a + n[0]) / 2, .55, (b + n[1]) / 2), new THREE.Vector3(n[0], .8, n[1])); (a > 3.5 ? cercaD : cenario).add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, .016, 5), cor)); } });
  for (const [a, b, s, r] of [[4.7, -3.6, .95, .3], [5.3, -2.6, .7, .9], [4.85, -3.5, .55, .1]]) { const c = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), mad); m.castShadow = true; c.add(m); for (const y of [-.28, 0, .28]) { const f = new THREE.Mesh(new THREE.BoxGeometry(s * 1.04, s * .17, s * 1.04), new THREE.MeshStandardMaterial({ color: 0xc08a50, roughness: .9 })); f.position.y = y * s; c.add(f); } c.position.set(a, s * .4 + (s < .6 ? .76 : 0), b); c.rotation.y = r; cenario.add(c); }
  const pg = new THREE.DodecahedronGeometry(1, 0), pm = new THREE.MeshStandardMaterial({ color: 0x8f8778, roughness: .95 }); for (let i = 0; i < 16; i++) { const a = R(0, 6.28), d = R(6, 13), p = new THREE.Mesh(pg, pm); p.position.set(Math.cos(a) * d, .1, Math.sin(a) * d - 2); p.scale.set(R(.2, .8), R(.2, .5), R(.2, .8)); p.rotation.y = a * 3; if (!(p.position.x > 2.6 && p.position.x < 7 && p.position.z > -5.5 && p.position.z < 3.5)) cenario.add(p); /* nunca em cima dos caixotes nem da escavadeira */ }
  const tr = new THREE.MeshStandardMaterial({ color: 0x5b4028, roughness: 1 }), cp = [0x5f8a34, 0x4d7a30, 0x76963a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true })); campo.copas = cp; campo.cores = cp.map(m => m.color.clone()); for (let i = 0; i < 13; i++) { const g = new THREE.Group(), t2 = new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, 1.6, 6), tr); t2.position.y = .8; g.add(t2); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(R(.7, 1.1), 1), cp[(i + k) % 3]); c.position.set(R(-.5, .5), 1.9 + k * .45, R(-.5, .5)); g.add(c); } g.position.set(-11 + i * 1.8 + R(-.5, .5), 0, -9 - R(0, 4)); g.scale.setScalar(R(.9, 1.5)); cenario.add(g); }
}
let larg = 0;
function tamanho() { const h = innerHeight, w = innerWidth, W = Math.min(w, h * 9 / 16), H = W * 16 / 9; $('#palco').style.width = W + 'px'; $('#palco').style.height = H + 'px'; document.documentElement.style.setProperty('--u', W / 100 + 'px'); larg = W; rend.setPixelRatio(Math.min(devicePixelRatio, 1.5) * qual); rend.setSize(W, H); cam.setViewOffset(W, H, 0, -H * .11, W, H); ef.uPx.value = H * rend.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); }
let qual = LEVE ? .7 : 1; addEventListener('resize', tamanho); tamanho();

// ---------- bicho
let bicho, mix, acoes = {}, estado = 'espera';
let prog = 0, orc = 0, bonus = 0, achados = [], pressao = 0, pontos = 0, nivel = 1, cont = 0;
const prontos = {}, carregador = new GLTFLoader(), eul = new THREE.Euler(), vv = new THREE.Vector3();
const gira = r => new THREE.Quaternion().setFromEuler(eul.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180, 'XYZ'));
function encaixa(p, rot, escala, y) { // põe o bicho no centro, encostado no chão, e guarda essa posição
  const o = p.raiz, b = new THREE.Box3(); o.position.set(0, 0, 0); o.quaternion.copy(gira(rot)); o.scale.setScalar(escala); o.updateMatrixWorld(true);
  o.traverse(m => { if (m.isMesh && m.visible) for (let i = 0, q = m.geometry.attributes.position; i < q.count; i += 5) { m.getVertexPosition(i, vv); b.expandByPoint(vv.applyMatrix4(m.matrixWorld)); } });
  const c = b.getCenter(new THREE.Vector3()); return { pos: new THREE.Vector3(.3 - c.x, y - b.min.y, -c.z), quat: o.quaternion.clone(), escala };
}
const poe = (o, a) => { o.position.copy(a.pos); o.quaternion.copy(a.quat); o.scale.setScalar(a.escala); o.updateMatrixWorld(true); };
function carrega(k) {
  return prontos[k] ??= (async () => {
    const C = PERSONAGENS[k], g = await carregador.loadAsync(`modelos/${k}.glb`), p = { raiz: g.scene, acoes: {}, ocultos: [] }; p.mix = new THREE.AnimationMixer(g.scene);
    for (const a of g.animations) p.acoes[a.name.replace('Armature|', '')] = p.mix.clipAction(a); p.clip = p.acoes[Object.keys(p.acoes).find(n => n.includes(C.clip))];
    g.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; if (C.esconde?.test(m.name)) { p.ocultos.push(o); o.visible = false; m.depthWrite = false; o.frustumCulled = false; return; }
      o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (C.recorta && m.transparent || m.alphaTest) { m.transparent = false; m.depthWrite = true; m.alphaTest = C.recorta || .5; } if (C.brilho) m.emissiveIntensity = C.brilho; if (!m.userData.ok) { m.userData.ok = 1; terra.encarde(m); } });
    p.clip.play(); p.mix.setTime(C.t); if (k === 'triceratops') { g.scene.position.y = .83; } else { p.vivo = encaixa(p, C.vivo.rot, C.vivo.escala, C.vivo.y); p.enterrado = encaixa(p, C.rot, C.escala, C.y ?? .03); poe(g.scene, p.enterrado); }
    p.raiz.updateMatrixWorld(true); const B0 = terra.B.slice(), c0 = terra.corpo; terra.mede(g.scene); p.B = terra.B.slice(); p.corpo = terra.corpo; terra.B.set(B0); terra.corpo = c0; g.scene.visible = false; bichos.add(g.scene); return p;
  })();
}
const bichos = new THREE.Group(); cena.add(bichos);
// show da revelação: cada um se exibe do seu jeito, girando em volta do próprio centro
const eixo = new THREE.Vector3(), SHOW = {
  livro: t => ({ y: .05 + Math.sin(t * 1.5) * .32, x: Math.sin(t * .75) * .5, roll: Math.sin(t * 1.5 + .6) * .24, pitch: Math.sin(t * 1.1) * .16, yaw: Math.sin(t * .75) * .45 + volta(t, 7.2, 2.2), s: 1 + Math.max(0, Math.sin(t * 3)) * .035 }),
  fenix: t => ({ y: -.1 + Math.sin(t * 1.3) * .32, x: Math.sin(t * .95) * .75, z: Math.sin(t * 1.9) * .5, roll: Math.cos(t * .95) * -.42, pitch: Math.sin(t * 1.3) * .2, yaw: Math.cos(t * .95) * .45 + volta(t, 7.4, 2) }),
  dragao: t => ({ y: -.1 + Math.sin(t * 1.1) * .32, x: Math.sin(t * .85) * .65, z: Math.sin(t * 1.7) * .55, roll: Math.cos(t * .85) * -.38, pitch: Math.sin(t * 1.1 + 1) * .24, yaw: Math.cos(t * .85) * .4 + volta(t, 7.6, 2.2) }),
  robo: t => { const p = t * 4.2; return { y: Math.abs(Math.sin(p)) * .28, x: Math.sin(p / 2) * .45, roll: Math.sin(p / 2) * .2, yaw: Math.sin(p / 2) * .4 + volta(t, 5.6, 1) + volta(t, 9.6, 1), pitch: Math.sin(p) * .06 }; },
  cogumelo: t => { const p = t * 4.6, a = Math.abs(Math.sin(p)); return { y: a * .55, x: Math.sin(p / 2) * .35, roll: Math.sin(p) * .13, yaw: Math.sin(p / 2) * .35 + volta(t, 5.2, .9) + volta(t, 9.4, .9), sy: 1 + (a - .45) * .16, sx: 1 - (a - .45) * .1 }; },
  triceratops: () => ({}),
}, volta = (t, ini, dur) => suave((t - ini) / dur) * Math.PI * 2;
function exibe(k, t) { // t em segundos desde que acordou; k = 0 a 1 (entra e sai de mansinho)
  if (k <= 0) { bichos.position.set(0, 0, 0); bichos.quaternion.identity(); bichos.scale.setScalar(1); return; }
  const m = { x: 0, y: 0, z: 0, roll: 0, pitch: 0, yaw: 0, s: 1, sx: 1, sy: 1, ...SHOW[quem](t) }, chao = PERSONAGENS[quem].vivo?.y < .3; eixo.set(.3, chao ? 0 : 1.4, 0); bichos.quaternion.setFromEuler(eul.set(m.pitch * k, m.yaw, m.roll * k, 'YXZ')); const S = q => 1 + (m.s * q - 1) * k; bichos.scale.set(S(m.sx), S(m.sy), S(m.sx));
  vv.copy(eixo).multiply(bichos.scale).applyQuaternion(bichos.quaternion); bichos.position.set(eixo.x - vv.x + m.x * k, eixo.y - vv.y + m.y * k, eixo.z - vv.z + m.z * k);
}
function deita() { mix.stopAllAction(); const a = PG.clip; a.reset(); a.timeScale = 1; a.play(); mix.setTime(PERSONAGENS[quem].t); a.paused = true; PG.ocultos.forEach(o => { o.visible = false; }); if (PG.enterrado) poe(bicho, PG.enterrado); bicho.updateMatrixWorld(true); }
function pintaTema(T) { // troca o cenário
  tema = T; terra.pinta(T); ef.pinta(T); ceu.set(T.ceu); campo.chao.map = T.campo ? null : campo.mapa; campo.chao.color.set(T.campo || 0xffffff); campo.chao.needsUpdate = true; const neve = T === TEMAS.neve; campo.copas.forEach((m, i) => { m.color.copy(campo.cores[i]); if (T !== TEMAS.terra) m.color.lerp(vcor.set(neve ? 0xf4f8fc : T.campo), neve ? .8 : .5); });
  for (const k of ['tiktok', 'dino']) TIPOS[k].nome = k === 'dino' ? 'Bolona' : 'Balde'; desenhaMenu();
}
const vcor = new THREE.Color();
let listas = {}, vistos = {}, marcos = {};
async function novaFase(k = ordem[pos_]) {
  estado = 'espera_modelo'; vistoFrase = ''; const p = await carrega(k); if (PG) PG.raiz.visible = false; quem = k; PG = p; bicho = p.raiz; bicho.visible = true; mix = p.mix; acoes = p.acoes; const C = PERSONAGENS[k];
  PARTES = {}; for (const n in C.partes) PARTES[n] = C.partes[n][0]; ORDEM = Object.keys(PARTES); for (const n in somaParte) delete somaParte[n];
  pintaTema(TEMAS[C.tema]); deita(); terra.B.set(p.B); terra.corpo = p.corpo; terra.enterra(); terra.u.uPuro.value = 0; ef.planta();
  listas = {}; for (const k of ORDEM) listas[k] = terra.corpo.filter(i => PARTES[k](xDe(i), zDe(i))); vistos = {}; marcos = {}; prog = 0; orc = bonus = 0; estado = 'limpa'; alvo = null; rend.shadowMap.needsUpdate = true; atualizaHud(); $('#palco').classList.remove('cine'); maior = 0; olhoA.copy(olho); ef.lanca.visible = true;
  pendente.splice(0).forEach(presente); setTimeout(() => carrega(ordem[pos_ + 1] || TODOS[0]), 15000); // já vai buscando o próximo
}

// ---------- Diego
const diego = criaStreamer({}); let fala = null, filaFala = [], proxFala = 6;
const voz = () => speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang)).sort((a, b) => (/BR/i.test(b.lang) + /natural|google|antonio|daniel/i.test(b.name) * 2) - (/BR/i.test(a.lang) + /natural|google|antonio|daniel/i.test(a.name) * 2))[0];
const palavras = t => tema.palavra === 'terra' ? t : t.replace(/\b(terra|lama)\b/g, tema.palavra);
// humor: -1 emburrado … 1 radiante; volta pro normal aos poucos
let humor = 0; const VOZ = { feliz: [1.18, 1.16], triste: [.86, .94], susto: [1.25, 1.22], curioso: [1.06, 1.02] };
function diz(txt, prio = 0, emo = '') { txt = palavras(txt); if (prio === 0 && (fala || filaFala.length)) return; const nova = { txt, prio, emo, t: performance.now() }; if (prio >= 2) pedeVoz(nova); filaFala.push(nova); filaFala.sort((a, b) => b.prio - a.prio || a.t - b.t); filaFala.length = Math.min(filaFala.length, 5); falaProx(); }
function pedeVoz(f) { // pede o áudio adiantado, pra não ter silêncio entre uma fala e outra
  if (!SRV || !souVoz) return Promise.resolve(null);
  return f.voz = new Promise(ok => { const t = setTimeout(() => ok(null), 20000); SRV.emit('voz', { txt: f.txt, emo: f.emo }, async u => { try { ok(u ? await som.abreVoz(await (await fetch(u)).arrayBuffer()) : null); } catch { ok(null); } clearTimeout(t); }); });
}
function falaProx() {
  const ag = performance.now(); filaFala = filaFala.filter(f => f.prio >= 3 || ag - f.t < 9000); // comentário velho não faz mais sentido
  if (fala || !filaFala.length) return; const f = fala = filaFala.shift(); window.ultimaFala = f.txt; const fim = () => { if (fala !== f) return; fala = null; diego.fala(false); som.abaixa(false); proxFala = R(6, 11); setTimeout(falaProx, 250); }, dur = 900 + f.txt.length * 68;
  if (SRV) { // voz do servidor (Fish): o Diego só mexe a boca quando o áudio chega
    if (!souVoz) return setTimeout(fim, dur); if (f.emo) diego.reage(f.emo);
    (f.voz || pedeVoz(f)).then(b => { if (fala !== f) return; if (!b) return setTimeout(fim, 900); diego.fala(true); som.abaixa(true); som.tocaVoz(b, fim); setTimeout(fim, b.duration * 1000 + 1500); }); return; }
  diego.fala(true); if (f.emo) diego.reage(f.emo); som.abaixa(true);
  try { const u = new SpeechSynthesisUtterance(f.txt); u.lang = 'pt-BR'; const v = voz(); if (v) u.voice = v; [u.pitch, u.rate] = VOZ[f.emo] || [1, 1.08]; u.onend = fim; f.u = u; speechSynthesis.speak(u); setTimeout(() => { if (!speechSynthesis.speaking) fim(); }, dur); setTimeout(fim, dur * 2 + 2500); } catch { setTimeout(fim, dur); }
}

// ---------- fila de efeitos (cada um vale uma parte da fase; ajuda grande é dividida pra não abrir rápido demais)
const TIPOS = {
  rosa: { nome: 'Superjato', moeda: 1 }, gg: { nome: 'Estouro', moeda: 1 }, finger: { nome: 'Escova', moeda: 5 }, rosquinha: { nome: 'Sugador', moeda: 30 }, capivara: { nome: 'Onda', moeda: 30 }, chapeu: { nome: 'Escavadeira', moeda: 99, tudo: 1 },
  tiktok: { nome: 'Balde de lama', moeda: 1, suja: 1, kg: 600 }, dino: { nome: 'Chuva de lama', moeda: 10, suja: 1, kg: 6000 },
};
for (const [k, T] of Object.entries(TIPOS)) { T.img = k; T.kg ??= T.moeda * KG_MOEDA; T.pct = T.kg / QUILOS * 100; }
function desenhaMenu() { $('#menu').innerHTML = Object.values(TIPOS).map(T => `<div class="${T.suja ? 'suja' : ''}"><img src="img/g_${T.img}.webp" alt=""><p>${T.nome}<b>${T.tudo ? 'Revela tudo!' : (T.suja ? '+' : '−') + kg(T.kg)}</b></p></div>`).join(''); }
// UMA fila só: o próximo presente entra quando o anterior termina. Os grandes (30 moedas ou mais) passam na frente dos pequenos, mas também esperam a vez.
const historia = new Map(); // quem ajudou e quem sujou nesta live
const GRANDE = 30, fila = []; let at = null, espera = 0;
function enfileira(e) {
  const igual = fila.find(o => o.tipo === e.tipo && o.nome === e.nome); if (igual) { igual.qtd += e.qtd; igual.um = igual.um || e.um; return; } // mesma pessoa, mesmo presente: soma
  const g = TIPOS[e.tipo].moeda >= GRANDE, k = g ? fila.findIndex(o => TIPOS[o.tipo].moeda < GRANDE) : -1; if (k >= 0) fila.splice(k, 0, e); else fila.push(e);
}
export function presente({ tipo, nome = 'Amigo', falado = '', foto = '', qtd = 1, um = true, contado = false }) {
  const T = TIPOS[tipo]; if (!T || estado !== 'limpa') { if (T) pendente.push({ tipo, nome, falado, foto, qtd, um, contado }); return; }
  enfileira({ tipo, nome, falado: falado || nome, foto, qtd, um });
  if (!T.suja && um && !contado) { pontos += T.moeda * qtd; const nv = pontos >= 300 ? 4 : pontos >= 100 ? 3 : pontos >= 25 ? 2 : 1; if (nv > nivel) { nivel = nv; ef.corLanca.color.set([0, 0x7b5cff, 0x1f9fe0, 0xff3b6b, 0xffb81f][nv]); setTimeout(() => { som.descoberta(); diz(F.FERRAMENTA[nv], 2); }, 3500); } }
}
const pendente = [];
function rosto(el, nome, foto) { let h = 0; for (const c of nome) h = (h * 31 + c.charCodeAt(0)) % 360; el.style.background = `hsl(${h} 62% 46%)`; el.style.backgroundSize = 'cover'; el.textContent = foto ? '' : nome[0].toUpperCase(); if (foto) el.style.backgroundImage = `url("${foto.replace(/["\\\n]/g, '')}")`; }
let tQuem = 0;
function mostraQuem(e, suja) { const q = $('#quem'); rosto(q.querySelector('.foto'), e.nome, e.foto); q.querySelector('b').textContent = e.nome; const i = q.querySelector('i'); i.textContent = ''; const im = new Image(); im.src = `img/g_${e.tipo}.webp`; i.append(im, e.qtd > 1 ? ` ${e.qtd}x` : ''); q.querySelector('u').textContent = TIPOS[e.tipo].tudo ? 'Revela tudo!' : (suja ? '+' : '−') + kg(TIPOS[e.tipo].kg * e.qtd); q.classList.toggle('suja', !!suja); q.classList.add('on'); tQuem = 999; }
function pontoSujo(k = 40, r = 0) { let b = null, m = 0; for (let j = 0; j < k; j++) { const i = Math.random() * N | 0, s = terra.sobra(i) + (r && terra.B[i] > .06 ? .2 : 0); if (terra.H0[i] > .1 && s > m) { m = s; b = i; } } return b === null ? { x: .3, z: 0 } : { x: xDe(b), z: zDe(b) }; }
// onde vale a pena abrir um buraco: tem bicho por baixo, ainda coberto (a última parte fica pro fim)
function pontoPromissor() {
  const ult = PARTES[ORDEM.at(-1)], falta = ORDEM.slice(0, -1).some(k => (somaParte[k]?.sobra ?? 1) > .06); let b = null, m = -9;
  for (let j = 0; j < 220; j++) { const i = terra.corpo[Math.random() * terra.corpo.length | 0], x = xDe(i), z = zDe(i), cobre = terra.dados[i * 4] - terra.B[i]; if (cobre < .06 || (falta && ult(x, z))) continue; const v = terra.B[i] * .6 - Math.abs(cobre - .3) - Math.hypot(x - mira.x, z - mira.z) * .12 + Math.random() * .15; if (v > m) { m = v; b = { x, z }; } }
  return b || pontoSujo(200);
}
// o lugar mais limpo de todos: é onde a lama dói mais
function pontoCavado(r) {
  let b = null, m = -1; for (let j = 0; j < 90; j++) { const i = Math.random() < .7 ? terra.corpo[Math.random() * terra.corpo.length | 0] : Math.random() * N | 0; if (terra.H0[i] < .3) continue; const x = xDe(i), z = zDe(i); let s = 0; terra.area(x, z, r, k => { s += terra.H0[k] - terra.dados[k * 4] + (terra.B[k] > .06 ? terra.dados[k * 4 + 1] * .5 : 0); }); s += Math.random() * .02; if (s > m) { m = s; b = { x, z }; } } return b || { x: .3, z: 0 };
}
function completa(p, falta, r) { for (let k = 0; k < 40 && falta > terra.total * .0004; k++) { const a = R(0, 6.28), d = k ? r * R(0, .5 + k * .035) : 0; falta -= terra.suja(clamp(p.x + Math.cos(a) * d, -2.6, 3), clamp(p.z + Math.sin(a) * d, -4, 4), r, Math.min(falta, Math.max(falta * .4, terra.total * .003))); } }
function sujaTela(n) { // respingos na "lente", atrás do cardápio; escorrem e somem
  const cor = '#' + new THREE.Color(...tema.lama.map(v => v * .42)).convertLinearToSRGB().getHexString(THREE.LinearSRGBColorSpace);
  for (let k = 0; k < n; k++) { const d = document.createElement('i'), s = R(5, n > 6 ? 24 : 14), b = () => R(34, 66) | 0; d.style.cssText = `position:absolute;left:${R(-4, 92)}%;top:${R(34, 90)}%;width:calc(var(--u)*${s});height:calc(var(--u)*${s * R(.8, 1.2)});background:${cor};border-radius:${b()}% ${b()}% ${b()}% ${b()}%/${b()}% ${b()}% ${b()}% ${b()}%;box-shadow:inset calc(var(--u)*-1) calc(var(--u)*-1.4) 0 rgba(0,0,0,.22),inset calc(var(--u)*.8) calc(var(--u)*.8) calc(var(--u)*.6) rgba(255,255,255,.16)`; $('#lente').append(d);
    d.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.15)', opacity: 1, offset: .05 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { transform: `translateY(${R(20, 60)}%) scale(.85,1.35)`, opacity: 0 }], { duration: R(1800, 3000), delay: R(0, 140), fill: 'backwards' }).onfinish = () => d.remove(); }
}
function pontoLimpo() { for (let j = 0; j < 200; j++) { const i = terra.corpo[Math.random() * terra.corpo.length | 0]; if (terra.mostra(i)) return { x: xDe(i), z: zDe(i) }; } const i = terra.corpo[Math.random() * terra.corpo.length | 0]; return { x: xDe(i), z: zDe(i) }; }
function agradece(e, T) {
  const h = historia.get(e.nome) || { limpa: 0, suja: 0, ult: '' }, n = e.falado || e.nome, muitos = fila.length > 3, f = (k, l) => tira(k, l)(n); let txt, emo;
  if (T.suja) { emo = e.tipo === 'dino' || e.qtd >= 5 ? 'susto' : 'triste'; humor = Math.max(-1, humor - (emo === 'susto' ? 1 : .6));
    txt = muitos ? f('sc', F.SUJOU_CURTO) : h.ult === 'limpa' ? f('tr', D.TRAIU) : h.suja && Math.random() < .7 ? f('sn', D.SUJOU_DE_NOVO) : emo === 'susto' ? f('sm', D.SUJOU_MUITO) : f('sj', D.SUJOU); h.suja++; h.ult = 'suja'; }
  else { emo = 'feliz'; humor = Math.min(1, Math.max(0, humor) + (T.moeda >= GRANDE ? 1 : .45));
    txt = D.FERRAMENTA_NOVA[e.tipo] ? f('fn' + e.tipo, D.FERRAMENTA_NOVA[e.tipo]) : muitos ? f('lc', F.LIMPOU_CURTO) : h.ult === 'suja' ? f('ar', D.ARREPENDEU) : h.limpa > 1 && Math.random() < .5 ? f('pa', D.PARCEIRO) : f('aj', D.AJUDOU); h.limpa++; h.ult = 'limpa'; }
  if (historia.size > 800) historia.clear(); historia.set(e.nome, h); diz(txt, 3, emo);
}
function comecaEfeito(e) {
  if (e.tipo === 'chapeu' && e.qtd > 1) { fila.unshift({ ...e, qtd: e.qtd - 1 }); e = { ...e, qtd: 1 }; } // cada chapéu revela um personagem: o resto fica pros próximos
  const T = TIPOS[e.tipo], n = e.qtd, pct = T.pct * n; e.t = 0; e.total = pct / 100 * terra.total; e.feito = 0; at = e; const seg = pct / TETO * 60; // ajuda grande demora mais: assim a fase não abre num estalo
  if (e.um) { mostraQuem(e, T.suja); agradece(e, T); }
  if (e.tipo === 'rosa') { e.dur = Math.max(4, seg); e.tp = 0; perto = e.dur; camLonge = 0; }
  if (e.tipo === 'gg') { // estouro: cai a bolinha, tic tic, BUM: abre um buraco de uma vez
    const nb = Math.min(n, 10); e.passo = nb > 1 ? Math.max(.55, Math.min(1.1, seg / nb)) : 0; e.dur = 3.3 + e.passo * (nb - 1); e.bombas = Array.from({ length: nb }, (_, i) => ({ t0: i * e.passo, p: null, foi: 0 })); camLonge = 0; }
  if (e.tipo === 'finger') { e.voltas = Math.max(1, Math.round(seg / 5.5)); e.dur = e.voltas * 5.5; e.v = -1; }
  if (e.tipo === 'capivara') { e.voltas = Math.max(1, Math.round(seg / 7)); e.dur = e.voltas * 7; e.v = -1; }
  if (e.tipo === 'rosquinha') { e.dur = seg; alvo = null; }
  if (e.tipo === 'chapeu') { e.ini = [0]; for (let j = 0; j < CONCHADAS; j++) e.ini.push(e.ini[j] + Math.max(.62, 1.75 - j * .16)); e.dur = e.ini[CONCHADAS]; e.v = -1; e.total = 0; ef.maq.visible = true; cercaD.visible = false; ef.concha.scale.setScalar(1.75); som.motorSom('escavadeira', 1); }
  if (['finger', 'rosquinha', 'capivara', 'chapeu'].includes(e.tipo)) { const f = $('#ferr'); f.querySelector('b').textContent = T.nome; f.classList.add('on'); som.descoberta(); }
  if (T.suja) { $('#barra').classList.add('piora'); setTimeout(() => $('#barra').classList.remove('piora'), 5000); camLonge = 0; }
  if (e.tipo === 'tiktok') { e.vezes = Math.min(5, Math.ceil(n / 3)); e.dur = 3.1 * e.vezes; e.v = -1; e.tam = Math.min(1.9, 1.15 + n * .07); }
  if (e.tipo === 'dino') { e.vezes = Math.min(5, n); e.dur = 2.6 + 2.5 * e.vezes + 1; e.v = -1; e.caiu = 0; camLonge = 1.5; som.tremor(); }
}
const CONCHADAS = 13;
const melhorX = () => { let m = -1, b = .3; for (const x of [-1.3, -.4, .5, 1.4]) { let s = 0; for (let i = 0; i < N; i += 3) if (Math.abs(xDe(i) - x) < 1) s += terra.sobra(i); if (s > m) { m = s; b = x; } } return b; }, pc = new THREE.Vector3();
function guardaFerramentas() { cercaD.visible = true; ef.concha.userData.sobe = 0; ef.concha.scale.setScalar(1); ef.baldeEm(false); ef.bolona(false); if (ef.bb) ef.bb.forEach((_, i) => ef.bomba(i)); ef.escova.visible = ef.onda.visible = ef.surf.visible = ef.maq.visible = false; ef.aspira(null, null, false); som.motorSom(null); $('#ferr').classList.remove('on'); }
function fechaEfeito() { if (at && TIPOS[at.tipo].moeda >= 5 && !TIPOS[at.tipo].suja && !TIPOS[at.tipo].tudo && !fila.length) diz(tira('dp', D.DEPOIS), 2, 'curioso'); at = null; espera = 0; tQuem = .1; }
function passoEfeitos(dt) {
  {
    if (!at) { // espera o Diego terminar de agradecer (no máximo 6 s) e dá uma respirada antes do próximo
      espera += dt; const agradecendo = fala?.prio === 3 || filaFala.some(f => f.prio === 3); if (agradecendo && espera < (SRV ? 11 : 6)) { tQuem = .2; return; } if (!fila.length || espera < .7) return; espera = 0; comecaEfeito(fila.shift());
    }
    const e = at; e.t += dt; const k = clamp(e.t / e.dur);
    $('#ferr i').style.transform = `scaleX(${(1 - k).toFixed(3)})`;
    if (e.tipo === 'gg') e.bombas.forEach((o, i) => { const q = e.t - o.t0; if (q < 0 || o.foi) return; if (!o.p) { o.p = pontoPromissor(); perto = 4; } if (q < 3) Object.assign(olha, o.p, { t: .5 });
        const h = terra.toque(o.p.x, o.p.z), cai = clamp(q / .75), pulo = q > .75 && q < 1.25 ? Math.sin((q - .75) / .5 * Math.PI) * .32 : 0; if (cai >= 1 && !o.bateu) { o.bateu = 1; som.splat(.25); }
        if (q > 1.25 && q < 2.4 && Math.floor(q * 5) !== o.tic) { o.tic = Math.floor(q * 5); som.tique(q); }
        ef.bomba(i, o.p.x, h + .2 + (1 - cai * cai) * 5 + pulo, o.p.z, q > 1.25 ? 1 + .16 * Math.abs(Math.sin(q * q * 9)) : 1, q);
        if (q >= 2.4) { o.foi = 1; ef.bomba(i); const cada = e.total / e.bombas.length; let falta = cada; for (let r = .33; r < .8 && falta > cada * .04; r += .09) falta -= terra.cava(o.p.x, o.p.z, r, falta * 1.15, true); e.feito += cada - Math.max(0, falta); som.estouro(); treme = Math.max(treme, .55); ef.estouro(o.p.x, h, o.p.z); } });
    if (e.tipo === 'finger') { const v = Math.min(e.voltas - 1, e.t / 5.5 | 0), f = e.t / 5.5 - v; if (v !== e.v) { e.v = v; e.x = melhorX(); ef.escova.visible = true; camLonge = 5.5; } const z = -3.75 + 7.8 * f; let h = 0; for (let x = -1.2; x <= 1.21; x += .2) for (let q = -.63; q <= .64; q += .09) h = Math.max(h, terra.solo(e.x + x, z + q) + Math.sqrt(.66 * .66 - q * q) - .02); e.h = e.h === undefined || h > e.h ? h : e.h + (h - e.h) * Math.min(1, dt * 5); /* o rolo sobe por cima de tudo que é duro */ ef.escova.position.set(e.x + Math.sin(e.t * 6) * .08, e.h, z); ef.rolo.rotation.x += dt * 13; for (let x = -.95; x <= .95; x += .38) e.feito += terra.cava(e.x + x, z, .42, e.total * dt / e.dur / 5); for (let q = 0; q < 3; q++) ef.pingo(e.x + R(-1.1, 1.1), Math.max(.1, e.h - .5), z + R(-.3, .3), Math.random() < .4 ? 'agua' : 'lama', { x: 0, z: -1.5 }); if ((e.s = (e.s || 0) + dt) > .11) { e.s = 0; som.escova(); if (Math.random() < .3) ef.torrao(e.x + R(-1, 1), Math.max(.1, e.h - .5), z, R(.05, .1)); } }
    if (e.tipo === 'capivara') { const v = Math.min(e.voltas - 1, e.t / 7 | 0), f = e.t / 7 - v; if (v !== e.v) { e.v = v; ef.onda.visible = ef.surf.visible = true; som.onda(); camLonge = 7; } const z = -6.5 + 12.4 * f; ef.onda.position.set(.3, 0, z); ef.uO.t.value = e.t; ef.uO.op.value = clamp((1 - f) * 6) * clamp(f * 8); ef.surf.position.set(.3 + Math.sin(e.t * 1.7) * 1.4, 2.35 + Math.sin(e.t * 4) * .14, z + .7); ef.surf.material.rotation = Math.sin(e.t * 1.7) * -.22; ef.surf.material.opacity = ef.uO.op.value; for (let x = -2.4; x <= 3; x += .55) e.feito += terra.cava(x, z + .3, .62, e.total * dt / (e.dur * .68) / 10); for (let q = 0; q < 7; q++) ef.pingo(R(-2.8, 3.2), 1 + Math.random(), z + .9, Math.random() < .25 ? 'nevoa' : Math.random() < .5 ? 'lama' : 'agua', { x: 0, z: 2.2 }); if (Math.random() < dt * 9) ef.torrao(R(-2, 2.5), 1, z + .6, R(.06, .13), 3); }
    if (e.tipo === 'chapeu') { // escavação relâmpago: cada conchada é maior e mais rápida que a outra, e a cara fica pro fim
      let v = 0; while (v < CONCHADAS - 1 && e.t >= e.ini[v + 1]) v++; const D = e.ini[v + 1] - e.ini[v], f = clamp((e.t - e.ini[v]) / D), fim = v >= CONCHADAS - 3; camLonge = Math.max(camLonge, .5);
      if (v !== e.v) { e.v = v; e.bateu = e.jogou = 0; let b = { x: .3, z: 2 }, m = -1; for (let j = 0; j < 60; j++) { const p = pontoSujo(12), x = clamp(p.x, -2.1, 2.5), z = clamp(p.z, -3.5, 3.5); if (!fim && PARTES[ORDEM.at(-1)](x, z)) continue; let s = 0; terra.area(x, z, 1.1, i => { s += terra.sobra(i); }); if (s > m) { m = s; b = { x, z }; } } e.p = b; e.r = 1.35 + v * .05; e.de = e.ate || { x: 3.4, y: 3.2, z: .4 }; e.y = terra.toque(b.x, b.z) + .4; }
      const A = f < .32 ? (f / .32) ** 2 : 1, B = clamp((f - .32) / .3), C = suave((f - .62) / .38), x = e.p.x + .7 - B * 1.3, chao = Math.max(.45, terra.toque(x, e.p.z) + .35); e.y += (chao - e.y) * Math.min(1, dt * 14);
      if (f < .32) pc.set(e.de.x + (x - e.de.x) * A, e.de.y + (e.y - e.de.y) * A, e.de.z + (e.p.z - e.de.z) * A); else pc.set(x + (3.2 - x) * C * .75, e.y + 2.1 * Math.sin(C * 1.6), e.p.z + (1.2 - e.p.z) * C * .5);
      ef.braco(pc, f < .32 ? .5 : f < .62 ? .5 - B * .8 : -.3 + suave((f - .85) / .15) * 1.7, f < .32 ? 0 : f < .85 ? Math.max(.3, B) : 1 - (f - .85) / .15); e.ate = { x: pc.x, y: pc.y, z: pc.z };
      if (f >= .32 && f < .7) terra.arranca(e.p.x, e.p.z, e.r * (.55 + .45 * clamp((f - .32) / .25)), Math.min(1, dt * 13 / D));
      if (f >= .32 && !e.bateu) { e.bateu = 1; som.torrao(); som.splat(.5); treme = .55; for (let j = 0; j < 20; j++) { const a = R(0, 6.28), d = R(.1, e.r); ef.torrao(e.p.x + Math.cos(a) * d, e.y + .1, e.p.z + Math.sin(a) * d, R(.07, .24), 4.4); } for (let j = 0; j < 16; j++) ef.pingo(e.p.x + R(-1, 1), e.y, e.p.z + R(-1, 1), j % 2 ? 'po' : 'lama'); }
      if (f > .5 && !e.jogou) { e.jogou = 1; som.torrao(); if (fim) som.descoberta(); for (let j = 0; j < 10; j++) ef.torrao(e.p.x + R(-.8, .8), e.y, e.p.z + R(-.8, .8), R(.05, .15), 3.6); }
      som.motorSom('escavadeira', .5 + v * .12); if (k >= 1) { fechaEfeito(); revela(); return; } }
    if (e.tipo === 'tiktok') { // balde gigante: chega, vira e despeja em cima da parte mais limpa
      const v = Math.min(e.vezes - 1, e.t / 3.1 | 0), q = e.t - v * 3.1, cada = e.total / e.vezes; if (v !== e.v) { e.v = v; e.p = pontoCavado(.6); e.posto = 0; e.foi2 = 0; som.assobio(); } Object.assign(olha, e.p, { t: .4 }); perto = Math.max(perto, .5);
      const entra = suave(q / .55), sai = suave((q - 2.55) / .5), vira = suave((q - .5) / .4) * (1 - suave((q - 2.3) / .3)), cai = q > .85 && q < 2.35, h = terra.toque(e.p.x, e.p.z); let hB = h; for (let a = 0; a < 6.2; a += .4) for (const r of [.4, .8, 1.1]) hB = Math.max(hB, terra.solo(e.p.x + .55 * e.tam + Math.cos(a) * r * e.tam, e.p.z + Math.sin(a) * r * e.tam) - .75); /* o balde passa por cima do que for alto */
      ef.baldeEm(true, e.p.x + .55 * e.tam + (1 - entra) * 3 + sai * 3.5, hB + 1.5 + (1 - entra) * 3 + sai * 3, e.p.z, vira * 1.95, e.tam, cai, e.p.x, h, e.p.z, q);
      if (cai) { const m = cada * dt / 1.4; e.posto += m; terra.mancha(e.p.x, e.p.z, Math.min(1.05, .35 + (q - .85)) * e.tam * .85); e.foi2 += terra.suja(e.p.x + R(-.12, .12), e.p.z + R(-.12, .12), .62 + .14 * e.tam, m); for (let j = 0; j < 5; j++) ef.pingo(e.p.x + R(-.25, .25), h + .1, e.p.z + R(-.25, .25), 'lama'); if ((e.s = (e.s || 0) + dt) > .13) { e.s = 0; som.splat(.45); } if (!e.lente || e.lente !== v + 1) { e.lente = v + 1; setTimeout(() => sujaTela(4), 250); } }
      if (q > 2.4 && e.foi2 < cada * .97 && e.fechou !== v + 1) { e.fechou = v + 1; completa(e.p, cada - e.foi2, .7); } }
    if (e.tipo === 'dino') { // chuvinha de aviso, depois a bola gigante com o dino em cima
      if (e.t < 2.4 && e.caiu < e.t * 7) { e.caiu++; const p = pontoLimpo(); ef.bola(p.x, p.z, R(.2, .36), (a, b) => { terra.suja(a, b, .5, e.total * .008); }); }
      const v = Math.min(e.vezes - 1, Math.max(0, (e.t - 1.9) / 2.5 | 0)), q = e.t - 1.9 - v * 2.5; if (e.t > 1.9) { if (v !== e.v) { e.v = v; e.p = pontoCavado(1.3); e.bateu = 0; som.assobio(); } Object.assign(olha, e.p, { t: 2.2 }); zoomDino = .3;
        const h = terra.toque(e.p.x, e.p.z), c = clamp(q / 1.05), am = clamp((q - 1.05) / .75); let topo = h; for (let a = 0; a < 6.2; a += .2) for (const r of [0, .2, .4, .6, .8, .95, 1.08]) topo = Math.max(topo, terra.solo(e.p.x + Math.cos(a) * r, e.p.z + Math.sin(a) * r) - 1.18 + Math.sqrt(1.4 - r * r)); if (e.topo === undefined || !e.bateu) e.topo = topo; ef.bolona(q < 1.85, e.p.x + Math.max(0, .6 - c) * -2.6, e.topo + 1.18 * (1 - am * .85) + (1 - c * c) * 8.5, e.p.z - Math.max(0, .6 - c) * 3.6, q, am);
        if (c >= 1 && !e.bateu) { e.bateu = 1; som.splat(1); som.estouro(); som.tremor(); treme = 1.5; completa(e.p, e.total / e.vezes * (e.v === 0 ? .87 : 1), .95); terra.mancha(e.p.x, e.p.z, 2.1); ef.lamaceiro(e.p.x, h, e.p.z); sujaTela(13); } } }
    if (k >= 1) { bonus += Math.max(0, e.total - e.feito); guardaFerramentas(); fechaEfeito(); }
  }
}

// ---------- limpeza: piloto automático ou mouse
let piloto = qs.get('piloto') !== '0', alvo = null, mouse = null, ultMouse = -99, tempo = 0, vel = 1, torrao = 4, camLonge = 0; const bico = new THREE.Vector3(.3, 0, 0), mira = new THREE.Vector3(.3, 0, 0), saiBico = new THREE.Vector3(), ray = new THREE.Raycaster(), tmp = new THREE.Vector3();
let traco = null, forca = 0, folga = 0; // depois da sujeira, a ajuda extra espera 7 s pra lama aparecer
function parteAtual() { for (const k of ORDEM) { const s = somaParte[k]; if (s && s.sobra > .035) return k; } return null; }
const somaParte = {};
function mede() { // 2x por segundo: quanto falta, em cada parte
  for (const k of ORDEM) somaParte[k] = { sobra: 0, n: 0 }; let resto = 0;
  for (let i = 0; i < N; i++) { const s = terra.sobra(i); resto += s; if (terra.H0[i] > .1) { const x = xDe(i), z = zDe(i); for (const k of ORDEM) if (PARTES[k](x, z)) { somaParte[k].sobra += s; somaParte[k].n++; break; } } }
  for (const k of ORDEM) somaParte[k].sobra /= somaParte[k].n || 1;
  prog = clamp(1 - resto * terra.constructor.AREA / terra.total);
  if (at?.tipo === 'chapeu') return; // a escavadeira está revelando tudo: o Diego não interrompe
  for (const k of ORDEM) { const l = listas[k], v = l.reduce((a, i) => a + terra.mostra(i), 0) / (l.length || 1), o = vistos[k] = vistos[k] || {}; if (!o.a && v > .1) { o.a = 1; som.descoberta(); diz(tira(quem + k + 'a', PERSONAGENS[quem].partes[k][1].comeca, 1), 2, 'curioso'); perto = 7; } if (!o.b && v > .72) { o.b = 1; diz(tira(quem + k + 'b', PERSONAGENS[quem].partes[k][1].solta, 1), 2, 'feliz'); } }
  for (const m of [25, 50, 75, 90]) if (!marcos[m] && prog * 100 >= m) { marcos[m] = 1; if (cont > 5) diz(tira('m' + m, F.MARCOS[m]), 2, m === 90 ? 'susto' : 'feliz'); if (m === 90) { som.tremor(); treme = 1.4; } }
  if (prog > (maior = Math.max(maior, prog))) maior = prog; if (maior > .3 && prog < maior - .2) { diz(tira('desabou', F.DESABOU), 2, 'triste'); maior = prog; for (const m of [25, 50, 75, 90]) if (prog * 100 < m - 8) marcos[m] = 0; for (const k of ORDEM) if (somaParte[k].sobra > .4) vistos[k] = {}; }
  if (prog > .985 && !(at && TIPOS[at.tipo].suja)) revela();
}
Terra.AREA = (6.4 / 132) * (9 / 186); let maior = 0, treme = 0, perto = 0;
function escolheAlvo() {
  const p = parteAtual(), f = p && PARTES[p]; let b = null, m = -9;
  for (let j = 0; j < 260; j++) { const i = Math.random() * N | 0, s = terra.sobra(i); if (s < .02) continue; const x = xDe(i), z = zDe(i); if (f && !f(x, z)) continue; const d = Math.hypot(x - mira.x, z - mira.z), v = Math.min(s, .8) - Math.abs(d - .8) * .4 + (terra.B[i] > .06 ? .25 : 0); if (v > m) { const w = v - (ef.reta(saiBico, tmp.set(x, terra.toque(x, z), z)) > .3 ? .7 : 0); /* prefere onde a água chega reta */ if (w > m) { m = w; b = { x, z }; } } }
  if (!b) b = pontoSujo(300); alvo = { ...b, t: 0 };
}
function limpa(dt) {
  const rs = at?.tipo === 'rosa' ? at : null; if (rs && (!mouse?.on) && (rs.tp -= dt) <= 0) { alvo = { ...pontoPromissor(), t: 0, fixo: 1 }; rs.tp = 3.6; }
  const sg = at?.tipo === 'rosquinha' ? at : null, suga = !!sg, maq = at?.tipo === 'chapeu';
  tempo += dt; const manual = mouse && mouse.on; if (manual) ultMouse = tempo; const auto = (piloto || rs || at?.tipo === 'rosquinha') && tempo - ultMouse > 2.5;
  if (manual) { ray.setFromCamera(mouse, cam); const o = ray.ray.origin, d = ray.ray.direction; let t = (2.2 - o.y) / d.y; for (let k = 0; k < 90; k++) { tmp.copy(o).addScaledVector(d, t); if (tmp.y <= terra.toque(tmp.x, tmp.z)) break; t += .06; } mira.x += (clamp(tmp.x, -3, 3) - mira.x) * Math.min(1, dt * 14); mira.z += (clamp(tmp.z, -4.4, 4.4) - mira.z) * Math.min(1, dt * 14); }
  else if (auto) { if (rs ? !alvo : !alvo || alvo.fixo || (alvo.t += dt) > 3.2 || Math.hypot(alvo.x - mira.x, alvo.z - mira.z) < .1) escolheAlvo(); const dx = alvo.x - mira.x, dz = alvo.z - mira.z, L = Math.hypot(dx, dz) || 1, v = Math.min(L / dt, rs ? 3.4 : suga ? 1.05 : .62 + Math.min(.8, bonus / terra.total * 12)); mira.x += dx / L * v * dt; mira.z += dz / L * v * dt; }
  forca += (((manual || auto) ? 1 : 0) - forca) * Math.min(1, dt * 6);
  const wx = mira.x + Math.sin(tempo * 7.3) * .07 + Math.sin(tempo * 2.1) * .1, wz = mira.z + Math.cos(tempo * 6.1) * .07 + Math.cos(tempo * 2.7) * .08; bico.set(wx, terra.toque(wx, wz), wz);
  // água reta: se tem algo na frente, ela bate ali (e vai comendo, se for terra). Osso já limpo na frente: troca logo de alvo
  if (!suga && !maq) { saiBico.set(.46, -.5, -3.1).applyMatrix4(cam.matrixWorld); const falta = ef.reta(saiBico, bico, bico); if (falta > .3 && auto && alvo && !rs && terra.sobra(((bico.x + 3.2) / 6.4 * 132 | 0) + 132 * ((bico.z + 4.5) / 9 * 186 | 0)) < .05) alvo.t += dt * 6; }
  // quanto limpar agora: ritmo da fase + ajuda do chat
  if (manual || auto) orc += terra.total / (MINUTOS * 60) * dt * (1 + pressao * .15);
  if (at && TIPOS[at.tipo].suja) folga = 7; else folga -= dt; const b = maq || folga > 0 ? 0 : Math.min(bonus, terra.total * TETO / 6000 * dt * (suga ? .4 : 1)); if (manual || auto) { bonus -= b; orc += b; }
  const r = .34 + nivel * .035 + (b > 0 && bonus > terra.total * .001 ? .1 : 0), osso = terra.mostra(((bico.x + 3.2) / 6.4 * 132 | 0) + 132 * ((bico.z + 4.5) / 9 * 186 | 0)) ? 1 : 0;
  if (suga) { // sugador no lugar do jato
    const q = sg.total * dt / sg.dur, foi = terra.cava(bico.x, bico.z, .66, orc + q); orc = Math.max(0, orc - Math.max(0, foi - q)); sg.feito += Math.min(foi, q); if (Math.random() < dt * 17) ef.sugaTorrao(bico, R(.05, .15)); if (alvo && terra.toque(bico.x, bico.z) < .1) alvo.t += dt * 3;
    saiBico.set(.75, -.95, -2.6).applyMatrix4(cam.matrixWorld); ef.aspira(saiBico, bico, true, dt); som.motorSom('sugador', .5 + .5 * Math.sin(tempo * 3)); }
  if (suga || maq) { ef.lanca.visible = false; ef.jatos.forEach(j => j.visible = false); som.agua(0, 0, tempo); if (maq) { bonus += orc; orc = 0; } return; }
  ef.lanca.visible = true;
  if (manual || auto) { const q = Math.min(orc * .62, orc); orc -= terra.cava(bico.x, bico.z, r, Math.min(q, terra.total * dt * .03));
    // torrão: de tempos em tempos um pedaço inteiro se solta de uma vez
    if ((torrao -= dt) < 0) { let p = { x: bico.x + R(-.25, .25), z: bico.z + R(-.25, .25) }; if (terra.sobra(((p.x + 3.2) / 6.4 * 132 | 0) + 132 * ((p.z + 4.5) / 9 * 186 | 0)) < .15) p = pontoSujo(60); const h = terra.toque(p.x, p.z), foi = terra.cava(p.x, p.z, R(.3, .46), orc, true); orc = Math.max(0, orc - foi); torrao = R(3, 5.5); if (foi > .0005) { som.torrao(); treme = Math.max(treme, .16); for (let k = 0; k < 11; k++) ef.torrao(p.x + R(-.25, .25), h, p.z + R(-.25, .25), R(.04, .14), 2.6); for (let k = 0; k < 5; k++) ef.pingo(p.x, h, p.z, 'po'); } else orc *= .5; } }
  if (rs) { // superjato: broca de água num ponto só, com pétalas
    const longe = alvo && !mouse?.on ? Math.hypot(alvo.x - mira.x, alvo.z - mira.z) : 0; if (longe < .25) { rs.feito += terra.cava(bico.x, bico.z, .36, Math.min(rs.total * dt / (rs.dur * .8), rs.total - rs.feito)); treme = Math.max(treme, .12); if ((rs.s = (rs.s || 0) + dt) > .38) { rs.s = 0; som.splat(.4); for (let k = 0; k < 4; k++) ef.torrao(bico.x + R(-.2, .2), bico.y + .05, bico.z + R(-.2, .2), R(.05, .13), 3.4); } }
    for (let k = 0; k < 5; k++) ef.pingo(bico.x + R(-.15, .15), bico.y + .05, bico.z + R(-.15, .15), k < 2 ? 'petala' : k < 4 ? 'lama' : 'agua'); if (Math.random() < .5) ef.pingo(bico.x, bico.y + .1, bico.z, 'nevoa'); }
  // respingos
  if (forca > .5) { const n = 2 + nivel * .6 + (b > 0 ? 2 : 0); for (let k = 0; k < n; k++) ef.pingo(bico.x + R(-.1, .1), bico.y + .04, bico.z + R(-.1, .1), Math.random() < (osso ? .1 : .5) ? 'lama' : 'agua'); if (Math.random() < .35) ef.pingo(bico.x, bico.y + .1, bico.z, 'nevoa'); if (osso && Math.random() < .25) ef.pingo(bico.x, bico.y + .05, bico.z, nivel === 4 ? 'ouro' : 'agua'); }
  saiBico.set(.46, -.5, -3.1).applyMatrix4(cam.matrixWorld); ef.jato(saiBico, bico, forca, nivel === 4, nivel === 3, tempo, .8 + nivel * .12 + (b > 0 ? .4 : 0) + (rs ? 1.3 : 0), !!rs); som.agua(forca * (.75 + (b > 0 ? .3 : 0) + (rs ? .55 : 0)), osso, tempo);
}

// ---------- revelação
let tr = 0, fez = {}; const de = {};
function revela() { estado = 'revela'; tr = 0; fez = {}; if (at) { const n = Math.floor(at.qtd * (1 - at.t / at.dur)); if (n > 0) pendente.push({ tipo: at.tipo, nome: at.nome, falado: at.falado, foto: at.foto, qtd: n, um: true, contado: true }); } pendente.push(...fila.splice(0).map(e => ({ ...e, contado: true }))); at = null; tQuem = 0; guardaFerramentas(); som.tremor(); treme = 1.6; $('#quem').classList.remove('on'); $('#palco').classList.add('cine'); filaFala.length = 0; tCom = 0; ef.limpaChao(); prog = 1; atualizaHud(); }
const uma = (k, t, f) => { if (!fez[k] && tr >= t) { fez[k] = 1; f(); } };
function passoRevela(dt) {
  tr += dt; som.agua(0, 0, tempo); forca = 0; ef.jatos.forEach(j => j.visible = false); ef.lanca.visible = false;
  if (tr < 1.6) { const D = terra.dados, q = Math.min(1, dt * 4); for (let i = 0; i < N; i++) { D[i * 4] += (terra.F[i] - D[i * 4]) * q; D[i * 4 + 1] += (1 - D[i * 4 + 1]) * q; } if (Math.random() < .5) { const i = terra.corpo[Math.random() * terra.corpo.length | 0]; ef.torrao(xDe(i), terra.B[i], zDe(i), R(.04, .1), 3); ef.pingo(xDe(i), terra.B[i], zDe(i), 'po'); } }
  cenario.visible = tr < 1.85; terra.u.uPuro.value = suave(tr / 1.4); escuro = suave((tr - .7) / 1.2);
  const C = PERSONAGENS[quem], tri = quem === 'triceratops', grita = () => { som[C.som](); treme = C.som === 'rugido' ? 2.2 : .5; };
  uma('levanta', 1.7, () => { $('#clarao').animate([{ opacity: .85 }, { opacity: 0 }], 700); som.descoberta(); const a = PG.clip; a.paused = false; if (tri) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.timeScale = .85; } else PG.ocultos.forEach(o => { o.visible = true; }); });
  if (!tri && tr > 1.7) { // sai do buraco: vira, sobe e passa um tiquinho do ponto
    const k = clamp((tr - 2) / 3.2), q = suave(k), y = k < 1 ? Math.sin(k * Math.PI) * .45 : 0, A = PG.enterrado, B = PG.vivo; bicho.position.lerpVectors(A.pos, B.pos, q); bicho.position.y += y + (C.vivo.y > .3 ? Math.sin(tr * 1.6) * .1 * q : 0); bicho.quaternion.slerpQuaternions(A.quat, B.quat, q); bicho.scale.setScalar(A.escala + (B.escala - A.escala) * q); }
  exibe(suave((tr - 5) / 1.6), Math.max(0, tr - 5));
  { const L = C.sobe; if (L) { const p = Math.max(0, tr * 5), i = Math.min(L.length - 1, p | 0), j = Math.min(L.length - 1, i + 1); sobeCam = L[i] + (L[j] - L[i]) * (p - i); bichos.position.y += sobeCam; } else sobeCam = 0; } // altura certa pra ninguém afundar no chão
  if (!tri) PG.clip.timeScale = quem === 'livro' ? 3.5 : quem === 'cogumelo' ? 1.7 : 1.15;
  if (tr > 5.5 && Math.random() < dt * 30) { const a = R(0, 6.28); ef.pingo(.3 + Math.cos(a) * 2, R(.4, 2.6), Math.sin(a) * 2, 'ouro'); }
  if (quem === 'cogumelo' && tr > 6 && Math.abs(Math.sin((tr - 5) * 4.6)) < .12) { if (!fez.pisa) { fez.pisa = 1; som.ploc(); for (let j = 0; j < 6; j++) ef.pingo(.3 + R(-.5, .5), .1, R(-.4, .4), 'po'); } } else fez.pisa = 0;
  uma('t2', 3.2, () => { som.tremor(); treme = .8; diz(C.achou[1], 5, 'susto'); });
  if (tri) uma('ruge', 5.9, () => { const a = acoes.Roar; a.reset().setLoop(THREE.LoopRepeat); a.play(); a.crossFadeFrom(acoes.RiseUp, .5); });
  if (tri) { uma('anda', 10.6, () => { const a = acoes.Walk; a.reset().setLoop(THREE.LoopRepeat); a.play(); a.crossFadeFrom(acoes.Roar, .6); }); uma('ruge2', 13.0, () => { const a = acoes.Roar; a.reset(); a.play(); a.crossFadeFrom(acoes.Walk, .5); }); }
  uma('som', tri ? 7.6 : 6.6, grita);
  uma('nome', 6.4, () => { $('#achou b').textContent = C.nome; $('#achou b').style.fontSize = C.nome.length > 11 ? 'calc(var(--u)*10.4)' : ''; $('#achou span').textContent = C.fim; $('#achou').classList.add('on'); som.fanfarra(); });
  uma('d1', 10.3, () => diz(C.achou[0], 5, 'feliz'));
  uma('som2', 14.6, grita);
  uma('d2', 14.5, () => diz(C.achou[2], 5, 'curioso'));
  uma('album', 18.6, () => { $('#achou').classList.remove('on'); const n = achados.length; if (n < TODOS.length) { const c = $('#a-' + n); c.className = 'sim novo'; c.innerHTML = `<img src="img/p_${quem}.webp" alt="">`; achados.push(C.nome); } $('#nomes').textContent = `${achados.length} de ${TODOS.length}: ${[...achados].reverse().join(', ')}`; som.descoberta(); });
  uma('apaga', 20.2, () => { const c = $('#clarao'); c.style.background = '#07050b'; c.animate([{ opacity: 0 }, { opacity: 1, offset: .38 }, { opacity: 1, offset: .62 }, { opacity: 0 }], 3000).onfinish = () => { c.style.background = '#fff'; }; });
  if (tr > 2 && tr < 19 && Math.random() < dt * 22) ef.pingo(R(-1.8, 2), R(.1, 2.6), R(-3, 3), 'ouro');
  if (tr > 21.5) { // próximo personagem; achou todos, volta pra fase 1
    escuro = 0; cenario.visible = true; exibe(0); terra.u.uPuro.value = 0; pos_++; if (pos_ >= ordem.length) { ordem = sorteia(quem); pos_ = 0; achados.length = 0; zeraAlbum(); diz(tira('todos', F.TODOS), 4); }
    novaFase(); return; }
  mix.update(dt); rend.shadowMap.needsUpdate = true;
}

// ---------- câmera e luz
let zoomDino = 0, sobeCam = 0; const olha = { x: 0, z: 0, t: 0 }; let escuro = 0, az = .3, zoom = 1; const olho = new THREE.Vector3(.35, .45, .1), olhoA = olho.clone();
function camera(dt) {
  let a, e, d, t = tmp;
  if (estado === 'revela') { const g = suave((tr - 1.5) / 3); a = tr < 6 ? .55 : .55 + suave((tr - 6) / 13) * 6.283; e = 1.0 - g * .68 + (tr > 6 ? Math.sin((tr - 6) * .5) * .08 : 0); const cl = suave((tr - 5.6) / 1.2) * (1 - suave((tr - 10) / 1.6)); d = 13.8 - g * .4 - cl * PERSONAGENS[quem].perto; const C = PERSONAGENS[quem]; e += (C.alto || 0) * g; d += (C.longe || 0) * suave((tr - 9) / 1.8); const voa = quem === 'triceratops' ? 1.1 : 1.45; t.set(.2 + (C.foco[0] - .2) * cl, .55 + g * (voa - .55) + cl * (C.foco[1] - voa), .1 + cl * (C.foco[2] - .1)); t.y += sobeCam; az = a; }
  else { camLonge = Math.max(0, camLonge - dt); perto = Math.max(0, perto - dt); const ciclo = tempo % 34, z = (zoomDino -= dt) > 0 ? .82 : camLonge > 0 ? 1 : (perto > 0 || ciclo > 22) ? .62 : .88; zoom += (z - zoom) * Math.min(1, dt * .9); a = .3 + Math.sin(tempo * .11) * .5; e = .9 + Math.sin(tempo * .07) * .1; d = 15.6 * zoom; const k = clamp((1 - zoom) * 2.1); const o = olha.t > 0, M = o ? olha : mira, k2 = o ? .95 : k; olha.t -= dt; t.set(.35 + (M.x - .35) * k2, o ? .95 : .4, .1 + (M.z - .1) * k2); }
  olhoA.lerp(t, Math.min(1, dt * (estado === 'revela' ? 3 : olha.t > 0 ? 3.2 : 1.2))); az = estado === 'revela' ? a : az + (((a - az + 9.42477) % 6.28318) - 3.14159) * Math.min(1, dt * 2);
  treme = Math.max(0, treme - dt); const s = Math.min(1, treme) * .055; cam.position.set(olhoA.x + Math.sin(az) * Math.cos(e) * d + R(-s, s), olhoA.y + Math.sin(e) * d + R(-s, s), olhoA.z + Math.cos(az) * Math.cos(e) * d); cam.lookAt(olhoA); cam.updateMatrixWorld();
  hemi.intensity = 1.55 * (1 - escuro) + .1 * escuro; sol.intensity = 3.3 * (1 - escuro) + .12 * escuro; foco.intensity = 62 * escuro * (PERSONAGENS[quem]?.luz || 1); contra.intensity = 26 * escuro * (PERSONAGENS[quem]?.luz || 1); foco.position.set(olhoA.x + Math.sin(az + .5) * 5, 7.5 + (estado === 'revela' ? sobeCam : 0), olhoA.z + Math.cos(az + .5) * 5); foco.target.position.set(.1, .8, .2); contra.position.set(Math.sin(az + 2.7) * 5, 3.4, Math.cos(az + 2.7) * 5); cena.background.lerpColors(ceu, NOITE, escuro); cena.fog.color.copy(cena.background); ef.luz.value = 1 - escuro * .15;
}

// ---------- tela
let pMostra = 0; function atualizaHud() { pMostra = prog; $('#cheio').style.transform = `scaleX(${prog.toFixed(4)})`; $('#pct').textContent = prog >= 1 ? 'Tudo limpo!' : `Faltam ${kg(Math.max(100, Math.round((1 - prog) * QUILOS / 100) * 100))}`; }
let tCom = 0; export function comentario({ nome, texto, foto = '', resposta, triste }) { const c = $('#coment'); rosto(c.querySelector('.foto'), nome, foto); c.querySelector('.t').textContent = `${nome}: ${texto}`; c.classList.add('on'); tCom = 7; if (resposta) diz(resposta, 1, triste ? 'triste' : 'curioso'); }
let ultTep = -99; export function tepTep(n = 100) { pressao = Math.min(2.5, pressao + n / 80); if (cont - ultTep > 60) { ultTep = cont; diz(tira('tep', F.TEPTEP), 1, 'feliz'); } }
const chegaram = []; // quem entrou na live: o Diego cumprimenta de vez em quando, sem atrapalhar

// ---------- laço
// puxa assunto sozinho, de acordo com o momento do jogo e com o humor dele
function falaSozinho() {
  nf++; if (chegaram.length && nf % 2 === 0) { const n = chegaram.splice(0).slice(-3), l = n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n.at(-1) : n[0]; return diz(tira(n.length > 1 ? 'chs' : 'ch', n.length > 1 ? D.CHEGARAM : D.CHEGOU)(l), 0, 'feliz'); }
  if (humor < -.3) return diz(tira('em', D.EMBURRADO), 0, 'triste'); if (humor > .5 && nf % 2) return diz(tira('to', D.TORCIDA), 0, 'feliz');
  if (nf % 5 === 0) { const m = Math.round((1 - prog) * QUILOS / 1000); return diz(tira('peso', F.PESO)(m > 1 ? `${m} mil quilos` : 'só mil quilos')); }
  if (prog > .72 && (prog > .9 || nf % 2)) return diz(tira('ne', D.NERVOSO), 0, prog > .9 ? 'susto' : 'curioso'); if (nf % 3 === 0) return diz(tira('so', F.SOZINHO));
  return prog < .3 ? diz(tira('cu', D.CURIOSO), 0, 'curioso') : diz(tira('ep', D.EMPOLGADO), 0, 'curioso');
}
let nf = 0, ult = 0, tMede = 0, tSolta = 0, lentos = 0, qd = 0, tQ = 0; window.jogo = { presente, comentario, tepTep, get prog() { return prog; }, get estado() { return estado; }, get quem() { return quem; }, get humor() { return humor; }, diego, THREE, cena, cam, get bicho() { return bicho; }, get PG() { return PG; }, bico, saiBico, camera, get fala() { return fala; }, vai: k => { if (estado === 'limpa') novaFase(k); }, TODOS, get ativo() { return { at }; }, get fila() { return fila.map(e => `${e.nome}:${e.tipo}x${e.qtd}`); }, get tr() { return tr; }, cam, olhoA, mira, terra, ef, quadro, revela };
function quadro(dt) {
  cont += dt; humor *= Math.exp(-dt / 22); if (estado === 'limpa') { pressao = Math.max(0, pressao - dt * .12); camera(dt); limpa(dt); passoEfeitos(dt); if ((tMede += dt) > .5) { tMede = 0; mede(); atualizaHud(); } if ((tSolta += dt) > .15) { tSolta = 0; ef.solta(som.ploc); } if (!fala && !filaFala.length && (proxFala -= dt) < 0) { proxFala = 9; falaSozinho(); } }
  else if (estado === 'revela') { passoRevela(dt); if (estado === 'revela') camera(dt); }
  terra.seca(dt); ef.passo(dt, som); if ((tQuem -= dt) < 0) $('#quem').classList.remove('on'); if ((tCom -= dt) < 0) $('#coment').classList.remove('on');
}
function laco(ms) {
  requestAnimationFrame(laco); if (ms - ult < 1000 / FPS - 5) return; const dt = Math.min(.05, (ms - ult) / 1000 || .016); ult = ms; if (estado.startsWith('espera') || window.PARA) return;
  for (let k = 0; k < vel; k++) quadro(dt); diego.anima(ms / 1000, { dx: clamp((mira.x - .3) / 2, -1, 1), jogando: estado === 'limpa', humor, tensao: estado === 'limpa' ? clamp((prog - .6) / .4) : 0 });
  // PC sem placa de vídeo: se ficar pesado, baixa a resolução sozinho
  qd++; if (ms - tQ > 3000) { const fps = qd / ((ms - tQ) / 1000); qd = 0; tQ = ms; window.fps = fps; if (document.visibilityState === 'visible' && vel === 1 && qual > .55) { lentos = fps < Math.min(27, FPS * .8) ? lentos + 1 : 0; if (lentos >= 2) { qual -= .15; lentos = 0; tamanho(); } } }
  rend.render(cena, cam); // sempre por último: mudar a resolução apaga a tela
}

// ---------- controles e botões de teste
const cv = rend.domElement, pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); mouse = Object.assign(new THREE.Vector2(), pos(e), { on: true }); }); cv.addEventListener('pointermove', e => { if (mouse) Object.assign(mouse, pos(e)); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { if (mouse) mouse.on = false; });
const NOMES = ['Bia', 'João', 'Neide', 'Caio', 'Ana Clara', 'Davi', 'Rosângela', 'Zé do Pão']; let kn = 0, kc = 0; const nome = () => NOMES[kn++ % NOMES.length];
for (const [k, t] of Object.entries(TIPOS)) { const b = document.createElement('button'); b.innerHTML = `<img src="img/g_${t.img}.webp" alt="">${t.nome}`; b.onclick = () => presente({ tipo: k, nome: nome() }); $(t.suja ? '#p-suja' : '#p-limpa').append(b); }
{ const b = document.createElement('button'); b.className = 'l'; b.innerHTML = '<img src="img/g_rosa.webp" alt="">17 rosas de uma vez'; b.onclick = () => presente({ tipo: 'rosa', nome: nome(), qtd: 17 }); $('#p-limpa').append(b); }
const trocaPiloto = () => { piloto = !piloto; alvo = null; $('#b-piloto').textContent = `Piloto: ${piloto ? 'ligado' : 'desligado'} (P)`; }, cmds = { tep: tepTep, coment: () => { if (SRV) return SRV.emit('teste', { texto: F.COMENTARIOS[kc++ % F.COMENTARIOS.length][1] }); const [n, t, r] = F.COMENTARIOS[kc++ % F.COMENTARIOS.length]; comentario({ nome: n, texto: t, resposta: r }); }, piloto: trocaPiloto, vel: () => { vel = vel === 1 ? 6 : 1; $('#b-vel').textContent = vel === 1 ? 'Velocidade normal' : 'Acelerado 6x (só teste)'; }, pula: () => { if (estado !== 'limpa') return; const D = terra.dados; for (let i = 0; i < N; i++) if (!PARTES[ORDEM.at(-1)](xDe(i), zDe(i))) { D[i * 4] = terra.F[i]; D[i * 4 + 1] = 1; } } };
document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => cmds[b.dataset.c]()); addEventListener('keydown', e => { if (e.key.toLowerCase() === 'p' && !e.repeat) trocaPiloto(); });
$('#abre').onclick = () => { const on = document.body.classList.toggle('testes'); $('#abre').textContent = on ? 'Esconder botões' : 'Botões de teste'; }; if (TESTE) { if (innerWidth > 900) $('#abre').click(); } else $('#abre').remove();
function comeca() {
  if (iniciou) return; iniciou = true; const u = (qs.get('user') || $('#arroba')?.value || '').replace(/^@/, '').trim(); som.liga(); if (qs.get('musica') === '0') som.semMusica(); $('#inicio').remove(); if (window.speechSynthesis) speechSynthesis.getVoices();
  if (SRV) { const oi = () => SRV.emit('iniciar', { user: u, teste: TESTE }); oi(); SRV.io.on('reconnect', oi); setInterval(() => SRV.emit('jogo', { prog, humor, ocupado: !!fala || filaFala.length > 1 || estado !== 'limpa', palavra: tema.palavra, visto: vistoFrase }), 1500); }
  novaFase(); setTimeout(() => diz('Fala, chat! Tem uma coisa enterrada aqui e a gente só para quando descobrir o que é. Bora?', 4, 'feliz'), 1500);
}
if (SRV) {
  SRV.on('papel', p => { souVoz = !!p.voz; som.mudo(!souVoz); }); SRV.on('presente', presente); SRV.on('comentario', c => { if (estado === 'limpa') comentario(c); }); SRV.on('curtidas', n => tepTep(Math.min(200, n)));
  SRV.on('chegou', n => { if (!chegaram.includes(n)) chegaram.push(n); if (chegaram.length > 6) chegaram.shift(); }); addEventListener('pointerdown', () => som.liga());
}
$('#comecar').onclick = comeca;
for (const k of TODOS) { const b = document.createElement('button'); b.textContent = PERSONAGENS[k].nome; b.onclick = () => { if (estado === 'limpa') { at = null; fila.length = 0; guardaFerramentas(); tQuem = 0; novaFase(k); } }; $('#p-quem').append(b); }
desenhaMenu(); await carrega(ordem[0]); camera(.1); $('#comecar').textContent = 'Começar'; $('#comecar').disabled = false; if (SRV && !qs.get('user') && !TESTE) $('#arroba').hidden = false; if (qs.get('auto') === '1') comeca(); requestAnimationFrame(laco);
