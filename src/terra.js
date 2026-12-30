// A terra: um mapa de alturas que a água vai comendo de verdade. O bicho está inteiro ali dentro o tempo todo.
import * as THREE from 'three';
export const NX = 132, NZ = 186, LX = 6.4, LZ = 9, CEL = LX / NX, AREA = CEL * (LZ / NZ), N = NX * NZ;
const POLE = .5; // quanto "vale" lustrar um pedaço de osso
export const xDe = i => ((i % NX) + .5) / NX * LX - LX / 2, zDe = i => ((i / NX | 0) + .5) / NZ * LZ - LZ / 2;
export const idx = (x, z) => Math.min(NX - 1, Math.max(0, (x + LX / 2) / LX * NX | 0)) + NX * Math.min(NZ - 1, Math.max(0, (z + LZ / 2) / LZ * NZ | 0));
function ruidoTex(n = 256) { // ruído que emenda nas bordas
  const cam = (cel, sem) => { const g = []; let s = sem; for (let i = 0; i < cel * cel; i++) { s = (s * 16807) % 2147483647; g.push(s / 2147483647); } return (x, y) => { const X = x / n * cel, Y = y / n * cel, a = X | 0, b = Y | 0; let u = X - a, v = Y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (i, j) => g[(i % cel) + cel * (j % cel)]; return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v; }; };
  const A = [cam(4, 11), cam(8, 23), cam(16, 37), cam(32, 59), cam(64, 83)], B = [cam(24, 97), cam(48, 131), cam(96, 151)], d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0, w = .5; for (const f of A) { a += f(x, y) * w; w *= .5; } const b = B[0](x, y) * .5 + B[1](x, y) * .3 + B[2](x, y) * .2, k = (x + y * n) * 4; d[k] = a * 255; d[k + 1] = b * 255; d[k + 2] = B[2](x, y) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.d = d; return t;
}
export const ruido = ruidoTex();
export const rnd = (x, z, e = 1) => ruido.d[(((x * e * 40 | 0) & 255) + ((z * e * 40 | 0) & 255) * 256) * 4] / 255;
// textura com buraco (penas da fênix, asa do dragão): onde é transparente não existe osso, a água passa
function alfa(m) {
  if (!m.alphaTest || !m.map?.image) return null; const im = m.map.image, W = Math.min(512, im.width), H = Math.min(512, im.height), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, f = v => v - Math.floor(v), lim = m.alphaTest * 255;
  return (u, v) => d[(Math.min(W - 1, f(u) * W | 0) + W * Math.min(H - 1, f(m.map.flipY ? 1 - v : v) * H | 0)) * 4 + 3] < lim;
}
export class Terra {
  constructor() {
    this.dados = new Float32Array(N * 4); this.H0 = new Float32Array(N); this.F = new Float32Array(N); this.B = new Float32Array(N).fill(-1); this.corpo = [];
    this.tex = new THREE.DataTexture(this.dados, NX, NZ, THREE.RGBAFormat, THREE.FloatType); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.u = { uT: { value: this.tex }, uR: { value: ruido }, uL: { value: new THREE.Vector2(LX, LZ) }, uPuro: { value: 0 }, uK: { value: Array.from({ length: 8 }, () => new THREE.Vector3(.3, .2, .1)) } };
    const g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), nr = new Float32Array(N * 3), id = [];
    for (let i = 0; i < N; i++) { p[i * 3] = xDe(i); p[i * 3 + 2] = zDe(i); nr[i * 3 + 1] = 1; }
    for (let z = 0; z < NZ - 1; z++) for (let x = 0; x < NX - 1; x++) { const a = x + z * NX; id.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setIndex(id);
    const m = new THREE.MeshStandardMaterial({ roughness: .95 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uT;uniform vec2 uL;varying vec3 vP;')
        .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position);transformed.y=texture2D(uT,position.xz/uL+.5).r;vP=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uT;uniform sampler2D uR;uniform vec2 uL;uniform vec3 uK[8];varying vec3 vP;float gWet;float gN;
float alt(vec2 p){return texture2D(uT,p/uL+.5).r;}`)
        .replace('#include <color_fragment>', `vec4 T=texture2D(uT,vP.xz/uL+.5);float fundo=T.a-T.r;gWet=min(T.b,1.);float fresca=smoothstep(1.,1.8,T.b);
vec3 r1=texture2D(uR,vP.xz*.17).rgb;vec3 r2=texture2D(uR,vP.xz*.61+vP.y*.4).rgb;vec3 r3=texture2D(uR,vP.xz*1.9+vP.y*1.3).rgb;gN=r2.r*.6+r3.g*.4;
float banda=vP.y*3.1+r1.r*1.6+r2.r*.35;
vec3 c=mix(uK[0],uK[1],smoothstep(.35,.65,fract(banda)));
c=mix(c,uK[2],smoothstep(.55,1.5,fundo+r1.r*.5)*.75);
c=mix(c,uK[3],smoothstep(.965,1.,fract(banda*.5+.2))*.5);
vec3 topo=mix(uK[4],uK[5],smoothstep(.35,.62,r1.r*.6+r2.g*.4));
c=mix(topo,c,smoothstep(.015,.09,fundo+(r3.r-.5)*.05));
c=mix(c,uK[6],(1.-smoothstep(.02,.16,T.r))*smoothstep(.1,.3,T.a));
c*=.62+gN*.78; c*=mix(1.,.8+.5*step(.72,r3.b),.5);
float o=0.;const float e=.2;o+=alt(vP.xz+vec2(e,0.))+alt(vP.xz-vec2(e,0.))+alt(vP.xz+vec2(0.,e))+alt(vP.xz-vec2(0.,e));o=o*.25-T.r;c*=clamp(1.-o*1.9,.3,1.18);
c*=mix(1.,.5,gWet);c=mix(c,uK[7]*(.3+gN*.38)*clamp(1.-o*1.2,.5,1.1),fresca);diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.97,.2+gN*.3,gWet);')
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{const float d=.05;float hx=alt(vP.xz+vec2(d,0.))-alt(vP.xz-vec2(d,0.));float hz=alt(vP.xz+vec2(0.,d))-alt(vP.xz-vec2(0.,d));
vec2 q=vP.xz*1.3+vP.y*.6;float n0=texture2D(uR,q).g;vec2 dn=vec2(texture2D(uR,q+vec2(.008,0.)).g-n0,texture2D(uR,q+vec2(0.,.008)).g-n0);
vec3 nw=normalize(vec3(-hx/(2.*d)-dn.x*3.2,1.,-hz/(2.*d)-dn.y*3.2));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`);
    };
    this.malha = new THREE.Mesh(g, m); this.malha.receiveShadow = true; this.malha.frustumCulled = false;
  }
  // faz o osso começar encardido e ir ficando limpo conforme a água passa
  encarde(mat) {
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <project_vertex>', '#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uT;uniform sampler2D uR;uniform vec2 uL;uniform float uPuro;uniform vec3 uK[8];varying vec3 vP;float gL;float gW;')
        .replace('#include <color_fragment>', `#include <color_fragment>
vec4 T=texture2D(uT,vP.xz/uL+.5);float nz=texture2D(uR,vP.xz*.8+vP.y*.7).r*.6+texture2D(uR,vP.zy*2.1).g*.4;gW=min(T.b,1.)*(1.-uPuro);
float fr=smoothstep(1.,1.7,T.b)*(1.-uPuro)*smoothstep(.02,.2,nz+.12);gL=max(uPuro,smoothstep(nz-.16,nz+.16,T.g*1.3-.14)*(1.-fr*.93));vec3 lama=uK[7]*(.55+nz*.9)*mix(1.,.6,gW)*mix(1.,.62,fr);
diffuseColor.rgb=mix(lama,pow(diffuseColor.rgb,vec3(.86))*1.22,gL);diffuseColor.rgb*=mix(1.,clamp(.45+(vP.y-T.r)*3.,.45,1.),1.-uPuro);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.95,.35,gW),min(roughnessFactor,.55)*mix(1.,.45,gW),gL);');
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=gL*gL;');
    }; mat.needsUpdate = true;
  }
  // "fotografa" o bicho de cima: altura do osso em cada quadradinho
  pinta(T) { ['c1', 'c2', 'c3', 'c4', 't1', 't2', 'chao', 'lama'].forEach((k, i) => this.u.uK.value[i].fromArray(T[k])); }
  mede(raiz) {
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; this.B.fill(-1);
    raiz.updateMatrixWorld(true);
    raiz.traverse(o => { if (!o.isMesh || !o.visible) return; const g = o.geometry, furo = alfa(o.material), uv = g.attributes.uv, ix = g.index || { count: g.attributes.position.count, getX: i => i }, P = new Float32Array(g.attributes.position.count * 3), t = v[0];
      for (let i = 0; i < P.length / 3; i++) { o.getVertexPosition(i, t); t.applyMatrix4(o.matrixWorld); t.toArray(P, i * 3); }
      for (let i = 0; i < ix.count; i += 3) { const a = v.map((q, k) => q.fromArray(P, ix.getX(i + k) * 3)), n = Math.min(70, Math.ceil(Math.max(a[0].distanceTo(a[1]), a[0].distanceTo(a[2]), a[1].distanceTo(a[2])) / (CEL * .7)));
        for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const s = p / n, u = q / n, w = 1 - s - u, k = idx(a[0].x * w + a[1].x * s + a[2].x * u, a[0].z * w + a[1].z * s + a[2].z * u), y = a[0].y * w + a[1].y * s + a[2].y * u; if (y > this.B[k]) { if (furo) { const I = [0, 1, 2].map(j => ix.getX(i + j)); if (furo(uv.getX(I[0]) * w + uv.getX(I[1]) * s + uv.getX(I[2]) * u, uv.getY(I[0]) * w + uv.getY(I[1]) * s + uv.getY(I[2]) * u)) continue; } this.B[k] = y; } } } });
    this.corpo = []; for (let i = 0; i < N; i++) if (this.B[i] > .06) this.corpo.push(i);
  }
  enterra() {
    // morro: bem maior e mais liso que o bicho, pra ninguém adivinhar pelo formato
    let a = Float32Array.from(this.B, b => Math.max(0, b)), b = new Float32Array(N);
    for (let k = 0; k < 26; k++) { for (let z = 1; z < NZ - 1; z++) for (let x = 1; x < NX - 1; x++) { const i = x + z * NX; b[i] = Math.max((a[i - 1] + a[i + 1] + a[i - NX] + a[i + NX]) / 4, a[i] * .985); }[a, b] = [b, a]; }
    const D = this.dados;
    for (let i = 0; i < N; i++) { const x = xDe(i) - .3, z = zDe(i), r = Math.pow(Math.abs(x) / 2.55, 2.6) + Math.pow(Math.abs(z) / 3.95, 2.6) + (rnd(x, z, .5) - .5) * .35, e = r < 1 ? Math.pow(Math.min(1, (1 - r) * 1.7), .75) : 0;
      let h = e * (1.02 + a[i] * .55 + (rnd(x, z, .9) - .5) * .5); if (this.B[i] > 0) h = Math.max(h, this.B[i] + .07); this.H0[i] = h; this.F[i] = Math.min(h, .035 + .03 * rnd(x, z, 2)); D[i * 4] = h; D[i * 4 + 1] = D[i * 4 + 2] = 0; D[i * 4 + 3] = h; }
    for (let k = 0; k < 3; k++) for (let i = NX; i < N - NX; i++) { const m = (D[(i - 1) * 4] + D[(i + 1) * 4] + D[(i - NX) * 4] + D[(i + NX) * 4]) / 4; D[i * 4] = Math.max(D[i * 4] * .5 + m * .5, this.B[i] + .05); }
    for (let i = 0; i < N; i++) this.H0[i] = D[i * 4 + 3] = D[i * 4];
    this.total = this.resto(); this.tex.needsUpdate = true;
  }
  resto() { let s = 0; const D = this.dados; for (let i = 0; i < N; i++) { s += D[i * 4] - this.F[i]; if (this.B[i] > .06) s += (1 - D[i * 4 + 1]) * POLE; } return s * AREA; }
  sobra(i) { return this.dados[i * 4] - this.F[i] + (this.B[i] > .06 ? (1 - this.dados[i * 4 + 1]) * POLE : 0); }
  altura(x, z) { const i = idx(x, z); return this.dados[i * 4]; }
  toque(x, z) { const i = idx(x, z); return Math.max(this.dados[i * 4], this.B[i]); } // onde a água bate: terra ou osso
  area(x, z, r, f) { const x0 = Math.max(1, (x - r + LX / 2) / CEL | 0), x1 = Math.min(NX - 2, (x + r + LX / 2) / CEL | 0), cz = LZ / NZ, z0 = Math.max(1, (z - r + LZ / 2) / cz | 0), z1 = Math.min(NZ - 2, (z + r + LZ / 2) / cz | 0); for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { const i = a + b * NX, d2 = ((xDe(i) - x) ** 2 + (zDe(i) - z) ** 2) / (r * r); if (d2 < 1) f(i, d2); } }
  // tira "trabalho" (m³) num círculo; devolve quanto tirou de verdade
  cava(x, z, r, trab, duro = false) {
    const D = this.dados; let sw = 0; this.area(x, z, r, (i, d) => { if (this.sobra(i) > .002) sw += duro ? 1 : (1 - d) ** 1.5; }); if (sw < .5) return 0;
    const q = Math.min(trab / (sw * AREA), .5); let foi = 0;
    this.area(x, z, r, (i, d) => { const k = i * 4; let t = (duro ? 1 : (1 - d) ** 1.5) * q; const h = Math.min(t, D[k] - this.F[i]); if (h > 0) { D[k] -= h; if (this.H0[i] - D[k] > .03) D[k + 3] = this.H0[i] + .14; t -= h * .75; foi += h; }
      if (this.B[i] > .06 && t > 0 && D[k] < this.B[i] + .02) { const p = Math.min(1 - D[k + 1], t / POLE); D[k + 1] += p; foi += p * POLE; } D[k + 2] = Math.min(1, D[k + 2] + (1 - d) * .3); });
    // barranco muito em pé escorrega
    this.area(x, z, r * 1.25, i => { const k = i * 4; for (const j of [i + 1, i - 1, i + NX, i - NX]) { const dif = D[k] - D[j * 4]; if (dif > .15) { const m = Math.min((dif - .15) * .22, D[k] - this.F[i]); D[k] -= m; D[j * 4] = Math.min(this.H0[j], D[j * 4] + m); } } });
    this.sujo = true; return foi * AREA;
  }
  arranca(x, z, r, q) { // escavadeira: leva tudo do círculo de uma vez, com a borda irregular
    const D = this.dados; this.area(x, z, r, (i, d) => { const k = i * 4, b = (1 - d) * 2.4 + rnd(xDe(i), zDe(i), 1.3) - .5, f = q * Math.max(0, Math.min(1, b)); D[k] += (this.F[i] - D[k]) * f; if (f > .1) D[k + 3] = this.H0[i] + .14; if (this.B[i] > .06 && D[k] < this.B[i] + .03) D[k + 1] += (1 - D[k + 1]) * f; }); this.sujo = true;
  }
  mancha(x, z, r) { /* só pinta de lama fresca, sem mudar o peso */ const D = this.dados; this.area(x, z, r, (i, d) => { const b = 1 - d + (rnd(xDe(i), zDe(i), 1.6) - .5) * 1.1; if (this.H0[i] > .1 && b > .12) D[i * 4 + 2] = Math.max(D[i * 4 + 2], 1.5 + 1.4 * Math.min(1, b * 3)); }); this.sujo = true; }
  suja(x, z, r, trab) { // cobre de lama; o encardido do osso também conta como sujeira, na medida certa
    const D = this.dados; let sw = 0, sp = 0; const perde = (i, d) => this.B[i] > .06 && d < .8 ? D[i * 4 + 1] * (.75 - d * .6) * POLE : 0;
    this.area(x, z, r, (i, d) => { if (this.H0[i] > .1) { sw += 1 - d; sp += perde(i, d); } }); if (sw < .5) return 0;
    const f = sp > 0 ? Math.min(1, trab * .6 / (sp * AREA)) : 0, q = (trab - f * sp * AREA) / (sw * AREA); let foi = 0;
    this.area(x, z, r, (i, d) => { if (this.H0[i] < .1) return; const k = i * 4, w = 1 - d, antes = this.sobra(i); D[k + 1] -= perde(i, d) / POLE * f; D[k] = Math.min(this.H0[i], D[k] + w * q); foi += this.sobra(i) - antes; D[k + 2] = Math.max(D[k + 2], w > .12 ? 1.4 + 1.6 * Math.min(1, w * 2.5) : .8); }); this.sujo = true; return foi * AREA;
  }
  seca(dt) { const D = this.dados, f = Math.exp(-dt * .22); for (let k = 2; k < N * 4; k += 4) D[k] = D[k] > 1 ? D[k] - dt * .055 : D[k] * f; this.tex.needsUpdate = true; }
  // superfície sólida num ponto: terra ou osso (fora do morro é o chão)
  solo(x, z) { if (Math.abs(x) >= LX / 2 || Math.abs(z) >= LZ / 2) return .012; const i = idx(x, z); return Math.max(this.dados[i * 4], this.B[i], .012); }
  mostra(i) { return this.dados[i * 4] < this.B[i] + .015; }
}
