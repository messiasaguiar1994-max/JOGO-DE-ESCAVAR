// "O que tem aí embaixo?": lê a live do TikTok (chat, presentes, curtidas), manda pro jogo e faz a voz do Diego.
import express from 'express';
import compression from 'compression';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createHash } from 'crypto';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { criarPages } from './github-pages.js';
import { qualPresente, NOMES_FALADOS } from './presentes.js';
import { PERSONA, PRONTAS, CUIDADO } from './diego-ia.js';
import { arriscado, censura, normSeg, RE_CUIDADO, RE_PEDE_DINHEIRO, RE_SALVE } from './filtro.js';

const E = process.env, PORT = E.PORT || 3000, VOZ = (E.STREAMER_VOICE_ID || '').trim(), FISH_MODEL = E.FISH_MODEL || 's2.1-pro-free', MODELO = E.OPENAI_MODEL || 'gpt-4o-mini';
const RESPONDE_SEG = Number(E.RESPONDE_SEG || 9); // no máximo uma resposta do chat a cada N segundos
const sorteia = a => a[Math.floor(Math.random() * a.length)], agora = () => Date.now();
const LOGS = []; for (const k of ['log', 'error']) { const o = console[k].bind(console); console[k] = (...a) => { LOGS.push(new Date().toISOString().slice(11, 19) + ' ' + a.map(x => x?.message || String(x)).join(' ').slice(0, 260)); if (LOGS.length > 250) LOGS.shift(); o(...a); }; }

const app = express(), http = createServer(app), io = new Server(http);
const pasta = new URL('./public', import.meta.url).pathname, pages = criarPages('public', pasta, 'modelos/robo.glb', /\.woff2$/i);
app.use(compression());
app.get('/saude', (_q, r) => r.json({ ok: true, ia: CHAVES_IA.length ? `openai (${CHAVES_IA.length} chave${CHAVES_IA.length > 1 ? 's' : ''})` : 'frases prontas', voz: E.FISH_API_KEY && VOZ ? 'fish' : 'microsoft (falta FISH_API_KEY ou STREAMER_VOICE_ID)', euler: !!E.EULER_API_KEY, githubPages: pages.ativo }));
app.get('/estado', (_q, r) => r.json({ live: usuario, conectado, ultimoEvento: new Date(ultimoEvento).toISOString(), telas: io.engine.clientsCount, jogo: { prog: jogo.prog, humor: jogo.humor }, naFila: conversas.length, logs: LOGS.slice(-120) }));
app.use((q, r, next) => { let c = ''; try { c = decodeURIComponent(q.path); } catch { } if (q.method === 'GET' && pages.redirecionar(r, c)) return; next(); });
app.use(express.static(pasta, { maxAge: '1h', setHeaders: (r, f) => { if (/\.(html|js)$/.test(f)) r.setHeader('Cache-Control', 'no-cache'); } }));

