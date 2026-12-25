'use strict';
/* =====================================================================
   ALEMÃO EM 60 DIAS — motor da aplicação
   1 Utilitários · 2 Estado · 3 Voz · 4 Gerador de exercícios · 5 Correcção
   6 Repetição espaçada · 7 Sessão de exercícios · 8 Ecrãs · 9 Arranque
   Para acrescentar B1, B2…: juntar aulas a LESSONS e módulos a MODS.
   ===================================================================== */

/* ===== 1. UTILITÁRIOS ===== */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY = 864e5;
const TOTAL = LESSONS.length;
const L = n => LESSONS[n - 1];
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const dkey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fdate = t => new Date(t).toLocaleDateString('pt-PT', {day: 'numeric', month: 'short'});
const CATS = {V:'Vocabulário', G:'Gramática', A:'Artigos (der, die, das)', C:'Conjugação', F:'Construção de frases', O:'Ortografia', P:'Pronúncia (regras de leitura)', R:'Fala (texto reconhecido)', K:'Compreensão'};
const KINDS = {aula:'Teste da aula', pratica:'Exercícios da aula', teste:'Teste', modulo:'Teste de módulo', revisao:'Revisão de erros', oral:'Teste oral', exame:'Simulacro'};
const ICON = {
  painel:'<path d="M4 19V9M10 19V4M16 19v-7M21 19H3"/>', aulas:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13"/>',
  testes:'<path d="M4 6l2 2 3-4M4 16l2 2 3-4M13 6h7M13 16h7"/>', notas:'<path d="M4 17l5-6 4 3 7-9M20 5v5M20 5h-5"/>',
  erros:'<path d="M4 12a8 8 0 1 0 3-6M4 4v4h4"/>', mais:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  say:'<path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6"/>', mic:'<path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4"/>'};
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const sayBtn = (t, slow) => `<button class="say" data-say="${esc(t)}"${slow ? ' data-slow="1"' : ''} aria-label="Ouvir ${slow ? 'devagar ' : ''}${esc(t)}">${slow ? '<small>½</small>' : svg('say')}</button>`;

/** Marcação simples: **negrito** e *alemão* (tocável para ouvir). */
function md(s) {
  let out = '', b = false, d = false;
  for (const p of esc(s).split(/(\*{1,3})/)) {
    if (!/^\*+$/.test(p)) { out += p; continue; }
    if (p.length === 2) { out += b ? '</b>' : '<b>'; b = !b; }
    else if (p.length === 1) { if (b) out += '</b>'; out += d ? '</i>' : '<i class="de" lang="de">'; d = !d; if (b) out += '<b>'; }
    else { if (b) out += '</b>'; out += d ? '</i>' : '<i class="de" lang="de">'; d = !d; b = !b; if (b) out += '<b>'; }
  }
  return out;
}
/** Bloco de teoria: parágrafos, listas e tabelas. */
function block(lines) {
  let h = '', ul = false, tb = [];
  const flush = () => {
    if (ul) { h += '</ul>'; ul = false; }
    if (tb.length) {
      const [hd, ...rows] = tb, w = Math.max(...tb.map(r => r.length));
      const cells = (r, t) => Array.from({length: w}, (_, i) => `<${t}>${md(r[i] || '')}</${t}>`).join('');
      h += `<div class="scroll"><table>${hd.some(Boolean) ? `<thead><tr>${cells(hd, 'th')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${cells(r, 'td')}</tr>`).join('')}</tbody></table></div>`;
      tb = [];
    }
  };
  for (const l of lines) {
    if (l[0] === '|') { if (ul) flush(); tb.push(l.slice(1).split('|').map(x => x.trim())); }
    else if (l.startsWith('- ')) { if (tb.length) flush(); if (!ul) { h += '<ul>'; ul = true; } h += `<li>${md(l.slice(2))}</li>`; }
    else { flush(); h += `<p>${md(l)}</p>`; }
  }
  flush();
  return h;
}
/** Artigo com a cor do género. */
const colour = de => { const m = /^(der|die|das) (.+)/.exec(de); return m && !PLONLY.has(de) ? `<span class="${m[1]}">${m[1]}</span> ${esc(m[2])}` : esc(de); };
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2800); }
/** Pergunta de confirmação dentro da página. Devolve uma promessa. */
function ask(title, text, yes, bad) {
  const d = $('#dlg');
  d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn ${bad ? 'bad' : ''}" value="1">${esc(yes)}</button><button class="btn alt" value="0">Cancelar</button></div>`;
  d.showModal();
  return new Promise(r => { d.onclose = () => r(d.returnValue === '1'); d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.oncancel = () => { d.returnValue = '0'; }; });
}

/* ===== 2. ESTADO (LocalStorage) ===== */
const KEY = 'alemao60.v1';
const blank = () => ({app: 'alemao60', v: 1, start: Date.now(), les: {}, log: [], srs: {}, errs: {}, days: {}, run: null, set: {rate: .9, voice: '', theme: '', mic: ''}, id: Math.random().toString(36).slice(2)});
let S = blank();
let storageOK = true, recovered = '', seenRev = '';
const ls = {get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v)};
/** Lê o progresso. Se estiver estragado, guarda-o à parte e tenta a cópia do último dia. */
function load() {
  let raw = null;
  try { raw = ls.get(KEY); ls.set(KEY + '.t', ls.get(KEY + '.t') > 1 ? ls.get(KEY + '.t') : String(Date.now())); seenRev = ls.get(KEY + '.rev') || ''; }
  catch (e) { storageOK = false; return; }
  if (!raw) return;
  try { S = clean(JSON.parse(raw)); const d = dkey(); if (ls.get(KEY + '.bakd') !== d) { ls.set(KEY + '.bak', raw); ls.set(KEY + '.bakd', d); } }
  catch (e) {
    try { ls.set(KEY + '.mau', raw); } catch (x) {}
    try { S = clean(JSON.parse(ls.get(KEY + '.bak'))); recovered = 'Os dados estavam danificados. Recuperei a cópia do último dia de estudo.'; }
    catch (x) { recovered = 'Os dados estavam danificados e não havia cópia. Se tiveres um ficheiro exportado, importa-o em Mais.'; }
  }
}
/** Junta o progresso escrito por outro separador, sem perder nada de nenhum dos dois. */
function merge(o) {
  for (const [n, b] of Object.entries(o.les)) { const a = S.les[n]; if (!a) { S.les[n] = b; continue; } a.done = Math.min(a.done || Infinity, b.done || Infinity); if (a.done === Infinity) a.done = 0; a.best = Math.max(a.best, b.best); if (b.t > a.t) { a.t = b.t; a.last = b.last; } a.st = {...b.st, ...a.st}; if (b.w && (!a.w || b.wt > a.wt)) { a.w = b.w; a.wt = b.wt; } }
  const k = x => x.t + x.k + x.l, have = new Set(S.log.map(k)); S.log.push(...o.log.filter(x => !have.has(k(x)))); S.log.sort((a, b) => a.t - b.t);
  for (const [i, b] of Object.entries(o.srs)) { const a = S.srs[i]; if (!a || b.ok + b.ko > a.ok + a.ko) S.srs[i] = b; }
  for (const [i, b] of Object.entries(o.errs)) { const a = S.errs[i]; if (!a || b.t > a.t || (b.t === a.t && b.done)) S.errs[i] = b; }
  for (const [i, b] of Object.entries(o.days)) { const a = S.days[i]; if (!a || b.n > a.n) S.days[i] = b; }
}
function save(force) {
  try {
    const rev = ls.get(KEY + '.rev') || '';
    if (!force && rev !== seenRev) { try { const o = clean(JSON.parse(ls.get(KEY))); if (o.id === S.id) merge(o); else { const run = S.run; S = o; S.run = run; } } catch (e) {} }
    ls.set(KEY, JSON.stringify(S)); seenRev = Date.now() + '.' + Math.random(); ls.set(KEY + '.rev', seenRev); storageOK = true;
  } catch (e) { storageOK = false; }
}
/** Um exercício guardado só é aceite se tiver tudo o que é preciso para o mostrar. */
function okEx(x) {
  const str = v => typeof v === 'string', arr = v => Array.isArray(v) && v.length > 0 && v.every(str);
  return !!x && Object.hasOwn(RENDER, x.y) && str(x.q) && str(x.id) && str(x.it) && str(x.w) && str(x.h) && !!CATS[x.c] && !!LESSONS[x.l - 1]
    && (x.y === 'mc' ? arr(x.o) && x.o.length > 1 && str(x.a) : arr(x.a)) && (x.y !== 'or' || arr(x.t)) && (x.y !== 'oq' || str(x.mo)) && [x.au, x.tx, x.tt, x.sub].every(v => v === undefined || str(v));
}
/** Aceita só a forma esperada: protege contra ficheiros importados estragados. */
function clean(o) {
  if (!o || o.app !== 'alemao60' || typeof o.les !== 'object' || !Array.isArray(o.log)) throw new Error('formato');
  const b = blank(), num = x => Number.isFinite(+x) ? +x : 0, obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  b.start = num(o.start) || b.start;
  for (const [k, v] of Object.entries(obj(o.les))) if (+k >= 1 && +k <= TOTAL && v) b.les[+k] = {done: num(v.done), best: num(v.best), last: num(v.last), t: num(v.t), st: obj(v.st), w: String(v.w || '').slice(0, 5000), wt: num(v.wt)};
  b.log = o.log.filter(x => x && KINDS[x.k]).map(x => ({t: num(x.t), k: String(x.k), r: num(x.r), l: String(x.l || ''), s: num(x.s), ok: num(x.ok), n: num(x.n), c: obj(x.c), o: num(x.o), on: num(x.on)}));
  for (const [k, v] of Object.entries(obj(o.srs))) if (v) b.srs[k] = {b: num(v.b), due: num(v.due), ok: num(v.ok), ko: num(v.ko)};
  for (const [k, v] of Object.entries(obj(o.errs))) if (v && okEx(v.ex)) b.errs[k] = {ex: v.ex, a: String(v.a || ''), c: /sp|oq/.test(v.ex.y) ? 'R' : CATS[v.c] ? v.c : 'G', n: num(v.n), t: num(v.t), done: num(v.done), w: String(v.w || '')};
  for (const [k, v] of Object.entries(obj(o.days))) if (/^\d{4}-\d\d-\d\d$/.test(k)) b.days[k] = {n: num(v.n), ok: num(v.ok), s: num(v.s)};
  if (o.run && Array.isArray(o.run.list) && o.run.list.every(okEx) && Array.isArray(o.run.res) && KINDS[o.run.k]) b.run = {...o.run, i: num(o.run.i), l: String(o.run.l || '')};
  b.id = typeof o.id === 'string' ? o.id : 'a' + b.start;
  b.log.forEach(x => { if (x.on && x.c.P && !x.c.R) { x.c.R = x.c.P; delete x.c.P; } });      // versões antigas contavam a fala como pronúncia
  const s = obj(o.set); b.set = {mic: ['any', 'local', 'off'].includes(s.mic) ? s.mic : '', rate: Math.min(1.2, Math.max(.5, num(s.rate) || .9)), voice: String(s.voice || ''), theme: ['light', 'dark'].includes(s.theme) ? s.theme : ''};
  return b;
}
const les = n => S.les[n] || (S.les[n] = {done: 0, best: 0, last: 0, t: 0, st: {}});
const isDone = n => !!(S.les[n] && S.les[n].done);
const unlocked = n => n === 1 || isDone(n - 1);
const doneList = () => LESSONS.filter(l => isDone(l.d)).map(l => l.d);
const nextLesson = () => { for (let n = 1; n <= TOTAL; n++) if (!isDone(n)) return n; return 0; };
/** Matéria que já pode sair em testes: aulas concluídas e a aula em curso, se a teoria e o vocabulário já foram vistos. */
const taught = () => LESSONS.filter(l => isDone(l.d) || (S.les[l.d] && S.les[l.d].st.v)).map(l => l.d);
function touch(ok) { const d = S.days[dkey()] || (S.days[dkey()] = {n: 0, ok: 0, s: 0}); if (ok !== undefined) { d.n++; if (ok) d.ok++; } return d; }
function streak() {
  const has = t => { const d = S.days[dkey(t)]; return d && d.n > 0; };
  const t = new Date(); t.setHours(12, 0, 0, 0); let n = 0;
  if (!has(+t)) t.setDate(t.getDate() - 1);       // hoje ainda conta como em aberto
  while (has(+t)) { n++; t.setDate(t.getDate() - 1); }
  return n;
}

