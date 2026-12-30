// Todos os sons são feitos na hora pelo navegador: não precisa baixar nada.
let c, geral, saida, musica, ruido, jato = {};
export function liga() {
  if (c) return c.resume();
  c = new (window.AudioContext || window.webkitAudioContext)();
  const lim = c.createDynamicsCompressor(); geral = c.createGain(); geral.connect(lim); lim.connect(c.destination);
  saida = c.createGain(); saida.gain.value = .9; saida.connect(geral);
  musica = c.createGain(); musica.gain.value = .11; musica.connect(geral);
  ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // jato: água macia e grave, sem chiado de TV fora do ar (o ruído é "marrom": quase sem agudo) + borbulhas
  const mole = c.createBuffer(1, c.sampleRate * 6, c.sampleRate), m = mole.getChannelData(0); let u = 0; for (let i = 0; i < m.length; i++) { u = (u + .045 * (Math.random() * 2 - 1)) / 1.02; m[i] = u * 1.7; } for (let i = 0; i < 4000; i++) m[m.length - 4000 + i] = m[m.length - 4000 + i] * (1 - i / 4000) + m[i] * (i / 4000);
  for (const [n, tipo, f, q] of [['ar', 'bandpass', 900, .6], ['terra', 'lowpass', 420, .6], ['osso', 'bandpass', 700, 1.6]]) {
    const s = c.createBufferSource(); s.buffer = mole; s.loop = true; s.loopStart = 4000 / c.sampleRate; s.playbackRate.value = .8 + Math.random() * .4;
    const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(saida); s.start(); jato[n] = { g, fl };
  }
  toca();
}
const env = (g, v, a, d, t = c.currentTime) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const AGUA = .6; /* volume da água: 1 = como era */ let proxGota = 0; export function agua(forca, osso, t) {
  if (!c) return; const k = c.currentTime, o = .85 + .15 * Math.sin(t * 9) * Math.sin(t * 5.3);
  jato.ar.g.gain.setTargetAtTime(forca * .13 * AGUA * o, k, .05); jato.terra.g.gain.setTargetAtTime(forca * .3 * AGUA * (1 - osso * .7) * o, k, .05); jato.osso.g.gain.setTargetAtTime(forca * osso * .22 * AGUA * o, k, .05);
  jato.terra.fl.frequency.setTargetAtTime(330 + forca * 130, k, .1);
  if (forca > .15 && k > proxGota) { proxGota = k + .05 + Math.random() * .16; const f = (osso > .5 ? 620 : 300) + Math.random() * 420; tom(f, f * (1.5 + Math.random() * .5), (.035 + forca * .03) * AGUA, .045 + Math.random() * .04); }
}
function sopro(f0, f1, v, dur, tipo = 'lowpass', q = 1) { if (!c) return; const s = c.createBufferSource(); s.buffer = ruido; const fl = c.createBiquadFilter(), g = c.createGain(); fl.type = tipo; fl.Q.value = q; const t = c.currentTime; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, v, .006, dur); s.connect(fl).connect(g).connect(saida); s.start(t, Math.random()); s.stop(t + dur + .1); }
function tom(f0, f1, v, dur, tipo = 'sine', at = 0, dest) { if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = tipo; const t = c.currentTime + at; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, v, .006, dur, t); o.connect(g).connect(dest || saida); o.start(t); o.stop(t + dur + .1); }
export const ploc = () => { const f = 380 + Math.random() * 260; tom(f, f * .32, .3, .11); tom(f * 2.4, f, .07, .04, 'triangle'); };
export const torrao = () => { sopro(1500, 140, .55, .32); tom(120, 42, .5, .24); for (let i = 0; i < 4; i++) setTimeout(() => sopro(900 + Math.random() * 900, 200, .1, .07), 90 + i * 55 + Math.random() * 40); };
export const splat = (v = .5) => { sopro(900, 110, v, .28); tom(190, 55, v * .7, .16); };
export const assobio = () => tom(1500, 260, .13, 1, 'sine');
export const tique = q => tom(900 + q * 420, 700 + q * 300, .16, .05, 'square');
export const estouro = () => { sopro(2600, 70, 1, .6); tom(150, 30, .95, .5); tom(620, 160, .16, .12, 'triangle'); for (let i = 0; i < 6; i++) setTimeout(() => sopro(700 + Math.random() * 900, 200, .12, .08), 240 + i * 70); };
export const bolha = () => { const f = 500 + Math.random() * 900; tom(f, f * 1.9, .07, .06); };
let motor;
export function motorSom(tipo, forca = 0) { // sugador (chiado que puxa) ou escavadeira (ronco de diesel)
  if (!c) return; if (!motor) { const o = c.createOscillator(), o2 = c.createOscillator(), s = c.createBufferSource(), fo = c.createBiquadFilter(), fs = c.createBiquadFilter(), go = c.createGain(), gs = c.createGain(); o.type = o2.type = 'sawtooth'; s.buffer = ruido; s.loop = true; fo.type = 'lowpass'; fs.type = 'bandpass'; fs.Q.value = 1.4; go.gain.value = gs.gain.value = 0; o.connect(fo); o2.connect(fo); fo.connect(go).connect(saida); s.connect(fs).connect(gs).connect(saida); o.start(); o2.start(); s.start(); motor = { o, o2, fo, fs, go, gs }; }
  const k = c.currentTime, S = tipo === 'sugador', E = tipo === 'escavadeira';
  motor.o.frequency.setTargetAtTime(S ? 172 + forca * 30 : 41 + forca * 17, k, .12); motor.o2.frequency.setTargetAtTime(S ? 259 + forca * 40 : 62 + forca * 25, k, .12); motor.fo.frequency.setTargetAtTime(S ? 520 : 330, k, .1); motor.fs.frequency.setTargetAtTime(S ? 1050 + forca * 700 : 200, k, .1);
  motor.go.gain.setTargetAtTime(S ? .035 : E ? .15 + forca * .08 : 0, k, .12); motor.gs.gain.setTargetAtTime(S ? .3 + forca * .1 : 0, k, .12);
}
export const chupa = () => { const f = 260 + Math.random() * 200; tom(f, f * 2.6, .12, .09); sopro(500, 2400, .13, .11, 'bandpass', 2); };
export const onda = () => sopro(260, 1500, .55, 3.4, 'lowpass', .6);
export const escova = () => sopro(700 + Math.random() * 300, 420, .16, .2, 'bandpass', 1.5);
export const tremor = () => { tom(46, 30, .8, 1.3); sopro(170, 50, .7, 1.5); };
export const descoberta = () => [523, 659, 784, 1047].forEach((f, i) => tom(f, f, .11, .5, 'triangle', i * .09));
export const fanfarra = () => { [[392, 0], [523, .16], [659, .32], [784, .48], [1047, .72], [784, .72], [659, .72]].forEach(([f, a]) => { tom(f, f, .13, a > .6 ? 1.8 : .4, 'triangle', a); tom(f / 2, f / 2, .08, a > .6 ? 1.8 : .4, 'sine', a); }); };
export function rugido() {
  if (!c) return; const t = c.currentTime, D = 2.5, g = c.createGain(), fl = c.createBiquadFilter(), ws = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 4); ws.curve = cv;
  fl.type = 'lowpass'; fl.Q.value = 3; fl.frequency.setValueAtTime(260, t); fl.frequency.linearRampToValueAtTime(1150, t + .5); fl.frequency.linearRampToValueAtTime(220, t + D);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.75, t + .22); g.gain.setValueAtTime(.75, t + 1.3); g.gain.exponentialRampToValueAtTime(.0001, t + D);
  for (const m of [1, 1.51, .5]) { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70 * m, t); o.frequency.linearRampToValueAtTime(128 * m, t + .45); o.frequency.linearRampToValueAtTime(48 * m, t + D); l.frequency.value = 23 + m * 7; lg.gain.value = 16; l.connect(lg).connect(o.frequency); o.connect(ws); o.start(t); l.start(t); o.stop(t + D); l.stop(t + D); }
  const s = c.createBufferSource(), sg = c.createGain(); s.buffer = ruido; s.loop = true; sg.gain.value = .5; s.connect(sg).connect(ws); s.start(t); s.stop(t + D); ws.connect(fl).connect(g).connect(saida);
}
export const canto = () => { [[880, 1760, 0], [1320, 2200, .35], [1760, 990, .8], [1175, 2350, 1.25]].forEach(([a, b, at]) => { tom(a, b, .13, .45, 'sine', at); tom(a * 1.5, b * 1.5, .05, .4, 'sine', at + .03); tom(a / 2, b / 2, .08, .5, 'triangle', at); }); sopro(500, 1800, .2, 1.6, 'bandpass', .7); };
export const bipes = () => { tom(55, 220, .3, 1.1, 'sawtooth'); [[660, 1.1], [880, 1.25], [660, 1.4], [1320, 1.6], [990, 1.9], [1320, 2.05]].forEach(([f, a]) => tom(f, f, .09, .1, 'square', a)); };
export const magia = () => { for (let i = 0; i < 16; i++) { const f = [523, 587, 659, 784, 880][i % 5] * (1 + (i / 5 | 0)); tom(f, f, .07, .7, 'sine', i * .075); } };
export const pulinho = () => { [0, .28, .56].forEach((a, i) => tom(180 + i * 60, 520 + i * 90, .24, .16, 'sine', a)); [1, 1.13, 1.26, 1.39].forEach((a, i) => tom(740 - i * 30, 880 - i * 40, .12, .09, 'triangle', a)); };
// voz do Diego: por cima de tudo, sem abaixar junto com os efeitos
export const abreVoz = b => c.decodeAudioData(b);
export function tocaVoz(b, fim) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 1.5; s.connect(g).connect(geral); s.onended = fim; s.start(); }
export const semMusica = () => { musica.disconnect(); };
export const mudo = m => { if (geral) geral.gain.value = m ? 0 : 1; };
export function abaixa(on) { if (c) { musica.gain.setTargetAtTime(on ? .05 : .11, c.currentTime, .2); saida.gain.setTargetAtTime(on ? .55 : .9, c.currentTime, .15); } }
// musiquinha calma em loop, bem baixinha
const ACORDES = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [261.6, 329.6, 392, 493.9], [196, 246.9, 293.7, 349.2]], MEL = [659, 0, 587, 523, 0, 587, 0, 440, 523, 0, 659, 0, 784, 659, 0, 587];
function toca() {
  let p = 0, prox = c.currentTime + .1; const s8 = .36;
  setInterval(() => { while (prox < c.currentTime + .5) { const a = ACORDES[(p >> 3) % 4], at = prox - c.currentTime;
    if (p % 8 === 0) a.forEach(f => tom(f, f, .13, 2.6, 'triangle', at, musica)); if (p % 4 === 0) tom(110, 45, .5, .16, 'sine', at, musica); if (p % 8 === 0 || p % 8 === 5) tom(a[0] / 2, a[0] / 2, .3, .5, 'sine', at, musica);
    const m = MEL[(p * 5 + (p >> 4)) % 16]; if (m && p % 2 === 0) tom(m, m, .1, .55, 'sine', at, musica); p++; prox += s8; } }, 120);
}