// ---------- fotos de perfil (só endereços do próprio TikTok)
const fotos = new Map();
app.get('/foto', async (q, r) => {
  const u = String(q.query.u || ''); let h = ''; try { h = new URL(u).hostname; } catch { }
  if (!/^https:/.test(u) || !/(^|\.)([a-z0-9-]*(tiktokcdn|byteimg|ibyteimg|muscdn)[a-z0-9-]*)\.com$/.test(h)) return r.status(400).end();
  try { let f = fotos.get(u); if (!f) { const x = await fetch(u, { signal: AbortSignal.timeout(8000), redirect: 'error' }); if (!x.ok) return r.status(404).end(); f = { t: x.headers.get('content-type') || '', b: Buffer.from(await x.arrayBuffer()) }; if (!/^image\//.test(f.t) || f.b.length > 2e6) return r.status(415).end(); fotos.set(u, f); if (fotos.size > 200) fotos.delete(fotos.keys().next().value); }
    r.set('Content-Type', f.t).set('Cache-Control', 'public, max-age=86400').send(f.b); } catch { r.status(502).end(); }
});

// ---------- voz do Diego: Fish (com emoção); se falhar, a da Microsoft, que é grátis. Frase repetida sai da memória.
const TAG = { feliz: '[excited][happy]', triste: '[disappointed][sighing]', susto: '[surprised][nervous]', curioso: '[curious]' }, vozes = new Map(); let pesoVozes = 0, filaVoz = Promise.resolve(), fishParado = 0;
async function fish(txt, emo) {
  if (!E.FISH_API_KEY || !VOZ || agora() < fishParado) return null; const ri = /\b(ha\s*){2,}/i.test(txt);
  try { const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', signal: AbortSignal.timeout(15000), headers: { Authorization: `Bearer ${E.FISH_API_KEY}`, 'Content-Type': 'application/json', model: FISH_MODEL }, body: JSON.stringify({ text: `${ri ? '[laughing]' : TAG[emo] || ''} ${txt}`.trim(), reference_id: VOZ, format: 'mp3', mp3_bitrate: 64, latency: 'balanced', normalize: true }) });
    if (!r.ok) { if ([401, 402, 429].includes(r.status)) fishParado = agora() + 60e3; throw new Error('Fish ' + r.status + ' ' + (await r.text()).slice(0, 160)); } const b = Buffer.from(await r.arrayBuffer()); return b.length > 500 ? b : null; } catch (e) { console.log('Erro Fish:', e.message); return null; }
}
let edge = null;
async function microsoft(txt, emo) {
  try { if (!edge) { edge = new MsEdgeTTS(); await edge.setMetadata('pt-BR-AntonioNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3); }
    const { audioStream: s } = edge.toStream(txt.replace(/[<>&]/g, ' '), { rate: emo === 'triste' ? '-4%' : '+12%', pitch: emo === 'triste' ? '-4Hz' : '+10Hz' }), p = [];
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('demorou')), 12000); s.on('data', c => p.push(c)); for (const k of ['close', 'end']) s.on(k, () => { clearTimeout(t); ok(); }); s.on('error', no); }); const b = Buffer.concat(p); if (b.length < 500) throw new Error('áudio vazio'); return b; } catch (e) { console.log('Erro voz Microsoft:', e.message); try { edge?.close(); } catch { } edge = null; return null; }
}
const limpaFala = t => String(t || '').replace(/\[[^\]]*\]/g, '').replace(NOMES_FALADOS, 'carinho').replace(/\bpresentes?\b/gi, 'ajuda').replace(/\bk{3,}\b/gi, 'hahaha').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim().slice(0, 240);
function fazVoz(txt, emo) {
  txt = limpaFala(txt); if (!txt) return Promise.resolve(null); const k = createHash('sha1').update(emo + '|' + txt).digest('hex').slice(0, 20); if (vozes.has(k)) return Promise.resolve('/voz/' + k);
  return filaVoz = filaVoz.catch(() => { }).then(async () => { const b = await fish(txt, emo) || await microsoft(txt, emo); if (!b) return null; vozes.set(k, b); pesoVozes += b.length; while (pesoVozes > 60e6) { const [a, x] = vozes.entries().next().value; vozes.delete(a); pesoVozes -= x.length; } return '/voz/' + k; });
}
app.get('/voz/:k', (q, r) => { const b = vozes.get(q.params.k); if (!b) return r.status(404).end(); r.set('Content-Type', 'audio/mpeg').set('Cache-Control', 'public, max-age=3600').send(b); });