/* ===== 3. VOZ: síntese e reconhecimento ===== */
const TTS = window.speechSynthesis;
let voices = [];
function loadVoices() { voices = TTS ? TTS.getVoices().filter(v => /^de/i.test(v.lang)) : []; }
if (TTS) { loadVoices(); TTS.addEventListener?.('voiceschanged', loadVoices); }
function say(text, slow) {
  if (!TTS) { toast('Este browser não consegue ler em voz alta.'); return; }
  const t = String(text).replace(/\s*\/\s*/g, ', ').replace(/[„“"…–]/g, ' ').trim();
  if (!t) return;
  TTS.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'de-DE'; u.rate = slow ? .55 : S.set.rate;
  const v = voices.find(v => v.name === S.set.voice) || voices.find(v => /^de[-_]DE/i.test(v.lang)) || voices[0];
  if (v) u.voice = v;
  u.onerror = e => { if (!/interrupted|canceled/.test(e.error)) toast('Não foi possível ler em voz alta. Confirma se tens uma voz alemã instalada.'); };
  TTS.speak(u);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
/** Há exercícios de fala? Só se o browser souber ouvir e a pessoa não os tiver desligado. */
const canSpeak = () => !!SR && S.set.mic !== 'off';
/* Reconhecimento no próprio dispositivo: 'available', 'downloadable', 'downloading', 'unavailable' ou '' (o browser não tem) */
let localSR = '';
const LOCAL = {langs: ['de-DE'], processLocally: true};
async function checkLocal() { try { localSR = SR && SR.available ? await SR.available(LOCAL) : ''; } catch (e) { localSR = ''; } return localSR; }
/** Antes do primeiro uso: explica para onde vai a voz e deixa escolher. */
async function micConsent() {
  if (S.set.mic) return S.set.mic !== 'off';
  await checkLocal();
  const d = $('#dlg'), loc = localSR === 'available';
  d.innerHTML = `<h2>Para onde vai a tua voz</h2><p>${loc ? 'Este browser consegue reconhecer alemão no próprio dispositivo. Assim, o áudio não sai daqui.' : 'Para passar a tua voz a texto, o browser pode enviar o áudio para um servidor do fabricante. No Chrome é a Google.'}</p><p>Esta aplicação não guarda o áudio nem o envia: fica só com o texto reconhecido, neste browser. Não digas dados pessoais verdadeiros; inventa nomes e números.</p><div style="display:grid;gap:10px">${loc ? '<button class="btn" value="local">Usar só no dispositivo</button>' : '<button class="btn" value="any">Aceitar e falar</button>'}<button class="btn alt" value="off">Não usar o microfone</button></div><p style="margin:14px 0 0"><small>Podes mudar isto em Mais.</small></p>`;
  d.returnValue = ''; d.showModal();
  const v = await new Promise(r => { d.onclose = () => r(d.returnValue); d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.oncancel = () => { d.returnValue = ''; }; });
  if (['any', 'local', 'off'].includes(v)) { S.set.mic = v; save(); }
  return v === 'any' || v === 'local';
}
const MIC_ERR = {
  'not-allowed': 'O microfone está bloqueado. Toca no cadeado ao lado do endereço, permite o microfone e tenta de novo.',
  'service-not-allowed': 'O browser recusou o reconhecimento de voz nesta página. Abre-a no Chrome, de preferência por https.',
  'no-speech': 'Não ouvi nada. Aproxima-te do microfone e tenta de novo.',
  'audio-capture': 'Não encontrei nenhum microfone. Liga um e tenta de novo.',
  'network': 'O reconhecimento de voz precisa de ligação à Internet. Verifica a ligação e tenta de novo.',
  'language-not-supported': 'Este browser não reconhece alemão. Experimenta o Chrome.'};
let rec = null;
/** Ouve uma vez. cb recebe {alts:[…]} ou {err:'…'}. */
function listen(onPartial, cb) {
  if (!SR) { cb({err: 'Este browser não tem reconhecimento de voz. Usa o Chrome no computador ou no Android.'}); return; }
  TTS?.cancel(); stopRec();
  const r = rec = new SR(); let done = false;
  const end = x => { if (done) return; done = true; clearTimeout(tm); if (rec === r) rec = null; cb(x); };
  if (S.set.mic === 'local' && localSR !== 'available') { rec = null; cb({err: 'Escolheste reconhecer só no dispositivo, mas o alemão não está instalado aqui. Vai a Mais, Definições.'}); return; }
  if (localSR === 'available') r.processLocally = true;
  r.lang = 'de-DE'; r.interimResults = true; r.maxAlternatives = 4; r.continuous = false;
  r.onresult = e => {
    const last = e.results[e.results.length - 1];
    // No Android cada resultado pode já trazer o texto todo: só se junta o que ainda não está lá
    const before = [...e.results].slice(0, -1).map(x => x[0].transcript.trim()).join(' '), full = t => (t = t.trim(), !before || t.toLowerCase().startsWith(before.toLowerCase()) ? t : before + ' ' + t);
    if (last.isFinal) end({alts: [...last].map(a => full(a.transcript)), conf: last[0].confidence});
    else onPartial(full(last[0].transcript));
  };
  r.onerror = e => end({err: MIC_ERR[e.error] || (e.error === 'aborted' ? '' : 'O reconhecimento falhou (' + e.error + '). Tenta de novo.')});
  r.onend = () => end({err: MIC_ERR['no-speech']});
  const tm = setTimeout(() => { try { r.stop(); } catch (e) {} }, 15000);
  try { r.start(); } catch (e) { end({err: 'Não foi possível ligar o microfone. Tenta de novo.'}); }
}
function stopRec() { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } }

/* Gravação local para a pessoa se comparar com o modelo. Fica só na memória e desaparece ao mudar de pergunta. */
let recd = null, clip = '';
function dropClip() { if (recd) { try { recd.stop(); } catch (e) {} recd = null; } if (clip) { URL.revokeObjectURL(clip); clip = ''; } }
async function recordVoice(btn) {
  if (recd) { recd.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Este browser não consegue gravar nesta página.'); return; }
  let st; try { st = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { toast(MIC_ERR[e.name === 'NotFoundError' ? 'audio-capture' : 'not-allowed']); return; }
  if (!btn.isConnected) { st.getTracks().forEach(t => t.stop()); return; }
  dropClip(); TTS?.cancel(); const parts = [], m = recd = new MediaRecorder(st);
  m.ondataavailable = e => parts.push(e.data);
  m.onstop = () => { st.getTracks().forEach(t => t.stop()); clearTimeout(tm); if (recd === m) recd = null; if (!btn.isConnected) return; btn.textContent = 'Gravar outra vez'; clip = URL.createObjectURL(new Blob(parts, {type: m.mimeType})); $('#clip').innerHTML = '<audio controls style="width:100%"></audio>'; $('#clip audio').src = clip; };
  const tm = setTimeout(() => { if (m.state === 'recording') m.stop(); }, 12000);
  m.start(); btn.textContent = 'Parar a gravação';
}
/** Sons da frase que costumam falhar a um português. É um guia para o ouvido, não uma avaliação. */
const SOUNDS = [[/ü/i, '**ü**: diz «i» com os lábios em «u»'], [/ö/i, '**ö**: diz «ê» com os lábios em «o»'], [/[aou]ch/i, '**ch** depois de a, o, u: raspado na garganta'], [/([eiäöü]|ei|eu)ch|ig\b/i, '**ch** suave: um sopro no céu-da-boca'], [/(^|\s)h[a-zäöü]/i, '**h** no início: ouve-se, soprado'], [/w/i, '**w**: é o nosso «v»'], [/z/i, '**z**: «ts»'], [/(^|\s)(st|sp)/i, '**st, sp** no início: «xt», «xp»'], [/(^|\s)s[aeiouäöü]/i, '**s** antes de vogal: «z»'], [/s(\s|[.?!,]|$)/i, '**s** final: «ss», nunca «x»'], [/ei/i, '**ei**: «ai»'], [/e(\s|[.?!,]|$)/i, '**e** final: ouve-se sempre']];
const soundTips = t => SOUNDS.filter(([re]) => re.test(t)).slice(0, 3).map(x => x[1]);

/** Número → palavras alemãs, porque o reconhecimento devolve «20» em vez de «zwanzig». */
function numDE(n) {
  const u = ['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'], z = ['','','zwanzig','dreißig','vierzig','fünfzig','sechzig','siebzig','achtzig','neunzig'];
  const e = x => x === 1 ? 'ein' : numDE(x);
  if (n < 20) return u[n];
  if (n < 100) return (n % 10 ? e(n % 10) + 'und' : '') + z[Math.floor(n / 10)];
  if (n < 1000) return e(Math.floor(n / 100)) + 'hundert' + (n % 100 ? numDE(n % 100) : '');
  if (n < 1e6) return e(Math.floor(n / 1000)) + 'tausend' + (n % 1000 ? numDE(n % 1000) : '');
  return String(n);
}
/** Palavras comparáveis: minúsculas, sem pontuação, ß=ss, ä=ae, números por extenso. */
const spoken = s => String(s).toLowerCase()
  .replace(/(\d{1,2})[:.](\d{2})( uhr)?/g, (_, a, b) => `${numDE(+a)} uhr ${+b ? numDE(+b) : ''}`)
  .replace(/€/g, ' euro ').replace(/\d+/g, x => ' ' + numDE(+x) + ' ')
  .replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
  .replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);

/* ===== 4. GERADOR DE EXERCÍCIOS =====
   Um exercício: {y:tipo, id, it:chave de repetição, c:categoria, l:aula, q, …, w:explicação}
   Tipos: mc escolha · wr escrita · or ordenar · sp repetir oralmente · oq resposta oral */
/* Só existem no plural: o «die» deles não é feminino */
const PLONLY = new Set(['die Leute', 'die Eltern', 'die Großeltern', 'die Geschwister', 'die Pommes', 'die Schmerzen', 'die Unterlagen']);
const WORDS = LESSONS.flatMap(l => l.v.map((v, i) => ({de: v[0], pt: v[1], pr: v[2], pl: v[3], l: l.d, i, id: `w${l.d}.${i}`, art: PLONLY.has(v[0]) ? '' : (/^(der|die|das) [A-ZÄÖÜ]/.exec(v[0]) || [])[1] || ''})));
const byLesson = n => WORDS.filter(w => w.l === n);
/* O que está entre parênteses distingue palavras parecidas: «pôr (de pé)» não é «pôr (deitado)» */
const ptQual = s => (s.match(/\([^)]*\)/g) || []).join();
const ptParts = s => s.replace(/\([^)]*\)/g, '').split(/[\/,;]/).map(x => x.trim().toLowerCase()).filter(Boolean);
const wordN = w => w.de.replace(/^(der|die|das) /, '');

/** Porque é que o nome tem este artigo. Só invoca uma regra quando ela se aplica mesmo. */
const WOMEN = /^(Frau|Mutter|Schwester|Tochter)$/, DOER = /^(Lehrer|Schüler|Computer|Mechaniker|Schauspieler|Schriftsteller|Besitzer)$/, MALE_E = /^(Kollege|Kunde)$/;
function whyArt(w) {
  const n = wordN(w), a = w.art, head = `*${w.de}* = ${w.pt}. `, no = `Não há regra que ajude: aprende *${w.de}* como se fosse uma só palavra.`;
  const tail = WORDS.find(x => x.art && x !== w && wordN(x).length > 3 && n.length > wordN(x).length + 2 && n.endsWith(wordN(x).toLowerCase()) && x.art === a);
  if (WOMEN.test(n)) return head + 'Os nomes de pessoas do sexo feminino são quase todos femininos.';
  if (tail) return head + `É uma palavra composta: manda a última peça, *${tail.de}*.`;
  if (/(ung|heit|keit|schaft)$/.test(n)) return head + 'Os nomes em *-ung, -heit, -keit* e *-schaft* são sempre femininos.';
  if (/(ion|tät|ik)$/.test(n) && a === 'die') return head + 'As terminações *-ion, -tät* e *-ik* são femininas.';
  if (/(äd|öt)chen$/.test(n)) return head + 'Os diminutivos em *-chen* são sempre neutros.';
  if (/(tin|din)$/.test(n) && a === 'die') return head + 'Os nomes de pessoas do sexo feminino em *-in* são femininos.';
  if (/eum$/.test(n)) return head + 'Os nomes de origem latina em *-um* são neutros.';
  if (/(tag|woch|abend)$/i.test(n) && a === 'der') return head + 'Os dias da semana e as partes do dia com *Tag* e *Abend* são masculinos.';
  if (/^(Frühling|Sommer|Herbst|Winter)$/.test(n)) return head + 'As estações do ano são masculinas.';
  if (DOER.test(n)) return head + 'Os nomes em *-er* que indicam quem ou o que faz a acção são masculinos.';
  if (MALE_E.test(n)) return head + 'Os nomes de homens em *-e* são masculinos. A regra do *-e* feminino é para coisas.';
  if (/[^e]e$/.test(n)) return head + (a === 'die' ? 'Os nomes de coisas em *-e* são quase sempre femininos.' : `É uma excepção: os nomes de coisas em *-e* são quase sempre femininos, mas este é *${a}*.`);
  if (/er$/.test(n)) return head + 'A terminação *-er* só ajuda em pessoas e profissões. ' + no;
  return head + no;
}
function whyPl(w) {
  const s = wordN(w), p = w.pl.replace(/^die /, ''), um = /[äöü]/.test(p) && !/[äöü]/.test(s);
  const end = p.length > s.length ? '-' + p.slice(s.length) : '';
  return `*${w.de}* → *${w.pl}*. ` + (s === p ? 'Não muda: só o artigo mostra o plural.' : `Padrão: ${end ? 'terminação *' + end + '*' : 'sem terminação'}${um ? ', com Umlaut' : ''}.`) + (w.art === 'die' && /n$/.test(p) ? ' É o padrão normal dos femininos.' : '');
}
function whyWord(w) {
  const k = wordN(w).replace(/^sich /, ''), stem = / /.test(k) ? k : k.replace(/([a-zß]{3})en$/, '$1'), ex = L(w.l).e.find(e => new RegExp('(^|[^a-zäöüß])' + stem.replace(/[^\p{L} ]/gu, '.'), 'i').test(e[0]));
  return `*${w.de}* = ${w.pt}. Lê-se mais ou menos «${w.pr}».` + (ex ? ` Exemplo: *${ex[0]}* (${ex[1]})` : '');
}
/** Regra de ordem que explica uma frase. */
function whyOrder(de) {
  const t = `Frase certa: *${de}* `;
  if (/, (weil|dass|ob|wenn|als|bevor|damit|der|die|das|den|dem) /.test(de) || /^(Wenn|Weil|Als|Bevor) .*,/.test(de)) return t + 'Na oração subordinada, o verbo conjugado vai para o fim.';
  if (/^(Wer|Was|Wie|Wo|Woher|Wohin|Wann|Warum|Welche[rsnm]?|Worauf|Wem|Wen)\b.*\?$/.test(de)) return t + 'Numa pergunta com palavra interrogativa, o verbo vem logo a seguir a ela.';
  if (/\?$/.test(de)) return t + 'Numa pergunta de sim ou não, o verbo abre a frase.';
  if (/\.$/.test(de)) return t + 'Numa afirmação, o verbo conjugado é sempre o segundo bloco. Infinitivos, particípios e prefixos separáveis vão para o fim.';
  return t;
}
const oneSentence = s => !/[.?!–…:«].*\S/.test(s.replace(/[.?!]$/, ''));
const sentences = n => { const l = L(n), seen = new Set(); return [...l.e, ...l.dia.l.map(x => [x[1], x[2]])].filter(e => oneSentence(e[0]) && !B1S.test(e[0]) && !seen.has(e[0]) && seen.add(e[0])); };
const others = (arr, bad, n) => pick([...new Set(arr)].filter(x => !bad.includes(x)), n);

const G = {
  /* palavra: alemão → português */
  dept(w, pool) { const near = pool.filter(x => !!x.art === !!w.art && !ptParts(x.pt).some(p => ptParts(w.pt).includes(p))); return {y: 'mc', id: w.id + 'a', it: w.id, c: 'V', l: w.l, h: 'O que significa?', q: w.de, de: 1, a: w.pt, o: shuffle([w.pt, ...others(near.map(x => x.pt), [w.pt], 3)]), w: whyWord(w)}; },
  /* palavra: português → alemão */
  ptde(w, pool) { const near = pool.filter(x => !!x.art === !!w.art && !ptParts(x.pt).some(p => ptParts(w.pt).includes(p))); return {y: 'mc', id: w.id + 'b', it: w.id, c: 'V', l: w.l, h: 'Como se diz em alemão?', q: w.pt, od: 1, a: w.de, o: shuffle([w.de, ...others(near.map(x => x.de), [w.de], 3)]), w: whyWord(w)}; },
  /* escrever a palavra em alemão; aceita sinónimos já dados */
  type(w) { const alts = WORDS.filter(x => x.l <= w.l && ptQual(x.pt) === ptQual(w.pt) && ptParts(x.pt).some(p => ptParts(w.pt).includes(p))).map(x => x.de); return {y: 'wr', id: w.id + 'c', it: w.id, c: 'V', l: w.l, h: w.art ? 'Escreve em alemão, com o artigo' : 'Escreve em alemão', q: w.pt, a: [...new Set([w.de, ...alts])].flatMap(d => /^sich /.test(d) || !d.includes(' / ') ? [d] : d.split(' / ')), w: whyWord(w)}; },
  art(w) { return {y: 'mc', id: w.id + 'd', it: w.id + 'd', c: 'A', l: w.l, h: 'Que artigo?', q: '___ ' + wordN(w), de: 1, sub: w.pt, a: w.art, o: ['der', 'die', 'das'], od: 1, w: whyArt(w)}; },
  plur(w) { return {y: 'wr', id: w.id + 'e', it: w.id + 'e', c: 'V', l: w.l, h: 'Escreve o plural, com o artigo', q: w.de, de: 1, a: [w.pl], w: whyPl(w)}; },
  hear(w, pool) { return {y: 'mc', id: w.id + 'f', it: w.id, c: 'K', l: w.l, h: 'Ouve. O que significa?', au: w.de, q: '', a: w.pt, o: shuffle([w.pt, ...others(pool.filter(x => !ptParts(x.pt).some(p => ptParts(w.pt).includes(p))).map(x => x.pt), [w.pt], 3)]), w: whyWord(w)}; },
  order(n, i, e) { const t = e[0].replace(/[.?!]$/, '').split(' '); return {y: 'or', id: `s${n}.${i}o`, it: `s${n}.${i}o`, c: 'F', l: n, h: 'Põe as palavras por ordem', q: e[1], t: [t[0], ...shuffle(t.slice(1))], a: [e[0]], w: whyOrder(e[0])}; },
  dict(n, i, e) { return {y: 'wr', id: `s${n}.${i}d`, it: `s${n}.${i}d`, c: 'O', l: n, h: 'Ouve e escreve o que ouviste', au: e[0], q: '', a: [e[0]], w: `*${e[0]}* = ${e[1]}`}; },
  hearS(n, i, e, all) { return {y: 'mc', id: `s${n}.${i}h`, it: `s${n}.${i}h`, c: 'K', l: n, h: 'Ouve a frase. O que quer dizer?', au: e[0], q: '', a: e[1], o: shuffle([e[1], ...others(all.map(x => x[1]), [e[1]], 2)]), w: `Ouviste: *${e[0]}* = ${e[1]}`}; },
  readS(n, i, e, all) { return {y: 'mc', id: `s${n}.${i}m`, it: `s${n}.${i}m`, c: 'K', l: n, h: 'O que quer dizer a frase?', q: e[0], de: 1, a: e[1], o: shuffle([e[1], ...others(all.map(x => x[1]), [e[1]], 2)]), w: `*${e[0]}* = ${e[1]}`}; },
  depts(n, i, e) { return {y: 'wr', id: `s${n}.${i}t`, it: `s${n}.${i}t`, c: 'K', l: n, h: 'Traduz para português', q: e[0], de: 1, pt: 1, a: [e[1]], w: `*${e[0]}* = ${e[1]}`}; },
  speak(n, i, e) { return {y: 'sp', id: `s${n}.${i}p`, it: `s${n}.${i}p`, c: 'R', l: n, h: 'Lê em voz alta', q: e[0], sub: e[1], a: [e[0]], w: `*${e[0]}* = ${e[1]}`}; },
  oral(n, i) { const o = L(n).o[i]; return {y: 'oq', id: `o${n}.${i}`, it: `o${n}.${i}`, c: 'R', l: n, h: 'Responde em alemão, em voz alta', q: o[0], sub: o[1], a: o[2], mo: o[3], w: `Um modelo de resposta: *${o[3]}*`}; },
  /* exercícios escritos à mão */
  hand(n, i) {
    const [t, c, q, a, w] = L(n).q[i], b = {id: `q${n}.${i}`, it: `q${n}.${i}`, c, l: n, w};
    if (t === 'm') return {...b, y: 'mc', h: 'Escolhe a resposta certa', q, a: a[0], o: shuffle(a), auto: 1};
    if (t === 'g') return {...b, y: 'wr', h: 'Completa o espaço', q, de: 1, a};
    return {...b, y: 'wr', h: 'Traduz para alemão', q, a};
  },
  read(n, i) { const r = L(n).read, [q, a, w] = r.q[i]; return {y: 'mc', id: `r${n}.${i}`, it: `r${n}.${i}`, c: 'K', l: n, h: 'Lê o texto e responde', tx: r.x, tt: r.t, q, a: a[0], o: shuffle(a), auto: 1, w}; },
  /* compreender uma fala dentro do diálogo da aula */
  dlg(n, i) { const d = L(n).dia, [who, de, pt] = d.l[i]; return {y: 'mc', id: `d${n}.${i}`, it: `d${n}.${i}`, c: 'K', l: n, h: 'Lê o diálogo e responde', tx: d.l.map(x => x[0] + ': ' + x[1]).join('\n'), tt: d.t, q: `${who} diz «${de}». O que quer dizer?`, a: pt, o: shuffle([pt, ...others(d.l.map(x => x[2]), [pt], 2)]), w: `*${de}* = ${pt}`}; },
  /* conjugação no presente */
  conj(v, k) { const P = ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie / Sie'], r = v.i.replace(/en$/, ''), e = /[td]$/.test(r) ? 'e' : '', irr = v.f[k] !== r + ['e', e + (/[sßz]$/.test(r) ? 't' : 'st'), e + 't', 'en', e + 't', 'en'][k];
    return {y: 'wr', id: `v${v.i}.${k}`, it: `v${v.i}.${k}`, c: 'C', l: v.l, h: `Conjuga no presente: ${v.i} (${v.p})`, q: `${P[k]} ___`, de: 1, a: [v.f[k]], w: `*${P[k]} ${v.f[k]}*. Presente de *${v.i}*: *ich ${v.f[0]}, du ${v.f[1]}, er ${v.f[2]}, wir ${v.f[3]}, ihr ${v.f[4]}, sie ${v.f[5]}*.` + (irr ? ' Esta forma é irregular: decora-a.' : ' Forma regular.')}; },
  part(v) { return {y: 'wr', id: `v${v.i}.p`, it: `v${v.i}.p`, c: 'C', l: Math.max(37, v.l), h: 'Escreve o Perfekt com er (ist ou hat + particípio)', q: `${v.i} (${v.p}): er ___`, de: 1, a: [`${v.aux === 'sein' ? 'ist' : 'hat'} ${v.pp}`], w: `*er ${v.aux === 'sein' ? 'ist' : 'hat'} ${v.pp}*. ` + (v.aux === 'sein' ? 'Usa *sein*: movimento, mudança de estado ou um dos três especiais (*sein, bleiben, passieren*).' : 'Usa *haben*, como a maioria dos verbos.')}; }
};
const conjPool = ns => { const mx = Math.max(0, ...ns); return VERBS.filter(v => ns.includes(v.l) || (v.l <= mx && ns.length > 6)); };
const partPool = ns => { const mx = Math.max(0, ...ns); return mx < 38 ? [] : VERBS.filter(v => v.pp && v.l <= mx && (mx >= 39 || v.aux === 'haben')); };
/* Matéria B1 que o curso só mostra para reconhecer: nunca conta em testes nem se pede para a produzir */
const B1Q = {45: [11], 52: [7, 8], 57: [0, 4, 8], 58: [1, 7], 59: [0, 1, 2, 12]};
const isB1 = (n, i) => !!B1Q[n] && B1Q[n].includes(i);
const B1S = /(^|\s)(wurden?|wegen|während|trotz|bevor|obwohl)\s|(^|\s)um [^.?]*\bzu [a-zäöüß]+en\b|\bdes \S+s\b|wird (morgen regnen|wohl)|werden sie am Montag|\bkam um|\bhätte,|der Straße ist/i;
const handIdx = (n, t) => L(n).q.map((_, i) => i).filter(i => !isB1(n, i) && t(L(n).q[i], i));
/** Um quarto dos exercícios de cada aula só sai no teste, para medir e não apenas repetir. */
const held = i => i % 4 === 2;

/** Banco de perguntas por competência, limitado às aulas ns. */
function bank(kind, ns) {
  const words = WORDS.filter(w => ns.includes(w.l)), pool = WORDS.filter(w => w.l <= Math.max(...ns, 1));
  const sen = f => ns.flatMap(n => { const all = sentences(n); return all.map((e, i) => f(n, i, e, all)).filter(Boolean); });
  const len = e => e[0].split(' ').length;
  switch (kind) {
    case 'mc': return [...words.map(w => G.dept(w, pool)), ...words.map(w => G.ptde(w, pool)), ...words.filter(w => w.art && w.l >= 1 && Math.max(...ns) >= 7).map(G.art), ...ns.flatMap(n => handIdx(n, q => q[0] === 'm').map(i => G.hand(n, i)))];
    case 'ptde': return [...words.map(G.type), ...ns.flatMap(n => handIdx(n, q => q[0] === 't').map(i => G.hand(n, i)))];
    case 'dept': return sen((n, i, e) => len(e) <= 8 ? G.depts(n, i, e) : 0);
    case 'gap': return ns.flatMap(n => handIdx(n, q => q[0] === 'g').map(i => G.hand(n, i)));
    case 'build': return ns.flatMap(n => handIdx(n, q => q[0] === 't' && (q[1] === 'F' || q[1] === 'A') || q[0] === 'm' && q[1] === 'F').map(i => G.hand(n, i)));
    case 'order': return sen((n, i, e) => len(e) >= 4 && len(e) <= 10 ? G.order(n, i, e) : 0);
    case 'conj': return [...conjPool(ns).flatMap(v => [0, 1, 2, 3, 4, 5].map(k => G.conj(v, k))), ...partPool(ns).map(G.part), ...ns.flatMap(n => handIdx(n, q => q[1] === 'C').map(i => G.hand(n, i)))];
    case 'read': return ns.flatMap(n => [...(L(n).read ? L(n).read.q.map((_, i) => G.read(n, i)) : []), ...L(n).dia.l.map((d, i) => i).filter(i => L(n).dia.l[i][1].split(' ').length >= 5).map(i => G.dlg(n, i))]);
    case 'hear': return TTS ? [...words.map(w => G.hear(w, pool)), ...sen((n, i, e, all) => all.length > 2 ? G.hearS(n, i, e, all) : 0), ...sen((n, i, e) => len(e) <= 6 ? G.dict(n, i, e) : 0)] : [];
    case 'oral': return canSpeak() ? [...ns.flatMap(n => L(n).o.map((_, i) => G.oral(n, i))), ...sen((n, i, e) => len(e) >= 2 && len(e) <= 9 ? G.speak(n, i, e) : 0)] : [];
  }
  return [];
}
/** Mistura equilibrada, com mais peso para o que tem mais erros. */
function mixed(ns, n, kinds = ['mc', 'gap', 'ptde', 'build', 'order', 'conj', 'dept', 'hear', 'read']) {
  const banks = kinds.map(k => weigh(bank(k, ns))).filter(b => b.length), out = [], seen = new Set();
  for (let i = 0; out.length < n && banks.some(b => b.length); i++) { const b = banks[i % banks.length], x = b.shift(); if (x && !seen.has(x.it)) { seen.add(x.it); out.push(x); } }
  return group(shuffle(out));
}
/** Baralha, mas o que tem historial de erros tende a vir primeiro. */
function weigh(list) { return list.map(x => { const s = S.srs[x.it]; return [Math.random() - (s ? Math.min(.6, .2 * s.ko) - (s.ok > 2 ? .2 : 0) : 0), x]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
/** Junta perguntas do mesmo texto. */
const group = l => { const r = l.filter(x => x.tx), o = l.filter(x => !x.tx); return [...o, ...r.sort((a, b) => a.l - b.l || (a.tt > b.tt ? 1 : a.tt < b.tt ? -1 : 0))]; };

/** Exercícios de consolidação (cerca de 20 minutos). Cada palavra e cada frase saem no máximo duas vezes, e em tarefas diferentes. */
function practice(n) {
  const l = L(n), w = shuffle(byLesson(n)), pool = WORDS.filter(x => x.l <= n), all = sentences(n), len = i => all[i][0].split(' ').length;
  const idx = shuffle(all.map((e, i) => i)), used = new Set(), cnt = {};
  const word = (list, k, f) => { const out = []; for (const x of [...list].sort((a, b) => (cnt[a.id] || 0) - (cnt[b.id] || 0))) if (out.length < k && (cnt[x.id] || 0) < 2) { cnt[x.id] = (cnt[x.id] || 0) + 1; out.push(f(x)); } return out; };
  const sent = (k, ok, f) => { const out = []; for (const i of idx) if (out.length < k && !used.has(i) && ok(len(i))) { used.add(i); out.push(f(i)); } return out; };
  const cj = conjPool([n]).flatMap(v => pick([0, 1, 2, 3, 4, 5], 2).map(k => G.conj(v, k))), nouns = w.filter(x => x.art), mid = k => k >= 4 && k <= 9;
  return [
    ...word(w, 6, x => G.dept(x, pool)), ...word(w, 3, x => G.ptde(x, pool)), ...(TTS ? word(w, 2, x => G.hear(x, pool)) : []),
    ...(n >= 7 ? word(nouns, 3, G.art) : []),
    ...handIdx(n, (q, i) => !held(i)).map(i => G.hand(n, i)), ...(B1Q[n] || []).filter(i => L(n).q[i][0] === 'm').map(i => ({...G.hand(n, i), h: 'Extra, nível B1: só para reconhecer'})),
    ...(n >= 9 ? word(nouns.filter(x => x.pl), 2, G.plur) : []), ...pick(cj, 3), ...(n >= 38 ? pick(partPool([n]), 2).map(G.part) : []),
    ...word(w, 4, G.type), ...sent(3, mid, i => G.order(n, i, all[i])), ...sent(2, mid, i => G.depts(n, i, all[i])),
    ...(TTS ? [...sent(2, k => k <= 6, i => G.dict(n, i, all[i])), ...sent(1, () => 1, i => G.hearS(n, i, all[i], all))] : []),
    ...(l.read ? l.read.q.map((_, i) => G.read(n, i)) : sent(1, () => 1, i => G.readS(n, i, all[i], all))),
    ...(canSpeak() ? [...sent(2, mid, i => G.speak(n, i, all[i])), ...l.o.map((_, i) => G.oral(n, i))] : [])
  ];
}
/** Teste final da aula: matéria nova, perguntas reservadas e três de aulas anteriores. Sem matéria B1. */
function finalTest(n) {
  const w = shuffle(byLesson(n)), pool = WORDS.filter(x => x.l <= n), all = sentences(n), idx = all.map((_, i) => i).filter(i => { const k = all[i][0].split(' ').length; return k >= 4 && k <= 9; });
  const h = handIdx(n, (q, i) => held(i)), more = pick(handIdx(n, (q, i) => !held(i)), n % 6 ? 3 : 8), nouns = n >= 7 ? w.slice(4).filter(x => x.art).slice(0, 1) : [];
  const prev = Array.from({length: n - 1}, (_, i) => i + 1);
  return group([...w.slice(0, 2).map(x => G.dept(x, pool)), ...w.slice(2, 4).map(G.type), ...nouns.map(G.art), ...[...h, ...more].map(i => G.hand(n, i)), ...pick(idx, 2).map(i => G.order(n, i, all[i])),
    ...(prev.length ? mixed(prev, n % 6 ? 3 : 7, ['gap', 'ptde', 'conj', 'mc']) : [])]);
}

/* ===== 5. CORRECÇÃO ===== */
const tidy = s => String(s).replace(/[.,!?;:„“”"«»…]/g, ' ').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
const noUml = s => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
const bare = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function lev(a, b) { const p = Array.from({length: b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++) { let d = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } } return p[b.length]; }
const ART = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|kein|keine|keinen|keinem|keiner)$/;
const FORMAL = /^(Sie|Ihnen|Ihr|Ihre[nmrs]?)$/;
const PRON = {ele: 'ele', ela: 'ela', eles: 'eles', elas: 'elas', nos: 'nos', tu: 'tu', eu: 'eu', voces: 'voces', senhor: 'senhor', senhora: 'senhora'};
const ptNorm = s => bare(tidy(s)).replace(/\([^)]*\)/g, ' ').split(' ').filter(x => x && !PRON[x] && !/^(o|a|os|as|um|uma)$/.test(x));
const ptPron = s => bare(tidy(s)).split(' ').filter(x => PRON[x] && x !== 'eu' && x !== 'tu');
/** Compara traduções: aceita gralhas no meio da palavra, mas não outra pessoa, outro género ou outro tempo. */
function samePT(ref, u) {
  const a = ptNorm(ref), b = ptNorm(u), p = ptPron(ref), q = ptPron(u);
  if (a.length !== b.length || (p.length && q.length && p.join() !== q.join())) return false;
  return a.every((x, i) => x === b[i] || (x.length > 5 && b[i].slice(-3) === x.slice(-3) && lev(x, b[i]) <= 1));
}

/** Corrige uma resposta escrita. Devolve {ok, note, c:categoria do erro}. */
function grade(ex, input) {
  const u = tidy(input).replace(/\bgerne\b/g, 'gern');          // *gern* e *gerne* são a mesma palavra
  if (!u) return {ok: false, note: 'Não escreveste nada.', c: ex.c};
  if (ex.pt) {                                   // resposta em português: tolerante
    for (const a of ex.a) if (a.split(' / ').some(v => samePT(v, u)) || samePT(a, u)) return {ok: true};
    return {ok: false, note: 'A tradução é diferente da nossa. Se quer dizer o mesmo, marca-a como certa.', c: 'K', self: 1};
  }
  for (const a0 of ex.a) {
    const a = tidy(a0);
    if (u === a || noUml(u) === noUml(a)) return {ok: true, note: u !== a && !/[äöüÄÖÜß]/.test(u) ? `Com os caracteres próprios escreve-se *${a0}*.` : ''};
    if (noUml(u).toLowerCase() === noUml(a).toLowerCase()) {
      const A = a.split(' '), U = u.split(' '), bad = A.filter((w, i) => w !== U[i] && noUml(w) !== noUml(U[i] || ''));
      const mid = ex.y === 'wr' && ex.q.indexOf('___') > 0 && !/[.!?]\s*___/.test(ex.q);
      if (bad.some((w, i) => FORMAL.test(w) && (mid || A.indexOf(w) > 0))) return {ok: false, note: 'No tratamento formal, *Sie, Ihnen* e *Ihr* levam sempre maiúscula. Com minúscula significam outra coisa.', c: 'G'};
      const noun = A.find((w, i) => /^[A-ZÄÖÜ]/.test(w) && /^[a-zäöü]/.test(U[i] || '') && (i > 0 || mid || ex.c === 'V'));
      return {ok: true, note: noun ? `Atenção às maiúsculas: *${noun}* escreve-se com maiúscula, como todos os substantivos.` : ''};
    }
  }
  // Errado: descobrir porquê, comparando com a resposta mais próxima
  const best = ex.a.map(tidy).sort((x, y) => lev(bare(u), bare(x)) - lev(bare(u), bare(y)))[0];
  const A = best.split(' '), U = u.split(' '), self = ex.h === 'Traduz para alemão';
  if (bare(u) === bare(best)) return {ok: false, note: `Só falha a letra especial: escreve-se *${best}*, não *${u}*. Em alemão, o Umlaut e o *ß* mudam o som e às vezes o sentido.`, c: ex.c === 'C' || ex.c === 'G' ? ex.c : 'O'};
  if (/^(der|die|das) /.test(best) && A.length === 2) {
    if (U.length === 1 && bare(U[0]) === bare(A[1])) return {ok: false, note: `Falta o artigo: *${best}*. Aprende sempre o nome com o artigo.`, c: 'A'};
    if (U.length === 2 && bare(U[1]) === bare(A[1])) return {ok: false, note: `O nome está certo, o artigo não: é *${best}*.`, c: 'A'};
  }
  if (A.length > 2 && [...A].map(bare).sort().join() === [...U].map(bare).sort().join()) return {ok: false, note: 'Tens as palavras todas, mas a ordem não está certa.', c: 'F', self};
  if (A.length > 1 && A.length === U.length) {
    const d = A.map((w, i) => [w, U[i]]).filter(([x, y]) => bare(x) !== bare(y));
    if (d.length && d.every(([x, y]) => ART.test(x.toLowerCase()) && ART.test(y.toLowerCase()))) return {ok: false, note: `Só falhou o artigo: *${d[0][0]}* em vez de *${d[0][1]}*.`, c: 'A', self};
    if (d.length === 1 && d[0][0].length > 3 && lev(bare(d[0][0]), bare(d[0][1])) <= 2) return {ok: false, note: `Quase. Vê bem *${d[0][0]}*: escreveste *${d[0][1]}*.`, c: ex.c === 'C' ? 'C' : 'O', self};
  }
  if (A.length === 1 && 'VO'.includes(ex.c) && best.length > 3 && lev(bare(u), bare(best)) <= (best.length > 6 ? 2 : 1)) return {ok: false, note: `Quase: é um erro de escrita. Escreve-se *${best}*.`, c: 'O'};
  return {ok: false, note: '', c: ex.c, self};
}

/** Alinha as palavras esperadas com as reconhecidas. */
function align(E, H) {
  const n = E.length, m = H.length, cost = (a, b) => a === b ? 0 : lev(a, b) <= Math.max(1, Math.floor(a.length * .4)) ? .8 : 1.6;
  const D = Array.from({length: n + 1}, (_, i) => Array.from({length: m + 1}, (_, j) => i && j ? 0 : i + j));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + cost(E[i - 1], H[j - 1]), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const out = []; let i = n, j = m;
  while (i || j) {
    if (i && j && Math.abs(D[i][j] - D[i - 1][j - 1] - cost(E[i - 1], H[j - 1])) < 1e-9) { out.unshift([E[i - 1] === H[j - 1] ? '=' : '~', i - 1, H[j - 1]]); i--; j--; }
    else if (i && Math.abs(D[i][j] - D[i - 1][j] - 1) < 1e-9) out.unshift(['-', --i]);
    else out.unshift(['+', -1, H[--j]]);
  }
  return out;
}
/** Avalia uma leitura em voz alta: compara textos, não sons. */
function gradeSpeak(target, heard) {
  const disp = tidy(target).split(' ').filter(w => spoken(w).length), E = spoken(target), H = spoken(heard);
  // números por extenso mantêm uma palavra por posição; se não coincidir, mostra as formas normalizadas
  const show = disp.length === E.length ? disp : E, al = align(E, H);
  const eq = al.filter(x => x[0] === '=').length, sub = al.filter(x => x[0] === '~'), miss = al.filter(x => x[0] === '-'), extra = al.filter(x => x[0] === '+');
  const common = E.filter(w => H.includes(w)).length;
  const words = eq / E.length, full = Math.min(1, (eq + sub.length) / E.length), order = common ? Math.min(1, eq / common) : 0;
  const a = E.join(' '), b = H.join(' '), clear = Math.max(0, 1 - lev(a, b) / Math.max(a.length, b.length, 1));
  const score = Math.round(100 * (.55 * words + .15 * full + .1 * order + .2 * clear) * (extra.length > E.length ? .8 : 1));
  return {score, parts: {'Palavras reconhecidas': words, 'Frase completa': full, 'Ordem das palavras': order, 'Percebido pelo sistema': clear},
    sub: sub.map(x => [show[x[1]], x[2]]), miss: miss.map(x => show[x[1]]), extra: extra.map(x => x[2])};
}
/** Avalia uma resposta livre contra vários modelos; «…» aceita qualquer palavra. */
function gradeOpen(pats, heard) {
  const H = spoken(heard); let best = null;
  for (const p of pats) {
    const segs = p.split('…'), fix = segs.flatMap(spoken), slots = segs.length - 1;
    let k = 0; const miss = []; for (const w of fix) { const j = H.findIndex((h, i) => i >= k && (h === w || (w.length > 4 && lev(h, w) <= 1))); if (j < 0) miss.push(w); else k = j + 1; }
    const hit = fix.length - miss.length, free = H.length - hit;
    const s1 = fix.length ? hit / fix.length : (H.length ? 1 : 0);
    const s2 = slots ? Math.min(1, free / slots) : (H.length ? Math.min(1, fix.length / H.length) : 0);
    const score = Math.round(100 * (fix.length ? .65 * s1 + .35 * s2 * s1 : s2 * .7));
    if (!best || score > best.score) best = {score, miss, free: slots && free < slots, pat: p};
  }
  return best;
}
const PASS_ORAL = {sp: 80, oq: 70};   // mínimo para contar como certa

/* ===== 6. REPETIÇÃO ESPAÇADA =====
   Cada acerto afasta a próxima revisão; cada erro trá-la de volta para hoje. */
const GAP = [0, 1, 3, 7, 14, 30, 60];
function srs(it, ok, track) {
  let s = S.srs[it];
  if (!s) { if (!track && ok) return; s = S.srs[it] = {b: 0, due: 0, ok: 0, ko: 0}; }
  if (ok) { s.ok++; if (s.due > Date.now()) return; /* ainda não era dia de rever: não conta como acerto espaçado */ s.b = Math.min(GAP.length - 1, s.b + 1); const d = new Date(); d.setHours(4, 0, 0, 0); s.due = +d + GAP[s.b] * DAY; }
  else { s.ko++; s.b = 0; s.due = Date.now(); }
}
let undo = null;
/** Regista a resposta: palavra, erro e dia. */
function record(ex, ok, answer, cat, note) {
  const isWord = /^w\d+\.\d+$/.test(ex.it);
  undo = {srs: S.srs[ex.it] ? {...S.srs[ex.it]} : null, err: S.errs[ex.id] ? {...S.errs[ex.id]} : null};   // para «a minha também está certa»
  srs(ex.it, ok, isWord); touch(ok);
  const e = S.errs[ex.id];
  if (!ok) S.errs[ex.id] = {ex, a: answer, c: cat || ex.c, n: (e ? e.n : 0) + 1, t: Date.now(), done: 0, w: note || ''};
  else if (e && (S.srs[ex.it]?.b ?? 0) >= 3) e.done = e.done || Date.now();     // três acertos espaçados: resolvido
  save();
}
const openErrs = () => Object.entries(S.errs).filter(([, e]) => !e.done);
const isDue = it => (S.srs[it]?.due ?? 0) <= Date.now();
const dueErrs = () => openErrs().filter(([, e]) => isDue(e.ex.it) && (e.ex.y !== 'sp' && e.ex.y !== 'oq' || canSpeak()));
const learned = () => WORDS.filter(w => { const s = S.srs[w.id]; return s && s.b >= 2; });      // acertada em dois dias diferentes
/** Sessão inteligente: erros em atraso (os mais teimosos primeiro) e vocabulário a rever. */
function smart(n = 20) {
  const seen = new Set(), out = [], add = x => { if (!seen.has(x.it) && out.length < n) { seen.add(x.it); out.push(x); } };
  dueErrs().sort((a, b) => (S.srs[b[1].ex.it]?.ko ?? 0) - (S.srs[a[1].ex.it]?.ko ?? 0) || a[1].t - b[1].t).slice(0, Math.ceil(n * .75)).forEach(([, e]) => add(refresh(e.ex)));
  const T = taught(), pool = WORDS.filter(w => T.includes(w.l));
  shuffle(pool.filter(w => S.srs[w.id] && isDue(w.id))).forEach(w => add((S.srs[w.id].ok > 1 ? G.type : G.dept)(w, pool)));
  dueErrs().forEach(([, e]) => add(refresh(e.ex)));
  return group(shuffle(out));
}
const refresh = ex => ex.y === 'mc' && !(ex.o.length === 3 && ex.o[0] === 'der') ? {...ex, o: shuffle(ex.o)} : ex.y === 'or' ? {...ex, t: [ex.t[0], ...shuffle(ex.t.slice(1))]} : ex;

/* ===== 7. SESSÃO DE EXERCÍCIOS ===== */
let R = null;                       // sessão em curso
/** meta: {k:tipo, r:aula ou módulo, l:título, back:rota} */
function start(list, meta) {
  if (!list.length) { toast('Ainda não há perguntas para isto.'); return; }
  S.run = {...meta, list, i: 0, res: [], t: Date.now()}; save(); resume();
}
function resume() { R = S.run; if (!R) return; if (location.hash === '#sessao') route(); else location.hash = '#sessao'; }
const TYPED = {wr: 1};
const RENDER = {
  mc: x => `<div class="opts">${x.o.map((o, i) => `<button class="opt" data-act="opt" data-i="${i}"><kbd>${i + 1}</kbd><span${x.od ? ' lang="de"' : ''}>${x.od ? colour(o) : md(o)}</span></button>`).join('')}</div>`,
  wr: x => `<form data-form="wr"><label for="ans">${x.pt ? 'A tua tradução' : 'A tua resposta em alemão'}</label><input type="text" id="ans" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="${x.pt ? 'pt' : 'de'}">
    ${x.pt ? '<div style="height:16px"></div>' : '<div class="uml" aria-label="Letras especiais">' + ['ä', 'ö', 'ü', 'ß'].map(c => `<button type="button" data-act="uml" data-c="${c}">${c}</button>`).join('') + '</div>'}<button class="btn">Verificar</button></form>`,
  or: x => `<div class="slots" id="slots" aria-label="A tua frase"><span class="tok fix">${esc(x.t[0])}</span></div><div class="row" id="bag">${x.t.slice(1).map((t, i) => `<button class="tok" data-act="tok" data-i="${i}">${esc(t)}</button>`).join('')}</div><p class="mute" style="margin-top:14px">A primeira palavra já está no lugar. Toca numa palavra colocada para a tirares.</p><button class="btn" data-act="orok">Verificar</button>`,
  sp: x => micUI(x), oq: x => micUI(x)
};
function micUI(x) {
  return `<div class="cen"><button class="mic" id="mic" data-act="mic" aria-label="Começar a falar">${svg('mic')}</button><p id="micmsg" aria-live="polite">${SR ? 'Toca no microfone e fala.' : 'Este browser não tem reconhecimento de voz. Usa o Chrome.'}</p></div>
  <div class="row" style="justify-content:center"><button class="btn alt" data-act="skip">Saltar</button></div>`;
}
function runView() {
  if (!R) { location.hash = '#painel'; return ''; }
  if (R.i >= R.list.length) return resultView();
  const x = R.list[R.i], q = x.auto ? md(x.q) : x.de || x.y === 'oq' || x.y === 'sp' ? `<span lang="de">${esc(x.q)}</span>` : esc(x.q);
  const read = x.au || ((x.de || x.y === 'oq' || x.y === 'sp') && !x.q.includes('___') ? x.q : '');
  return `<div class="row"><button class="btn alt" data-act="quit">Sair</button><div class="bar" role="progressbar" aria-valuenow="${R.i}" aria-valuemax="${R.list.length}" aria-label="Progresso"><i style="width:${100 * R.i / R.list.length}%"></i></div><b>${R.i + 1}/${R.list.length}</b></div>
  <section class="q" id="q">${x.tx ? `<div class="txt"><h3 style="margin:0 0 8px">${esc(x.tt)}</h3><p lang="de">${esc(x.tx)}</p><div class="row" style="margin-top:12px">${sayBtn(x.tx.replace(/^[^:\n]{1,20}: /gm, ''))}</div></div>` : ''}
  <p class="ask">${esc(x.h)}</p>
  ${x.au ? `<div class="row" style="margin-bottom:22px"><button class="btn" data-say="${esc(x.au)}">${svgBtn('say')} Ouvir</button><button class="btn alt" data-say="${esc(x.au)}" data-slow="1">Devagar</button></div>${voices.length ? '' : '<p class="mute">Se não ouvires alemão, vê a ajuda sobre vozes em Mais.</p>'}` : `<p class="big">${q} ${read && x.y !== 'mc' || read && x.de ? sayBtn(read) : ''}</p>`}
  ${x.sub ? `<p class="mute" style="margin-top:-12px">${esc(x.sub)}</p>` : ''}
  <div id="body">${RENDER[x.y](x)}</div><div id="fb" aria-live="polite"></div></section>`;
}
const svgBtn = n => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
let answered = false, lastRes = null, retry = false;
/** Mostra o resultado de uma pergunta e guarda-o. */
function finish(ok, ans, r = {}) {
  if (answered) return; answered = true;
  const x = R.list[R.i], cat = r.c || x.c;
  if (!retry) record(x, ok, ans, cat, r.note);
  if (!retry) R.res[R.i] = {ok: ok ? 1 : 0, c: ok ? x.c : cat, o: x.y === 'sp' || x.y === 'oq' ? 1 : 0, s: r.score ?? (ok ? 100 : 0)}; lastRes = {ok, ans, r};
  S.run = R; save();
  const right = x.y === 'oq' ? x.mo : x.a instanceof Array ? x.a[0] : x.a, full = x.q.includes('___') ? x.q.replace(/\s*\([^)]*\)/g, '').replace('___', right) : right;
  const isDe = !x.pt && (x.y !== 'mc' || x.od);
  $('#body').querySelectorAll('button,input').forEach(b => b.disabled = true);
  $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'ko'}"><h3>${ok ? '✓ Certo' : '✗ Ainda não'}</h3>
    ${r.html || (ok ? '' : `<dl><dt>A tua resposta</dt><dd>${esc(ans) || '(vazio)'}</dd><dt>Resposta certa</dt><dd${isDe ? ' lang="de"' : ''}>${x.y === 'mc' && x.auto ? md(right) : esc(right)}</dd></dl>`)}
    ${r.note ? `<p>${md(r.note)}</p>` : ''}${ok && x.y === 'mc' && !x.au && !x.auto && !x.tx ? '' : `<p>${md(x.w)}</p>`}
    ${ok ? '' : `<p><small>Matéria: ${esc(CATS[cat])}, aula ${x.l} (${esc(L(x.l).t)}). Ficou guardado na revisão de erros.</small></p>`}</div>
    <div class="row"><button class="btn" data-act="next" id="nx">${R.i + 1 < R.list.length ? 'Continuar' : 'Ver resultado'}</button>
    ${isDe || x.de ? sayBtn(x.y === 'mc' && !x.od ? x.q : full) : ''}
    ${x.y === 'sp' || x.y === 'oq' ? '<button class="btn alt" data-act="again">Repetir</button>' : ''}
    ${!ok && r.self ? '<button class="btn alt" data-act="self">A minha também está certa</button>' : ''}</div>`;
  $('#nx').focus({preventScroll: true}); $('#fb').scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
}
/** Resultado oral, com a comparação completa e a nota explicada. */
function oralResult(x, alts) {
  // A nota usa só a primeira hipótese do sistema. Escolher a mais parecida com a resposta certa inflacionava-a.
  const run = h => x.y === 'sp' ? gradeSpeak(x.q, h) : gradeOpen(x.a, h), best = {h: alts[0], g: run(alts[0])};
  const other = alts.slice(1).find(h => run(h).score > best.g.score);
  const {h, g} = best, ok = g.score >= PASS_ORAL[x.y], say1 = w => `${esc(w)} ${sayBtn(w)}`, tips = soundTips(x.y === 'sp' ? x.q : x.mo);
  let html = `<h3>1. O que o sistema reconheceu</h3><p lang="de" style="font-size:19px"><b>${esc(h)}</b></p>${other ? `<p><small>Outra hipótese do sistema: «${esc(other)}». Não conta para a nota.</small></p>` : ''}
  <h3>2. Correspondência do texto</h3><p style="font-size:34px;font-weight:800;line-height:1.1;margin:0 0 10px">${g.score} em 100</p><dl><dt>${x.y === 'sp' ? 'Frase esperada' : 'Resposta-modelo'}</dt><dd lang="de">${esc(x.y === 'sp' ? x.q : x.mo)}</dd></dl>`;
  if (x.y === 'sp') {
    html += Object.entries(g.parts).map(([k, v]) => `<div class="hb"><span>${k}</span><i style="width:${Math.round(100 * v)}%"></i><span>${Math.round(100 * v)}%</span></div>`).join('');
    if (g.sub.length) html += `<p><b>O sistema escreveu outra palavra</b></p><ul>${g.sub.map(([a, b]) => `<li>${say1(a)} apareceu como «${esc(b)}»</li>`).join('')}</ul>`;
    if (g.miss.length) html += `<p><b>Não apareceram</b></p><ul>${g.miss.map(a => `<li>${say1(a)}</li>`).join('')}</ul>`;
    if (g.extra.length) html += `<p><b>A mais:</b> ${esc(g.extra.join(', '))}</p>`;
    if (g.score === 100) html += '<p>O texto reconhecido é igual ao esperado.</p>';
  } else html += g.score >= 95 ? '<p>A resposta tem a estrutura esperada. O conteúdo não é verificado.</p>' : `<p>${g.miss.length ? 'Não apareceu: <b>' + esc(g.miss.join(', ')) + '</b>. ' : ''}${g.free ? 'A resposta ficou incompleta: falta a tua informação. ' : ''}${!g.miss.length && !g.free ? 'A estrutura está certa, mas havia palavras a mais.' : ''}</p>`;
  html += `<h3>3. Sons</h3><p><b>Não avaliados.</b> O browser devolve texto, não sons: pode corrigir um erro teu ou enganar-se numa palavra bem dita. Para os sons, usa o ouvido: grava-te e compara com o modelo.</p>${tips.length ? `<ul>${tips.map(t => `<li>${md(t)}</li>`).join('')}</ul>` : ''}<div class="row" style="margin-bottom:12px"><button class="btn alt" data-act="voice">Gravar a minha voz</button><button class="btn alt" data-say="${esc(x.y === 'sp' ? x.q : x.mo)}">Ouvir o modelo</button></div><div id="clip"></div>${retry ? '<p><small>Repetição para treinar: conta a primeira tentativa.</small></p>' : ''}`;
  finish(ok, h, {html, score: g.score, c: 'R'});
}
function sessionScore() { const a = R.res.filter(Boolean); return avg(a.map(x => x.s)); }
/** Fecho da sessão: guarda a pontuação e desbloqueia a aula seguinte. */
function resultView() {
  const a = R.res.filter(Boolean), score = sessionScore(), ok = a.filter(x => x.ok).length;
  if (!R.saved && a.length) {
    const c = {}; a.forEach(x => { const k = c[x.c] || (c[x.c] = [0, 0]); k[1]++; if (x.ok) k[0]++; });
    const or = a.filter(x => x.o);
    S.log.push({t: Date.now(), k: R.k, r: R.r || 0, l: R.l, s: score, ok, n: a.length, c, o: avg(or.map(x => x.s)), on: or.length});
    if (S.log.length > 3000) S.log.shift();
    if (R.k === 'pratica') les(R.r).st.x = 1;
    if (R.k === 'aula') { const l = les(R.r); l.last = score; l.best = Math.max(l.best, score); l.t = Date.now(); R.first = !l.done; if (score >= 60) l.done = l.done || Date.now(); }
    R.saved = true; S.run = null; save();
  }
  if (!a.length) { S.run = null; save(); R = null; location.hash = '#painel'; return ''; }
  const pass = R.k === 'aula' && score >= 60, n = R.r, bad = R.list.filter((x, i) => R.res[i] && !R.res[i].ok);
  const cs = {}; a.forEach(x => { const k = cs[x.c] || (cs[x.c] = [0, 0]); k[1]++; if (x.ok) k[0]++; });
  return `${pass ? `<div class="sign out"><div><div class="up">${n < TOTAL ? '↑ ' + esc(L(n + 1).t) : '↑ A2 em uso'}</div><div class="off"><h1>${esc(L(n).t)}</h1></div></div></div>` : `<h1>${R.k === 'aula' ? 'Mais uma volta a esta aula' : esc(R.l)}</h1>`}
  <dl class="figs"><div><dt>Pontuação</dt><dd>${score}%</dd></div><div><dt>Respostas certas</dt><dd>${ok}/${a.length}</dd></div></dl>
  <p>${R.k === 'aula' ? (pass ? (n < TOTAL ? 'Aula concluída. A seguinte está aberta.' : 'Terminaste as 60 aulas. Parabéns! O curso não certifica o nível: isso só um exame oficial faz.') : 'Precisas de 60% para abrir a aula seguinte. Relê a teoria dos pontos onde falhaste e repete o teste: as perguntas mudam.') : R.k === 'pratica' ? 'Os exercícios estão feitos. Falta o teste final da aula.' : 'O resultado ficou guardado nas tuas notas.'}</p>
  <h2>Por matéria</h2>${bars(cs)}
  ${bad.length ? `<h2>O que falhou</h2><ul class="lst ex">${bad.map(x => `<li><div><b>${x.auto ? md(x.q) : esc(x.q || x.au)}</b><small>${md(x.w)}</small></div></li>`).join('')}</ul>` : ''}
  <div class="row" style="margin-top:26px">${R.k === 'pratica' ? `<a class="btn" href="#aula-${n}-teste">Ir para o teste</a>` : pass && n < TOTAL ? `<a class="btn" href="#aula-${n + 1}">Abrir a aula ${n + 1}</a>` : R.k === 'aula' && !pass ? `<a class="btn" href="#aula-${n}">Rever a aula</a><button class="btn alt" data-act="test" data-n="${n}">Repetir o teste</button>` : `<a class="btn" href="${R.back || '#painel'}">Concluir</a>`}
  ${bad.length ? '<a class="btn alt" href="#erros">Ver os meus erros</a>' : ''}</div>`;
}
const bars = c => Object.entries(c).filter(([k, v]) => CATS[k] && v[1]).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([k, [o, n]]) => `<div class="hb"><span>${CATS[k]}</span><i style="width:${Math.max(1, pct(o, n))}%"></i><span>${pct(o, n)}% de ${n}</span></div>`).join('');

/* ===== 8. ECRÃS ===== */
const TABS = [['painel', 'Painel'], ['aulas', 'Aulas'], ['testes', 'Testes'], ['notas', 'Notas'], ['erros', 'Erros'], ['mais', 'Mais']];
function drawNav(cur) { const n = dueErrs().length; $('#nav').innerHTML = TABS.map(([k, t]) => `<a href="#${k}"${k === cur ? ' aria-current="page"' : ''}>${svg(k)}<span>${t}</span>${k === 'erros' && n ? `<span class="n" aria-label="${n} por rever">${n > 99 ? '99+' : n}</span>` : ''}</a>`).join(''); }
const resumeBox = () => S.run && S.run.i < S.run.list.length ? `<div class="note"><p><b>Tens uma sessão a meio:</b> ${esc(S.run.l)}, pergunta ${S.run.i + 1} de ${S.run.list.length}.</p><div class="row"><button class="btn" data-act="resume">Retomar</button><button class="btn alt" data-act="drop">Descartar</button></div></div>` : '';

const V = {
  painel() {
    const d = doneList(), nx = nextLesson(), last = [...S.log].reverse().find(x => x.k === 'aula'), due = smartCount(), std = Object.values(S.days).filter(x => x.n).length;
    const scores = S.log.filter(x => x.k !== 'pratica').map(x => x.s), sec = Object.values(S.days).reduce((a, x) => a + x.s, 0);
    return `<div class="sign"><div><h1>${nx ? esc(L(nx).t) : 'Curso concluído'}</h1><p>${nx ? `Dia ${nx}, módulo ${L(nx).m}: ${esc(MODS[L(nx).m - 1])}` : 'As 60 aulas estão feitas. Continua a rever.'}</p><a class="btn" href="${nx ? '#aula-' + nx : '#erros'}">${nx ? (S.les[nx]?.st.t ? 'Continuar a aula' : 'Começar a aula') : 'Fazer revisão'}</a></div></div>
    ${resumeBox()}${due ? `<div class="note"><p><b>${due} ${due === 1 ? 'item' : 'itens'} para rever hoje.</b> Rever antes da aula nova ajuda a fixar.</p><button class="btn" data-act="smart">Rever agora</button></div>` : ''}
    <dl class="figs"><div><dt>Aulas concluídas</dt><dd>${d.length}/${TOTAL}</dd></div><div><dt>Do curso feito</dt><dd>${pct(d.length, TOTAL)}%</dd></div><div><dt>Pontuação média</dt><dd>${scores.length ? avg(scores) + '%' : '–'}</dd></div><div><dt>Palavras aprendidas</dt><dd>${learned().length}</dd></div><div><dt>Dias seguidos</dt><dd>${streak()}</dd></div><div><dt>Dias com estudo</dt><dd>${std}</dd></div><div><dt>Erros por resolver</dt><dd>${openErrs().length}</dd></div><div><dt>Tempo de estudo</dt><dd>${sec < 3600 ? Math.round(sec / 60) + ' min' : (sec / 3600).toFixed(1).replace('.', ',') + ' h'}</dd></div></dl>
    ${last ? `<p>Última aula: <a href="#aula-${last.r}">dia ${last.r}, ${esc(L(last.r).t)}</a>, com ${last.s}% no teste.</p>` : ''}
    <h2>O percurso</h2><div class="map">${MODS.map((m, i) => `<div class="line"><span>${esc(m)}</span><div class="stops">${LESSONS.filter(l => l.m === i + 1).map(l => { const c = isDone(l.d) ? 'done' : l.d === nx ? 'next' : ''; return unlocked(l.d) ? `<a class="stop ${c}" href="#aula-${l.d}" aria-label="Dia ${l.d}: ${esc(l.t)}${c === 'done' ? ', concluída' : ''}">${l.d}</a>` : `<span class="stop" aria-label="Dia ${l.d}, por abrir">${l.d}</span>`; }).join('')}</div></div>`).join('')}</div>
    <h2>Evolução das pontuações</h2>${chart()}`;
  },
  aulas() {
    return `<h1>Aulas</h1><p style="margin-top:10px">Cada aula abre quando fazes pelo menos 60% no teste da anterior. As que já fizeste ficam sempre acessíveis.</p>${resumeBox()}
    ${MODS.map((m, i) => { const ls = LESSONS.filter(l => l.m === i + 1), dn = ls.filter(l => isDone(l.d)).length; return `<h2>${i + 1}. ${esc(m)} <small>${dn}/6</small></h2><ul class="lst">${ls.map(l => { const on = unlocked(l.d), s = S.les[l.d], c = isDone(l.d) ? 'done' : l.d === nextLesson() ? 'next' : ''; const inn = `<span class="stop ${c}" style="flex:none">${l.d}</span><span><b>${esc(l.t)}</b><small>${esc(l.k)}, ${esc(l.n)}</small></span><span class="pc" style="flex:none">${isDone(l.d) ? s.best + '%' : on ? 'Abrir' : 'Fechada'}</span>`; return `<li>${on ? `<a class="les" href="#aula-${l.d}">${inn}</a>` : `<div class="les off">${inn}</div>`}</li>`; }).join('')}</ul>`; }).join('')}
    <h2>Depois do A2</h2><p>O curso foi montado por módulos para receber B1, B2, C1 e C2 mais tarde, sem perder o teu progresso.</p>`;
  },
  testes() {
    const T = taught();
    if (!T.length) return `<h1>Testes</h1><p style="margin-top:14px">Os testes usam só matéria que já estudaste. Vê a teoria e o vocabulário da primeira aula e volta cá.</p><a class="btn" href="#aula-1">Abrir a aula 1</a>`;
    const K = [['mc', 'Escolha múltipla'], ['ptde', 'Português para alemão'], ['dept', 'Alemão para português'], ['gap', 'Preencher espaços'], ['build', 'Construir frases'], ['order', 'Ordenar palavras'], ['conj', 'Conjugação'], ['read', 'Compreensão de textos'], ['hear', 'Compreensão auditiva'], ['oral', 'Teste oral']];
    const sc = scope(T);
    return `<h1>Testes</h1><p style="margin-top:10px">Só entra matéria já dada: ${T.length} ${T.length === 1 ? 'aula' : 'aulas'} até agora.</p>${resumeBox()}
    <div class="row" style="margin:18px 0"><div style="flex:1 1 200px"><label for="scope">Matéria</label><select id="scope" data-set="scope"><option value="all">Tudo o que já dei</option><option value="last"${UI.scope === 'last' ? ' selected' : ''}>Últimas 6 aulas</option>${T.map(n => `<option value="${n}"${UI.scope == n ? ' selected' : ''}>Aula ${n}: ${esc(L(n).t)}</option>`).join('')}</select></div>
    <div style="flex:1 1 140px"><label for="count">Perguntas</label><select id="count" data-set="count">${[10, 20, 30].map(n => `<option${UI.count == n ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>
    <div class="note"><h3 style="margin:0 0 6px">Teste de revisão misto</h3><p>Mistura todas as competências e insiste no que mais erras.</p><button class="btn" data-act="mix">Começar</button></div>
    <h2>Por competência</h2><ul class="lst">${K.map(([k, t]) => { const n = bank(k, sc).length, hist = S.log.filter(x => x.l === t), why = k === 'oral' && !canSpeak() ? (SR ? 'Desligado em Mais' : 'Precisa do Chrome') : k === 'hear' && !TTS ? 'Sem voz neste browser' : !n ? 'Ainda sem matéria para isto' : ''; return `<li><div class="les"><span><b>${t}</b><small>${why || (hist.length ? `Melhor: ${Math.max(...hist.map(x => x.s))}%, em ${hist.length} ${hist.length === 1 ? 'teste' : 'testes'}` : 'Ainda não fizeste')}</small></span><button class="btn alt" data-act="kind" data-k="${k}" data-t="${t}"${n ? '' : ' disabled'}>Fazer</button></div></li>`; }).join('')}</ul>
    <h2>Por módulo</h2><ul class="lst">${MODS.map((m, i) => { const ok = LESSONS.filter(l => l.m === i + 1).every(l => isDone(l.d)), b = S.log.filter(x => x.k === 'modulo' && x.r === i + 1); return `<li><div class="les${ok ? '' : ' off'}"><span><b>${i + 1}. ${esc(m)}</b><small>${b.length ? 'Melhor: ' + Math.max(...b.map(x => x.s)) + '%' : ok ? '30 perguntas' : 'Abre quando acabares o módulo'}</small></span><button class="btn alt" data-act="mod" data-n="${i + 1}"${ok ? '' : ' disabled'}>Fazer</button></div></li>`; }).join('')}</ul>
    <h2>Simulacros</h2><ul class="lst"><li><div class="les"><span><b>Simulacro A1</b><small>${isDone(42) ? '40 perguntas das aulas 1 a 42' : 'Abre depois da aula 42'}</small></span><button class="btn alt" data-act="exam" data-n="42"${isDone(42) ? '' : ' disabled'}>Fazer</button></div></li><li><div class="les"><span><b>Prova final do curso</b><small>${isDone(60) ? '50 perguntas de todo o curso' : 'Abre depois da aula 60'}</small></span><button class="btn alt" data-act="exam" data-n="60"${isDone(60) ? '' : ' disabled'}>Fazer</button></div></li></ul><p class="mute" style="margin-top:12px">São provas de treino desta aplicação, sem matéria B1. Não têm o formato nem o valor dos exames do Goethe-Institut e não certificam nenhum nível.</p>`;
  },
  notas() {
    const g = S.log; if (!g.length) return `<h1>Notas</h1><p style="margin-top:14px">Aqui aparecem os teus resultados reais. Ainda não há nenhum: faz os exercícios da primeira aula.</p><a class="btn" href="#aula-${nextLesson() || 1}">Ir para a aula</a>`;
    const c = {}; g.forEach(x => Object.entries(x.c).forEach(([k, v]) => { const z = c[k] || (c[k] = [0, 0]); z[0] += +v[0] || 0; z[1] += +v[1] || 0; }));
    const ok = g.reduce((a, x) => a + x.ok, 0), n = g.reduce((a, x) => a + x.n, 0), or = g.filter(x => x.on), wr = g.filter(x => x.n > x.on), best = [...g].filter(x => x.n >= 8).sort((a, b) => b.s - a.s || b.t - a.t).slice(0, 5);
    const byL = {}; Object.values(S.errs).forEach(e => byL[e.ex.l] = (byL[e.ex.l] || 0) + e.n); const hard = Object.entries(byL).filter(([k]) => L(k)).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const item = x => `<li><div class="les"><span><b>${esc(x.l)}</b><small>${KINDS[x.k]}, ${fdate(x.t)}, ${x.ok}/${x.n} certas${x.on ? `, oral ${x.o}%` : ''}</small></span><span class="pc" style="flex:none">${x.s}%</span></div></li>`;
    return `<h1>Notas</h1><dl class="figs"><div><dt>Respostas certas</dt><dd>${pct(ok, n)}%</dd></div><div><dt>Perguntas respondidas</dt><dd>${n}</dd></div><div><dt>Média escrita</dt><dd>${wr.length ? avg(wr.filter(x => !x.on).map(x => x.s)) || '–' : '–'}${wr.some(x => !x.on) ? '%' : ''}</dd></div><div><dt>Média oral (texto)</dt><dd>${or.length ? avg(or.map(x => x.o)) + '%' : '–'}</dd></div></dl>
    <h2>Evolução</h2>${chart()}<h2>Resultado por aula</h2><div class="heat">${LESSONS.map(l => { const s = S.les[l.d]; return s && s.t ? `<span class="on" style="background:color-mix(in srgb,#ffd100 ${Math.max(15, s.best)}%,#fff)" title="Dia ${l.d}: ${s.best}%">${s.best}</span>` : `<span title="Dia ${l.d}">–</span>`; }).join('')}</div><p class="mute" style="margin-top:8px">Melhor nota no teste final, do dia 1 ao dia 60.</p>
    <h2>Acerto por matéria</h2><p class="mute">Da mais difícil para a mais fácil.</p>${bars(c)}
    ${hard.length ? `<h2>Aulas com mais erros</h2><ul class="lst">${hard.map(([k, v]) => `<li><a class="les" href="#aula-${+k}"><span><b>${esc(L(k).t)}</b><small>Dia ${+k}, ${esc(L(k).k)}</small></span><span class="pc" style="flex:none">${v} ${v === 1 ? 'erro' : 'erros'}</span></a></li>`).join('')}</ul>` : ''}
    <h2>Actividade</h2>${activity()}
    ${best.length ? `<h2>Melhores resultados</h2><ul class="lst">${best.map(item).join('')}</ul>` : ''}
    <h2>Histórico</h2><div class="chips">${[['', 'Tudo'], ['w', 'Escrito'], ['o', 'Oral']].map(([k, t]) => `<button class="chip" data-act="hist" data-k="${k}" aria-pressed="${UI.hist === k}">${t}</button>`).join('')}</div><ul class="lst">${[...g].reverse().filter(x => !UI.hist || (UI.hist === 'o' ? x.on : !x.on)).slice(0, 60).map(item).join('') || '<li>Sem registos deste tipo.</li>'}</ul>`;
  },
  erros() {
    const all = Object.entries(S.errs), open = openErrs(), due = smartCount(), show = (UI.solved ? all.filter(([, e]) => e.done) : open).filter(([, e]) => !UI.cat || e.c === UI.cat).sort((a, b) => b[1].t - a[1].t);
    const cnt = {}; (UI.solved ? all.filter(([, e]) => e.done) : open).forEach(([, e]) => cnt[e.c] = (cnt[e.c] || 0) + 1);
    return `<h1>Revisão de erros</h1><div class="note" style="margin-top:18px"><p><b>${due ? `${due} ${due === 1 ? 'item' : 'itens'} para hoje` : 'Nada em atraso'}</b></p><p>O que erras volta no próprio dia. Cada acerto adia a revisão seguinte: 1, 3, 7, 14, 30 e 60 dias. Um erro sai da lista ao terceiro acerto, em dias diferentes.</p><div class="row"><button class="btn" data-act="smart"${due ? '' : ' disabled'}>Revisão inteligente</button>${open.length ? '<button class="btn alt" data-act="allerr">Treinar os mais difíceis</button>' : ''}</div></div>
    <div class="chips"><button class="chip" data-act="solved" aria-pressed="${!UI.solved}" data-v="0">Por resolver (${open.length})</button><button class="chip" data-act="solved" aria-pressed="${!!UI.solved}" data-v="1">Resolvidos (${all.length - open.length})</button></div>
    ${Object.keys(cnt).length ? `<div class="chips"><button class="chip" data-act="cat" data-c="" aria-pressed="${!UI.cat}">Todas as matérias</button>${Object.keys(CATS).filter(k => cnt[k]).map(k => `<button class="chip" data-act="cat" data-c="${k}" aria-pressed="${UI.cat === k}">${CATS[k]} (${cnt[k]})</button>`).join('')}</div>` : ''}
    ${show.length ? show.slice(0, 80).map(([id, e]) => { const x = e.ex, r = x.y === 'oq' ? x.mo : Array.isArray(x.a) ? x.a[0] : x.a, s = S.srs[x.it], when = !s || s.due <= Date.now() ? 'hoje' : fdate(s.due); return `<details><summary>${x.auto ? md(x.q) : esc(x.q || 'Áudio: ' + (x.au || ''))} <small>(${CATS[e.c]})</small></summary><p class="mute">${esc(x.h)}</p><p><span class="wrong">${esc(e.a) || '(vazio)'}</span><br><span class="right">${x.auto ? md(r) : esc(r)}</span></p>${e.w ? `<p>${md(e.w)}</p>` : ''}<p>${md(x.w)}</p><p><small>Erraste ${e.n} ${e.n === 1 ? 'vez' : 'vezes'}. ${e.done ? 'Resolvido.' : 'Próxima revisão: ' + when + '.'}</small></p><div class="row"><button class="btn" data-act="retry" data-id="${esc(id)}">Tentar de novo</button><a class="btn alt" href="#aula-${+x.l}">Rever a aula ${+x.l}</a></div></details>`; }).join('') : `<p>${all.length ? 'Nada nesta lista.' : 'Ainda não tens erros guardados. Quando falhares uma pergunta, ela aparece aqui com a explicação.'}</p>`}`;
  },
  mais() {
    return `<h1>Mais</h1><h2>Glossário</h2><p>As palavras das aulas que já abriste.</p><input type="search" id="gl" placeholder="Procurar em alemão ou português" aria-label="Procurar no glossário" value="${esc(UI.gl)}"><div id="glout">${glossary()}</div>
    <h2>Definições</h2><div class="row" style="align-items:end"><div style="flex:1 1 220px"><label for="voice">Voz alemã</label><select id="voice" data-set="voice"><option value="">Automática</option>${voices.map(v => `<option${v.name === S.set.voice ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div><div style="flex:1 1 150px"><label for="rate">Velocidade</label><select id="rate" data-set="rate">${[[.7, 'Lenta'], [.9, 'Calma'], [1, 'Normal'], [1.15, 'Rápida']].map(([v, t]) => `<option value="${v}"${v === S.set.rate ? ' selected' : ''}>${t}</option>`).join('')}</select></div><div style="flex:1 1 150px"><label for="theme">Aspecto</label><select id="theme" data-set="theme">${[['', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, t]) => `<option value="${v}"${v === S.set.theme ? ' selected' : ''}>${t}</option>`).join('')}</select></div></div>
    <div style="margin-top:14px"><label for="mic-set">Reconhecimento de voz</label><select id="mic-set" data-set="mic">${[['', 'Perguntar antes de usar'], ['local', 'Só no dispositivo'], ['any', 'No dispositivo ou num servidor'], ['off', 'Desligado']].map(([v, t]) => `<option value="${v}"${v === S.set.mic ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
    <p style="margin-top:14px"><button class="btn alt" data-say="Guten Tag! Ich lerne jetzt Deutsch.">Testar a voz</button></p>${voices.length ? '' : '<p class="warn">Não encontrei nenhuma voz alemã. No Windows: Definições, Hora e idioma, Voz, Adicionar vozes. No Android: Definições, procurar «conversão de texto em voz», instalar alemão.</p>'}
    <h2>Verificar este dispositivo</h2><p>Mostra o que funciona neste browser e nesta página. Não liga o microfone.</p><button class="btn alt" data-act="check">Verificar</button><div id="chk"></div>
    <h2>Os teus dados</h2><p>O progresso fica só neste browser. Exporta-o de vez em quando, e sempre que mudares de computador ou telemóvel.</p><div class="row"><button class="btn" data-act="export">Exportar</button><label class="btn alt" style="margin:0" for="imp">Importar</label><input type="file" id="imp" accept=".json,application/json" hidden><button class="btn bad" data-act="reset">Reiniciar o progresso</button></div>
    <h2>Uma hora por dia</h2><ul><li><b>5 a 10 min:</b> teoria, e explicá-la sem olhar.</li><li><b>10 a 15 min:</b> palavras, exemplos e diálogo, com um papel para cada lado.</li><li><b>25 min:</b> exercícios e o texto escrito.</li><li><b>10 a 15 min:</b> revisão de erros e teste final.</li></ul>
    <h2>Limitações</h2><ul><li><b>Fala:</b> a nota oral compara o texto que o browser reconheceu com o esperado. Não avalia sons nem sotaque.</li><li><b>Reconhecimento de voz:</b> funciona melhor no Chrome. O Firefox pode não o ter. Se for feito num servidor, precisa de Internet.</li><li><b>Ficheiro local:</b> no computador, o Chrome pode pedir o microfone de cada vez. No Android, um ficheiro aberto da pasta de transferências pode não guardar dados nem ter microfone: usa a verificação acima e, se falhar, põe a página num endereço https.</li><li><b>Traduções escritas:</b> há sempre mais do que uma solução. Se a tua estiver certa, marca-a tu.</li><li><b>Pronúncia escrita:</b> é uma aproximação para ouvidos portugueses. Confia primeiro no áudio.</li><li><b>Escrita livre:</b> não tem nota automática. Comparas com um modelo.</li><li><b>Nível:</b> o curso cobre a gramática central do A1 e grande parte da do A2. A matéria B1 aparece assinalada e só para reconhecer. Terminar não certifica nenhum nível.</li></ul>
    <h2>Privacidade</h2><ul><li>O progresso, os teus textos e o texto do que disseste ficam só neste browser. A página não tem ligação a nenhum servidor.</li><li>O reconhecimento de voz é do browser. Se não for feito no dispositivo, o áudio é enviado ao fabricante (no Chrome, a Google). Por isso, inventa nomes e números.</li><li>As gravações para comparares a voz ficam na memória e apagam-se ao mudares de pergunta.</li><li>O ficheiro exportado não está cifrado e inclui as tuas respostas. Não o partilhes.</li><li>Se puseres isto no GitHub Pages, todas as páginas da tua conta (<i>nome</i>.github.io) partilham os mesmos dados guardados e a mesma autorização do microfone. Não ponhas lá código em que não confies.</li></ul>
    <h2>Fontes</h2><p>A ordem da gramática segue os inventários dos exames do Goethe-Institut. Os textos, diálogos e exercícios foram escritos de raiz para este curso.</p><ul>${SOURCES.map(([t, u, d]) => `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>: ${d}</li>`).join('')}</ul>`;
  }
};
const SOURCES = [
  ['Goethe-Zertifikat A1, objectivos e descrição', 'https://goethe.de/pro/relaunch/prf/et/Pruefungsziele_Testbeschreibung_A1_SD1.pdf', 'temas e gramática do A1'],
  ['Start Deutsch 1 e 2, objectivos e descrição', 'https://goethe.de/resources/files/pdf29/Pruefungsziele_Testbeschreibung_A2_SD2.pdf', 'o que é A1 e o que só entra no A2'],
  ['Goethe-Institut, lista de palavras A1', 'https://www.goethe.de/pro/relaunch/prf/ca/A1_SD1_Wortliste_02.pdf', 'selecção do vocabulário'],
  ['telc, gramática A2', 'https://www.telc.net/ebook/demo/einfach-gut-digital/a2/documents/pdf/Grammatik_Grammatik_A2.pdf', 'particípios e preposições'],
  ['telc, gramática B1', 'https://www.telc.net/ebook/demo/einfach-gut-digital/b1/documents/pdf/Grammatik_Grammatik_B1.pdf', 'o que já é B1: Futur I, um … zu, genitivo, condições irreais'],
  ['VHS-Lernportal, gramática A2', 'https://deutsch.vhs-lernportal.de/wws/bin/4007530-4015506-2-dvv_grammatiklisten_a2.pdf', 'relativas, passiva no presente e damit como A2'],
  ['Universidade de Basileia, A2.2', 'https://sprachenzentrum.unibas.ch/fileadmin/user_upload/sprachenzentrum/Einstufung/DE_A2.2.pdf', 'infinitivo com zu, als e verbos com preposição como A2.2'],
  ['Deutsche Welle, Nicos Weg', 'https://learngerman.dw.com/de/nicos-weg/c-36519687', 'curso gratuito em vídeo, do A1 ao B1, para treinar o ouvido'],
  ['Duden, substantivos', 'https://www.duden.de/deklination/substantive/inhaltsuebersicht', 'dicionário e declinações, para tirar dúvidas'],
  ['Universidade Masaryk, género dos substantivos', 'https://is.muni.cz/el/phil/jaro2012/NJII_3234/um/genus.pdf?lang=en', 'terminações e género'],
  ['MDN, Web Speech API', 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API', 'voz e reconhecimento']];
const UI = {scope: 'all', count: 10, cat: '', solved: 0, hist: '', gl: '', hidept: false};
const scope = T => UI.scope === 'last' ? T.slice(-6) : UI.scope !== 'all' && T.includes(+UI.scope) ? [+UI.scope] : T;
const smartCount = () => { const T = taught(), k = new Set(dueErrs().map(([, e]) => e.ex.it)); WORDS.forEach(w => { if (T.includes(w.l) && S.srs[w.id] && isDue(w.id)) k.add(w.id); }); return k.size; };
function glossary() {
  const q = bare(UI.gl.trim()), ws = WORDS.filter(w => unlocked(w.l) && (!q || bare(w.de + ' ' + w.pl + ' ' + w.pt).includes(q)));
  return ws.length ? `<ul class="lst voc">${ws.slice(0, q ? 60 : 15).map(wordRow).join('')}</ul>${ws.length > (q ? 60 : 15) ? `<p class="mute" style="margin-top:10px">${ws.length} palavras. Procura para encontrares as outras.</p>` : ''}` : '<p style="margin-top:12px">Não há nenhuma palavra assim nas aulas que já abriste.</p>';
}
const wordRow = w => `<li>${sayBtn(w.de)}<div><b lang="de">${colour(w.de)}</b><small>«${esc(w.pr)}»${w.pl ? `, plural: <span lang="de">${esc(w.pl)}</span>` : ''}</small></div><small class="pt" style="flex:0 1 42%;text-align:right;color:var(--ink)">${esc(w.pt)}</small></li>`;

/** Gráfico de linha: cada ponto é um resultado, a linha é a média dos últimos cinco. */
function chart() {
  const g = S.log.filter(x => x.k !== 'pratica').slice(-60);
  if (g.length < 2) return '<p class="mute">O gráfico aparece a partir do segundo teste.</p>';
  const W = Math.max(280, $('#main').clientWidth - (innerWidth >= 960 ? 64 : 36)), H = 220, x = i => 40 + i * (W - 52) / (g.length - 1), y = s => 12 + (100 - s) * (H - 44) / 100;
  const m = g.map((_, i) => avg(g.slice(Math.max(0, i - 4), i + 1).map(z => z.s)));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pontuações dos últimos ${g.length} testes. Média recente: ${m.at(-1)}%.">${[0, 50, 100].map(s => `<line class="g" x1="40" x2="${W - 6}" y1="${y(s)}" y2="${y(s)}"/>`).join('')}<path class="ln" d="M${m.map((s, i) => `${x(i).toFixed(1)} ${y(s).toFixed(1)}`).join('L')}"/>${g.map((z, i) => `<circle class="pt" cx="${x(i)}" cy="${y(z.s)}" r="4"><title>${esc(z.l)}: ${z.s}%, ${fdate(z.t)}</title></circle>`).join('')}${[0, 50, 100].map(s => `<text x="0" y="${y(s) + 4}">${s}%</text>`).join('')}<text x="40" y="${H - 6}">${fdate(g[0].t)}</text><text x="${W - 6}" y="${H - 6}" text-anchor="end">${fdate(g.at(-1).t)}</text></svg><p class="mute">Pontos: cada teste. Linha: média dos últimos cinco, agora em ${m.at(-1)}%.</p>`;
}
/** Minutos e perguntas dos últimos 14 dias. */
function activity() {
  const D = Array.from({length: 14}, (_, i) => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() - 13 + i); return [+t, S.days[dkey(+t)] || {n: 0, s: 0}]; }), mx = Math.max(1, ...D.map(d => d[1].n));
  return `<div style="display:grid;grid-template-columns:repeat(14,1fr);gap:4px;align-items:end;height:130px">${D.map(([t, d]) => `<div title="${fdate(t)}: ${d.n} perguntas, ${Math.round(d.s / 60)} min" style="display:grid;gap:4px;justify-items:center;align-content:end;height:100%"><small style="font-size:13px;white-space:nowrap">${d.n || ''}</small><i style="width:100%;border-radius:3px 3px 0 0;background:${d.n ? 'var(--ink)' : 'var(--line)'};height:${d.n ? Math.max(4, 70 * d.n / mx) : 2}px"></i><small style="font-size:13px">${new Date(t).getDate()}</small></div>`).join('')}</div><p class="mute" style="margin-top:8px">Perguntas respondidas por dia, nos últimos 14 dias.</p>`;
}

/* --- Aula --- */
const STEPS = [['t', 'Teoria', ''], ['v', 'Palavras', '-palavras'], ['x', 'Exercícios', '-exercicios'], ['f', 'Teste', '-teste']];
function lessonView(n, step) {
  const l = L(n); if (!l) { location.hash = '#aulas'; return ''; }
  if (!unlocked(n)) return `<h1>Esta aula ainda está fechada</h1><p style="margin-top:14px">Precisa da matéria da aula ${nextLesson()}. Faz pelo menos 60% no teste dela para continuares.</p><a class="btn" href="#aula-${nextLesson()}">Abrir a aula ${nextLesson()}</a>`;
  const st = S.les[n]?.st || {}, go = k => `<div class="row" style="margin-top:30px"><button class="btn" data-act="step" data-n="${n}" data-k="${k}">Continuar para ${{v: 'as palavras', x: 'os exercícios', f: 'o teste'}[k]}</button></div>`;
  const head = `<p class="mute" style="margin:0 0 4px"><a href="#aulas">Aulas</a>, dia ${n}</p><h1>${esc(l.t)}</h1><p style="margin:8px 0 0" class="mute">${esc(l.k)}. Nível ${esc(l.n)}.</p><div class="steps" role="group" aria-label="Partes da aula">${STEPS.map(([k, t, h]) => `<button data-act="goto" data-h="#aula-${n}${h}"${k === step ? ' aria-current="step"' : ''}>${t}${st[k] || (k === 'f' && isDone(n)) ? ' ✓' : ''}</button>`).join('')}</div>`;
  if (step === 't') return head + `<h3 style="margin-top:0">Nesta aula vais</h3><ul>${l.obj.map(o => `<li>${md(o)}</li>`).join('')}</ul>${l.b1 ? `<div class="note"><p><b>Acima de A2:</b> ${md(l.b1)} Basta reconheceres. Não conta para passar.</p></div>` : ''}${l.th.map(([h, b]) => `<h2>${md(h)}</h2>${block(b)}`).join('')}
    <h2>Erros comuns</h2><ul class="lst ex">${l.x.map(([w, r, y]) => `<li><div><span class="wrong">${esc(w)}</span><br><span class="right">${esc(r)}</span><small>${md(y)}</small></div></li>`).join('')}</ul>
    <h2>Explica sem olhar</h2><p>Responde em voz alta, por palavras tuas, e só depois abre a resposta. Recordar fixa mais do que reler.</p>${l.rec.map(([q, a]) => `<details><summary>${md(q)}</summary><p>${md(a)}</p></details>`).join('')}${go('v')}`;
  if (step === 'v') return head + `<h2 style="margin-top:0">Palavras novas</h2><p>Toca no altifalante, ouve e repete em voz alta. Diz sempre o nome com o artigo: <span class="der">der</span>, <span class="die">die</span>, <span class="das">das</span>.</p><button class="chip" data-act="hide" aria-pressed="${UI.hidept}">Esconder o português</button>
    <div id="hz" class="${UI.hidept ? 'hidept' : ''}"><ul class="lst voc">${byLesson(n).map(wordRow).join('')}</ul>
    <h2>Exemplos</h2><ul class="lst ex">${l.e.map(e => `<li>${sayBtn(e[0])}<div><b lang="de">${esc(e[0])}</b><small class="pt">${esc(e[1])}</small></div>${sayBtn(e[0], 1)}</li>`).join('')}</ul>
    <h2>${esc(l.dia.t)}</h2><div class="dia">${l.dia.l.map(d => `<div>${sayBtn(d[1])}<div><small>${esc(d[0])}</small><b lang="de">${esc(d[1])}</b><small class="pt">${esc(d[2])}</small></div></div>`).join('')}</div></div>
    <div class="note"><p>${md(l.dia.n)}</p></div>
    <h2>Faz um papel</h2><p>A aplicação lê as falas do outro. Quando for a tua vez, vês só o português: diz a frase em alemão e depois confirma.</p><div id="role"><div class="row">${[...new Set(l.dia.l.map(d => d[0]))].map(p => `<button class="btn alt" data-act="role" data-n="${n}" data-p="${esc(p)}">Ser ${esc(p)}</button>`).join('')}</div></div>${go('x')}`;
  if (step === 'x') { const h = S.log.filter(x => x.k === 'pratica' && x.r === n); return head + `<h2 style="margin-top:0">Exercícios de consolidação</h2><p>Cerca de 20 minutos, com vocabulário, gramática, frases, audição${canSpeak() ? ' e fala' : ''}. Cada erro traz a explicação e fica guardado para rever. Podes sair a meio e retomar.</p>${resumeBox()}${h.length ? `<p>Já os fizeste ${h.length} ${h.length === 1 ? 'vez' : 'vezes'}. Último resultado: ${h.at(-1).s}%.</p>` : ''}<button class="btn" data-act="prac" data-n="${n}">Começar os exercícios</button>${SR ? '' : '<p class="mute" style="margin-top:14px">Este browser não reconhece voz, por isso não aparecem exercícios orais.</p>'}
    <h2>Escreve</h2><p>${esc(l.tk.t)}</p><ul>${l.tk.p.map(x => `<li>${esc(x)}</li>`).join('')}</ul><label for="wtx">O teu texto em alemão</label><textarea id="wtx" data-n="${n}" lang="de" rows="7" spellcheck="false" autocapitalize="off">${esc(S.les[n]?.w || '')}</textarea><div class="uml" aria-label="Letras especiais">${['ä', 'ö', 'ü', 'ß'].map(c => `<button type="button" data-act="uml" data-c="${c}">${c}</button>`).join('')}</div><button class="btn alt" data-act="model" data-n="${n}">Comparar com o modelo</button><div id="mdl"></div>`; }
  const due = smartCount();
  return head + `<h2 style="margin-top:0">Resumo</h2>${block(l.s)}${due ? `<div class="note"><p><b>Antes do teste, revê ${Math.min(due, 10)} ${due === 1 ? 'item antigo' : 'itens antigos'}.</b> São uns cinco minutos.</p><button class="btn alt" data-act="smart" data-c="10" data-b="#aula-${n}-teste">Rever primeiro</button></div>` : ''}
    <h2>Teste final</h2><p>${n % 6 ? 'Matéria desta aula e algumas perguntas de aulas anteriores.' : 'É a avaliação do módulo: mais longa e com matéria das aulas anteriores.'} ${n < TOTAL ? 'Com 60% abres a aula seguinte.' : ''}</p>${S.les[n]?.t ? `<p>Melhor resultado: ${S.les[n].best}%. Último: ${S.les[n].last}%.</p>` : ''}<button class="btn" data-act="test" data-n="${n}">Começar o teste</button>`;
}

/* ===== 9. ARRANQUE, ROTAS E EVENTOS ===== */
let lastHash = null;
function route() {
  const h = location.hash.slice(1) || 'painel', m = /^aula-(\d+)(?:-(palavras|exercicios|teste))?$/.exec(h), run = h === 'sessao';
  stopRec(); dropClip(); TTS?.cancel(); answered = retry = false;
  let html;
  if (run) { if (!R) R = S.run; html = runView(); if (!html) return; }
  else { html = m ? lessonView(+m[1], {palavras: 'v', exercicios: 'x', teste: 'f'}[m[2]] || 't') : (V[h] || V.painel)(); if (!html) return; }
  const inRun = run && R && R.i < R.list.length;
  document.body.classList.toggle('run', !!inRun);
  $('#main').innerHTML = (recovered ? `<p class="warn">${recovered}</p>` : '') + (storageOK ? '' : '<p class="warn">Este browser não está a deixar guardar dados nesta página. Podes estudar, mas exporta o progresso em Mais antes de fechar.</p>') + html;
  drawNav(m ? 'aulas' : V[h] ? h : run ? '' : 'painel');
  document.title = ($('#main h1')?.textContent || 'Exercícios') + ', Alemão em 60 dias';
  if (h !== lastHash || run) { scrollTo(0, 0); if (lastHash !== null && !inRun) $('#main').focus({preventScroll: true}); }
  lastHash = h;
  if (inRun) { const x = R.list[R.i]; if (R.res[R.i]) { R.i++; S.run = R; save(); return route(); } if (x.au) say(x.au); if (TYPED[x.y] && matchMedia('(hover:hover)').matches) $('#ans')?.focus(); }
}
/** Se uma resposta estava dada quando se saiu, a sessão retoma na seguinte (ver acima). */
const ACT = {
  goto: b => location.hash = b.dataset.h,
  step(b) { const k = b.dataset.k, n = +b.dataset.n, prev = {v: 't', x: 'v', f: 'x'}[k]; if (prev !== 'x') les(n).st[prev] = 1; save(); location.hash = `#aula-${n}${STEPS.find(s => s[0] === k)[2]}`; },
  async prac(b) { const n = +b.dataset.n; if (await free()) { les(n).st.v = 1; start(practice(n), {k: 'pratica', r: n, l: `Exercícios, aula ${n}`, back: `#aula-${n}-teste`}); } },
  async test(b) { const n = +b.dataset.n; if (await free()) start(finalTest(n), {k: 'aula', r: n, l: `Aula ${n}: ${L(n).t}`, back: '#aulas'}); },
  async smart(b) { if (await free()) start(smart(+b.dataset.c || 20), {k: 'revisao', l: 'Revisão inteligente', back: b.dataset.b || '#erros'}); },
  async allerr() { if (await free()) start(openErrs().filter(([, e]) => canSpeak() || !/sp|oq/.test(e.ex.y)).sort((a, b) => b[1].n - a[1].n).slice(0, 20).map(([, e]) => refresh(e.ex)), {k: 'revisao', l: 'Os erros mais difíceis', back: '#erros'}); },
  async retry(b) { const e = S.errs[b.dataset.id]; if (e && await free()) start([refresh(e.ex)], {k: 'revisao', l: 'Repetir um erro', back: '#erros'}); },
  async mix() { if (await free()) start(mixed(scope(taught()), +UI.count), {k: 'teste', l: 'Teste misto', back: '#testes'}); },
  async kind(b) { if (await free()) start(group(weigh(bank(b.dataset.k, scope(taught()))).filter((x, i, a) => a.findIndex(y => y.it === x.it) === i).slice(0, +UI.count)), {k: b.dataset.k === 'oral' ? 'oral' : 'teste', l: b.dataset.t, back: '#testes'}); },
  async mod(b) { const n = +b.dataset.n; if (await free()) start(mixed(LESSONS.filter(l => l.m === n).map(l => l.d), 30), {k: 'modulo', r: n, l: `Módulo ${n}: ${MODS[n - 1]}`, back: '#testes'}); },
  async exam(b) { const n = +b.dataset.n; if (await free()) start(mixed(LESSONS.slice(0, n).map(l => l.d), n === 42 ? 40 : 50, ['mc', 'gap', 'build', 'read', 'hear', 'ptde', 'conj', 'order', 'dept', 'oral']), {k: 'exame', l: n === 42 ? 'Simulacro A1' : 'Prova final do curso', back: '#testes'}); },
  resume, async drop() { if (await ask('Descartar a sessão?', 'As respostas já dadas ficam no registo de erros, mas a pontuação desta sessão perde-se.', 'Descartar', 1)) { S.run = null; R = null; save(); route(); } },
  quit() { R = null; const b = S.run?.back; location.hash = b && !/teste$/.test(b) ? b : S.run?.r && /aula|pratica/.test(S.run.k) ? '#aula-' + S.run.r : '#painel'; toast('A sessão ficou guardada. Podes retomá-la quando quiseres.'); },
  opt(b) { const x = R.list[R.i], v = x.o[+b.dataset.i], ok = v === x.a; document.querySelectorAll('.opt').forEach((o, i) => { if (x.o[i] === x.a) o.classList.add('ok'); else if (o === b) o.classList.add('ko'); }); finish(ok, v); },
  uml(b) { const i = $('#ans') || $('#wtx'), s = i.selectionStart ?? i.value.length, e = i.selectionEnd ?? s; i.value = i.value.slice(0, s) + b.dataset.c + i.value.slice(e); i.focus(); i.setSelectionRange(s + 1, s + 1); i.dispatchEvent(new Event('input', {bubbles: true})); },
  /* Escrita livre: não há nota automática, porque a aplicação não consegue avaliar um texto aberto */
  model(b) { const t = L(+b.dataset.n).tk; if ($('#wtx').value.trim().split(/\s+/).length < 5) { toast('Escreve primeiro a tua versão, mesmo com erros.'); return; } $('#mdl').innerHTML = `<div class="note"><h3 style="margin-top:0">Um texto possível</h3><p lang="de">${esc(t.d)} ${sayBtn(t.d)}</p><p><small>${esc(t.e)}</small></p><p>O teu pode ser diferente e estar certo. Confirma no teu texto:</p><ul><li>Cumpriste todos os pontos pedidos?</li><li>O verbo está no segundo bloco de cada afirmação?</li><li>Todos os substantivos têm maiúscula?</li><li>Os artigos têm o género e o caso certos?</li></ul><p><small>A aplicação não corrige textos livres. Se quiseres correcção, mostra-o a um professor ou a um falante.</small></p></div>`; },
  /* Diálogo a dois: a aplicação faz uma personagem, a pessoa faz a outra */
  role(b) { const d = L(+b.dataset.n).dia.l, me = b.dataset.p; let i = 0; const box = $('#role');
    const show = () => { if (!box.isConnected) return; if (i >= d.length) { box.innerHTML = `<p><b>Fim do diálogo.</b> Troca de papel ou repete sem olhar para cima.</p><div class="row">${[...new Set(d.map(x => x[0]))].map(p => `<button class="btn alt" data-act="role" data-n="${b.dataset.n}" data-p="${esc(p)}">Ser ${esc(p)}</button>`).join('')}</div>`; return; }
      const [who, de, pt] = d[i], mine = who === me; box.innerHTML = `<div class="note"><p><small>${esc(who)}${mine ? ', és tu' : ''}, fala ${i + 1} de ${d.length}</small></p><p style="font-size:20px"><b${mine ? '' : ' lang="de"'}>${esc(mine ? pt : de)}</b></p><div id="rv"></div><button class="btn" id="rb">${mine ? 'Já disse: mostrar' : 'Continuar'}</button></div>`; if (!mine) say(de);
      let open = !mine; $('#rb').onclick = () => { if (!open) { open = true; $('#rv').innerHTML = `<p class="right" lang="de">${esc(de)}</p>`; $('#rb').textContent = 'Continuar'; say(de); } else { i++; show(); } }; };
    show(); },
  tok(b) { (b.parentNode.id === 'bag' ? $('#slots') : $('#bag')).append(b); b.focus(); },
  orok() { const x = R.list[R.i], got = [...$('#slots').children].map(t => t.textContent).join(' '); if ($('#bag').children.length) { toast('Ainda há palavras por colocar.'); return; } const ok = tidy(got) === tidy(x.a[0]); finish(ok, got, ok ? {} : {c: 'F', self: 1}); },
  voice: b => recordVoice(b),
  async mic(b) {
    if (rec) { try { rec.stop(); } catch (e) {} return; }
    if (!(await micConsent())) { if (S.set.mic === 'off') { toast('Exercícios de fala desligados. Podes ligá-los em Mais.'); ACT.skip(); } return; }
    if (localSR === '' || S.set.mic === 'local') await checkLocal();
    if (!b.isConnected) return;
    const msg = $('#micmsg'), x = R.list[R.i]; b.classList.add('on'); b.setAttribute('aria-label', 'Parar'); msg.textContent = 'A ouvir… fala agora.';
    listen(t => msg.textContent = t, r => { if (!b.isConnected) return; b.classList.remove('on'); b.setAttribute('aria-label', 'Começar a falar'); if (r.alts) oralResult(x, r.alts); else msg.textContent = r.err || 'Toca no microfone e fala.'; });
  },
  skip() { stopRec(); R.list.splice(R.i, 1); S.run = R; save(); route(); },
  again() { retry = true; answered = false; dropClip(); const y = scrollY; $('#fb').innerHTML = ''; $('#body').innerHTML = RENDER[R.list[R.i].y](R.list[R.i]); scrollTo(0, y); },
  /* A pessoa confirma que a tradução dela é equivalente: anula o erro acabado de guardar. */
  self() {
    const x = R.list[R.i], d = touch(); if (undo.err) S.errs[x.id] = undo.err; else delete S.errs[x.id];
    if (undo.srs) S.srs[x.it] = undo.srs; else delete S.srs[x.it];
    srs(x.it, true, /^w\d+\.\d+$/.test(x.it)); d.ok++; R.res[R.i] = {ok: 1, c: x.c, o: 0, s: 100}; S.run = R; save(); toast('Contou como certa.'); ACT.next();
  },
  next() { retry = false; R.i++; S.run = R; save(); route(); },
  hide(b) { UI.hidept = !UI.hidept; b.setAttribute('aria-pressed', UI.hidept); $('#hz').classList.toggle('hidept', UI.hidept); },
  cat(b) { UI.cat = b.dataset.c; route(); }, solved(b) { UI.solved = +b.dataset.v; UI.cat = ''; route(); }, hist(b) { UI.hist = b.dataset.k; route(); },
  async check() {
    const out = [], add = (ok, t, d) => out.push(`<li><div><b>${ok ? '✓' : '✗'} ${t}</b><small>${d}</small></div></li>`), pr = location.protocol, t0 = +(() => { try { return ls.get(KEY + '.t'); } catch (e) { return 0; } })();
    add(pr === 'https:' || pr === 'file:', 'Origem da página', pr === 'https:' ? 'Endereço https: a melhor opção.' : pr === 'file:' ? 'Ficheiro do computador: funciona, mas o microfone pode ser pedido de cada vez.' : `Aberta como «${esc(pr)}». Os dados e o microfone podem falhar. Usa um endereço https.`);
    save(); add(storageOK, 'Guardar o progresso', storageOK ? `Há dados guardados aqui desde ${new Date(t0).toLocaleString('pt-PT')}. Fecha o browser por completo, volta a abrir e confirma que esta data não muda.` : 'O browser recusou guardar. Exporta sempre antes de sair.');
    let per = false; try { per = !!(navigator.storage && (await navigator.storage.persisted())); } catch (e) {} add(per, 'Protegido de limpezas automáticas', per ? 'O browser não apaga estes dados por falta de espaço.' : 'O browser pode apagar os dados se faltar espaço. Exporta de vez em quando.');
    add(voices.length > 0, 'Voz alemã para ouvir', voices.length ? esc(voices.map(v => v.name).slice(0, 3).join(', ')) : 'Não encontrei nenhuma. Toca em «Testar a voz»: no Android pode funcionar mesmo assim.');
    add(!!SR, 'Reconhecimento de voz', SR ? 'O browser tem esta função. Só um exercício de fala confirma que funciona.' : 'Este browser não tem. Usa o Chrome.');
    let pm = ''; try { pm = (await navigator.permissions.query({name: 'microphone'})).state; } catch (e) {} add(isSecureContext && pm !== 'denied', 'Autorização do microfone', !isSecureContext ? 'A página não é segura para o browser: o microfone fica bloqueado.' : {granted: 'Já autorizado.', prompt: 'Ainda não pedida: o browser pergunta no primeiro uso.', denied: 'Bloqueada. Toca no ícone ao lado do endereço para a permitir.'}[pm] || 'O browser não diz.');
    await checkLocal(); add(localSR === 'available', 'Alemão reconhecido no dispositivo', {available: 'Instalado: o áudio não precisa de sair daqui.', downloadable: 'Pode ser instalado.', downloading: 'A descarregar.'}[localSR] || 'Não disponível: o reconhecimento usa um servidor.');
    if ($('#chk')) $('#chk').innerHTML = `<ul class="lst ex">${out.join('')}</ul>${localSR === 'downloadable' ? '<p style="margin-top:14px"><button class="btn" data-act="getlocal">Instalar o alemão no dispositivo</button></p>' : ''}`;
  },
  async getlocal(b) { b.disabled = true; b.textContent = 'A instalar…'; let ok = false; try { ok = await SR.install(LOCAL); } catch (e) {} toast(ok ? 'Alemão instalado neste dispositivo.' : 'Não foi possível instalar.'); if (ok) { S.set.mic = 'local'; save(); } ACT.check(); },
  export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], {type: 'application/json'})); a.download = `alemao-progresso-${dkey()}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Progresso exportado.'); },
  async reset() { if (await ask('Apagar todo o progresso?', 'Perdes aulas, notas, erros e palavras aprendidas. Não dá para desfazer. Se tiveres dúvidas, exporta primeiro.', 'Apagar tudo', 1)) { const set = S.set; S = blank(); S.set = set; R = null; save(true); location.hash = '#painel'; route(); toast('Progresso apagado.'); } }
};
/** Se já há uma sessão a meio, pergunta antes de a substituir. */
async function free() { return !(S.run && S.run.i < S.run.list.length && S.run.i > 0) || await ask('Começar outra sessão?', `Tens «${S.run.l}» a meio. Se começares outra, essa perde-se.`, 'Começar outra'); }
const setTheme = () => { if (S.set.theme) document.documentElement.dataset.theme = S.set.theme; else delete document.documentElement.dataset.theme; };

document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]'); if (s) { say(s.dataset.say, s.dataset.slow); return; }
  const d = e.target.closest('.de'); if (d && !d.closest('button,summary')) { const t = d.textContent.trim(); if (!/^-|-$/.test(t)) say(t); return; }
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b);
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.form === 'wr' && !answered) { const x = R.list[R.i], v = $('#ans').value; if (!v.trim()) { toast('Escreve uma resposta primeiro.'); return; } const r = grade(x, v); finish(r.ok, v, r); } });
document.addEventListener('input', e => { if (e.target.id === 'wtx') { const l = les(+e.target.dataset.n); l.w = e.target.value.slice(0, 5000); l.wt = Date.now(); clearTimeout(save.t); save.t = setTimeout(save, 600); }
  if (e.target.id === 'gl') { UI.gl = e.target.value; $('#glout').innerHTML = glossary(); } });
document.addEventListener('change', async e => {
  const k = e.target.dataset.set, v = e.target.value;
  if (k === 'scope' || k === 'count') { UI[k] = v; route(); }
  else if (k) { S.set[k] = k === 'rate' ? +v : v; save(); setTheme(); }
  if (e.target.id === 'imp' && e.target.files[0]) {
    const f = e.target.files[0]; e.target.value = '';
    try { if (f.size > 2e7) throw 0; const o = clean(JSON.parse(await f.text())); if (await ask('Substituir o progresso?', `O ficheiro tem ${Object.values(o.les).filter(x => x.done).length} aulas concluídas e ${o.log.length} resultados. O que tens agora neste browser é substituído.`, 'Importar')) { S = o; R = null; save(true); setTheme(); route(); toast('Progresso importado.'); } }
    catch (x) { toast('Este ficheiro não é um progresso exportado desta aplicação.'); }
  }
});
/* Pede ao browser que não apague os dados por falta de espaço */
document.addEventListener('click', () => { try { navigator.storage?.persist?.().catch(() => {}); } catch (e) {} }, {once: true});
/* Atalhos: 1–4 escolhem a opção */
document.addEventListener('keydown', e => { if (/^[1-4]$/.test(e.key) && !answered && location.hash === '#sessao' && !/INPUT|SELECT/.test(e.target.tagName)) $(`.opt[data-i="${e.key - 1}"]`)?.click(); });
/* O gráfico é desenhado à medida do ecrã */
let rw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 40 && /^#?(painel|notas)?$/.test(location.hash)) { rw = innerWidth; route(); } });
addEventListener('hashchange', () => { if (location.hash !== '#sessao') R = null; route(); });
/* Outro separador do browser alterou o progresso: usa a versão mais recente */
addEventListener('storage', e => { if (e.key === KEY + '.rev' && e.newValue && !R) { try { S = clean(JSON.parse(ls.get(KEY))); seenRev = e.newValue; if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) route(); } catch (x) {} } });
/* Tempo de estudo: conta só com a página visível e uso nos últimos 2 minutos */
let lastUse = Date.now(); ['pointerdown', 'keydown', 'scroll'].forEach(t => addEventListener(t, () => lastUse = Date.now(), {passive: true}));
setInterval(() => { if (!document.hidden && Date.now() - lastUse < 12e4 && /aula|sessao/.test(location.hash)) { touch().s += 15; save(); } }, 15000);

load(); setTheme(); route(); checkLocal();