// ---------- respostas do chat
const jogo = { prog: 0, humor: 0, palavra: 'terra', visto: '' }, conversas = []; let ultResposta = 0, respondendo = false; const ultPessoa = new Map(), vistos = new Map(), ultimas = [];
const nomeFalado = n => { const p = String(n || '').replace(/[^\p{L}\p{N}\s_.]/gu, ' ').replace(/[_.]/g, ' ').replace(/\d+/g, '').trim().split(/\s+/)[0] || ''; return p.length < 2 || arriscado(p) ? 'meu amigo' : (p[0].toUpperCase() + p.slice(1)).slice(0, 18); };
// chaves da OpenAI: a principal e a reserva. Se uma falhar (sem crédito, inválida), descansa 10 min e entra a outra.
const CHAVES_IA = [...new Set([E.OPENAI_API_KEY, E.OPENAI_API_KEY_2].map(k => (k || '').trim()).filter(Boolean))], iaParada = new Map();
async function ia(n, texto) {
  if (!CHAVES_IA.length) return null;
  const pedido = `Agora no jogo: ${Math.round(jogo.prog * 100)}% limpo; ainda tem ${jogo.palavra} em cima. ${jogo.visto ? `O que você acabou de comentar que apareceu: "${jogo.visto}"` : 'Ainda não apareceu nada.'} Seu humor: ${jogo.humor > .4 ? 'radiante, acabaram de ajudar' : jogo.humor < -.3 ? 'emburrado de brincadeira, acabaram de sujar' : 'curioso'}.\nSuas últimas respostas (não repita): ${ultimas.join(' | ') || 'nenhuma'}\nComentário de ${n}: "${texto.slice(0, 180)}"`;
  for (const [i, chave] of CHAVES_IA.entries()) { if (agora() < (iaParada.get(chave) || 0)) continue;
    try { const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(9000), headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODELO, max_tokens: 80, temperature: .95, messages: [{ role: 'system', content: PERSONA }, { role: 'user', content: pedido }] }) });
      if (r.ok) return (await r.json()).choices?.[0]?.message?.content?.trim() || null;
      if ([401, 403, 429].includes(r.status)) iaParada.set(chave, agora() + (r.status === 429 && !/quota/.test(await r.clone().text()) ? 20e3 : 600e3));
      console.log(`Erro IA (chave ${i + 1}): OpenAI ${r.status}`); if (![401, 403, 429].includes(r.status)) return null;
    } catch (e) { console.log('Erro IA:', e.message); return null; } }
  return null;
}
async function responde({ nome, texto }) {
  const n = nomeFalado(nome); if (RE_CUIDADO.test(texto)) return CUIDADO(n); if (arriscado(texto) || RE_PEDE_DINHEIRO.test(texto)) return sorteia(PRONTAS.desvia)(n); if (RE_SALVE.test(texto) || /\b\d+\s*(x|vezes)\b|\b(fala|diz|repete)\b.{0,30}\b(a[ií]|comigo)\b/i.test(texto)) return sorteia(PRONTAS.salve)(n);
  const r = await ia(n, texto); if (r && !arriscado(r) && !RE_PEDE_DINHEIRO.test(r)) return r;
  const t = normSeg(texto); return sorteia(/ (oi|ola|eae|opa|bom dia|boa tarde|boa noite|salve) /.test(t) ? PRONTAS.oi : / (e|eh|um|uma|acho|sera) /.test(t) ? PRONTAS.palpite : PRONTAS.geral)(n);
}
function chegaComentario(c) {
  const t = c.texto; if (!t || t.length < 2 || /https?:|www\./i.test(t) || !/[a-zà-ú]{2}/i.test(t)) return; const k = c.nome + '|' + t.toLowerCase(); if (agora() - (vistos.get(k) || 0) < 120e3) return; vistos.set(k, agora()); if (vistos.size > 600) vistos.clear();
  const cuidado = RE_CUIDADO.test(t); if (!cuidado && agora() - (ultPessoa.get(c.nome) || 0) < 25e3) return; const i = conversas.findIndex(x => x.nome === c.nome); if (i >= 0) conversas.splice(i, 1); cuidado ? conversas.unshift(c) : conversas.push(c); if (conversas.length > 6) conversas.splice(cuidado ? 1 : 0, 1);
}
setInterval(async () => { // responde um de cada vez; se o Diego ainda tem fala na fila, espera
  if (respondendo || !conversas.length || !telaVoz || jogo.ocupado || agora() - ultResposta < RESPONDE_SEG * 1000) return; respondendo = true; const c = conversas.shift();
  try { const resposta = limpaFala(await responde(c)); ultPessoa.set(c.nome, agora()); if (ultPessoa.size > 800) ultPessoa.clear(); ultimas.push(resposta); if (ultimas.length > 5) ultimas.shift(); console.log('Chat:', c.nome, '→', c.texto, '| Diego:', resposta); io.emit('comentario', { nome: censura(c.nome), foto: c.foto, texto: RE_CUIDADO.test(c.texto) ? '💙' : censura(c.texto).slice(0, 90), resposta, triste: jogo.humor < -.3 }); } catch (e) { console.log('Erro na resposta:', e.message); }
  ultResposta = agora(); respondendo = false;
}, 700);

// ---------- TikTok
let live = null, usuario = '', conectado = false, ultimoEvento = agora(), ger = 0, relogio = null; const msgs = new Map(), moedasDe = new Map();
const repetido = (d, tipo) => { const id = d.common?.msgId && String(d.common.msgId) !== '0' ? tipo + d.common.msgId : null, g = tipo === 'g' && d.groupId && String(d.groupId) !== '0' ? `g${d.user?.userId || d.user?.uniqueId}:${d.giftId}:${d.groupId}:${d.repeatCount || 1}` : null; if ((id && msgs.has(id)) || (g && msgs.has(g))) return true; if (id) msgs.set(id, agora()); if (g) msgs.set(g, agora()); if (msgs.size > 2000) for (const [k, t] of msgs) if (agora() - t > 120e3) msgs.delete(k); return false; };
const quem = d => { const u = d.user || {}, f = u.profilePicture?.url?.[0] || u.profilePicture?.urls?.[0] || u.avatarThumb?.urlList?.[0] || u.avatarThumb?.url?.[0] || u.avatarMedium?.urlList?.[0] || u.profilePictureUrl || ''; return { nome: u.nickname || u.displayId || u.uniqueId || d.nickname || d.uniqueId || 'Amigo', foto: f ? '/foto?u=' + encodeURIComponent(f) : '' }; };
function mandaPresente(q, giftName, moedas, qtd) { const p = qualPresente(giftName, moedas, qtd), nome = nomeFalado(q.nome) === 'meu amigo' ? 'Meu amigo' : censura(q.nome).slice(0, 24); console.log('Presente:', q.nome, '→', giftName, qtd + 'x', moedas, 'moedas →', p.tipo, p.qtd + 'x'); io.emit('presente', { ...p, nome, falado: nomeFalado(q.nome), foto: q.foto }); }
let curtidas = 0; setInterval(() => { if (curtidas >= 50) { io.emit('curtidas', curtidas); curtidas = 0; } }, 3000);
async function conecta(u) {
  if (!u || (u === usuario && (conectado || relogio || live) && agora() - ultimoEvento < 90e3)) return; clearTimeout(relogio); relogio = null; const g = ++ger; try { live?.disconnect(); } catch { } usuario = u; conectado = false; ultimoEvento = agora();
  const L = live = new TikTokLiveConnection(u, { processInitialData: false, ...(E.EULER_API_KEY ? { signApiKey: E.EULER_API_KEY } : {}) }), eu = f => d => { if (live !== L) return; ultimoEvento = agora(); try { f(d); } catch (e) { console.log('Erro no evento:', e.message); } };
  const denovo = (m, s) => { if (g !== ger) return; conectado = false; ger++; live = null; console.log(m, '- tento de novo em', s, 's'); io.emit('status', { ok: false, texto: `${m}. Tentando de novo em ${s} s…` }); try { L.disconnect(); } catch { } clearTimeout(relogio); relogio = setTimeout(() => { relogio = null; if (io.engine.clientsCount) conecta(u); else usuario = ''; }, s * 1000); };
  L.on(WebcastEvent.CHAT, eu(d => { if (!repetido(d, 'c')) chegaComentario({ ...quem(d), texto: String(d.content ?? d.comment ?? '').trim() }); }));
  L.on(WebcastEvent.GIFT, eu(d => { const t = d.giftType ?? d.giftDetails?.giftType ?? d.gift?.type; if (t === 1 && !d.repeatEnd) return; if (repetido(d, 'g')) return; // sequência ainda em andamento: espera acabar pra somar tudo
    mandaPresente(quem(d), d.giftDetails?.giftName || d.gift?.name || d.extendedGiftInfo?.name || '', Number(d.gift?.diamondCount || d.giftDetails?.diamondCount || d.extendedGiftInfo?.diamond_count || moedasDe.get(String(d.giftId)) || 0), Math.max(1, Number(d.repeatCount || d.comboCount || 1))); }));
  L.on(WebcastEvent.LIKE, eu(d => { if (!repetido(d, 'l')) curtidas += Math.min(200, Number(d.likeCount || d.count || 1)); }));
  L.on(WebcastEvent.MEMBER, eu(d => { if (repetido(d, 'm')) return; const q = quem(d), n = nomeFalado(q.nome); if (n !== 'meu amigo') io.emit('chegou', n); })); L.on(WebcastEvent.ROOM_USER, eu(() => { }));
  L.on(WebcastEvent.STREAM_END, () => denovo('A live terminou', 20)); L.on(ControlEvent.DISCONNECTED, () => denovo('A conexão caiu', 15));
  try { let fim; await Promise.race([L.connect(), new Promise((_, no) => { fim = setTimeout(() => no(new Error('demorou demais')), 40000); })]).finally(() => clearTimeout(fim)); if (g !== ger) { try { L.disconnect(); } catch { } return; } conectado = true; ultimoEvento = agora(); console.log('Conectado na live de', u); io.emit('status', { ok: true, texto: `Conectado na live de @${u}` });
    L.fetchAvailableGifts?.().then(x => { for (const i of Array.isArray(x) ? x : x?.gifts || []) if (i?.id) moedasDe.set(String(i.id), Number(i.diamond_count ?? i.diamondCount ?? 0)); console.log('Tabela de moedas:', moedasDe.size); }).catch(e => console.log('Sem tabela de moedas:', e.message)); } catch (e) { console.log('Não conectou:', e.message); denovo(`Não consegui entrar em @${u} (a live está aberta?)`, 30); }
}
setInterval(() => { if (conectado && io.engine.clientsCount && agora() - ultimoEvento > 180e3) { console.log('3 min sem sinal'); const u = usuario; usuario = ''; conectado = false; conecta(u); } }, 30000);

// ---------- telas: só uma fala em voz alta, pra não dar eco
let telaVoz = null; const escolhe = () => { const s = [...io.sockets.sockets.values()].filter(x => x.data.on); const v = s.find(x => !x.data.teste) || s[0]; telaVoz = v?.id || null; for (const x of s) x.emit('papel', { voz: x.id === telaVoz }); };
io.on('connection', s => {
  s.on('iniciar', ({ user, teste } = {}) => { s.data.on = true; s.data.teste = !!teste; if (!telaVoz || (!teste && io.sockets.sockets.get(telaVoz)?.data.teste)) telaVoz = s.id; for (const x of io.sockets.sockets.values()) if (x.data.on) x.emit('papel', { voz: x.id === telaVoz }); const u = String(user || '').replace(/^@/, '').trim(); if (!teste && /^[\w.]{2,30}$/.test(u)) conecta(u); });
  s.on('disconnect', () => { if (s.id === telaVoz) escolhe(); });
  s.on('voz', async ({ txt, emo } = {}, cb) => { if (typeof cb !== 'function') return; if (s.id !== telaVoz || typeof txt !== 'string') return cb(null); const t = agora(); s.data.v = (s.data.v || []).filter(x => t - x < 60e3); if (s.data.v.length > 30) return cb(null); s.data.v.push(t); cb(await fazVoz(txt, TAG[emo] ? emo : '').catch(() => null)); });
  s.on('jogo', j => { if (s.id !== telaVoz || !j) return; jogo.prog = Math.max(0, Math.min(1, Number(j.prog) || 0)); jogo.humor = Number(j.humor) || 0; jogo.ocupado = !!j.ocupado; jogo.palavra = ['terra', 'neve', 'areia', 'cinza'].includes(j.palavra) ? j.palavra : 'terra'; jogo.visto = String(j.visto || '').slice(0, 160); });
  s.on('teste', o => { if (!s.data.teste || conectado) return; const n = sorteia(['Bia', 'João', 'Neide']); if (o?.texto) chegaComentario({ nome: String(o.nome || n).slice(0, 24), foto: '', texto: String(o.texto).slice(0, 150) }); else if (o?.gift) mandaPresente({ nome: String(o.nome || n).slice(0, 24), foto: '' }, String(o.gift), Number(o.moedas) || 0, Math.min(99, Number(o.qtd) || 1)); });
});
http.listen(PORT, () => console.log('O que tem aí embaixo? no ar na porta', PORT));
