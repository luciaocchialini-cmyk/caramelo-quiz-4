/* Motor do Caramelo Quiz. As perguntas ficam em perguntas.js. */
{
const $ = id => document.getElementById(id);
const TOTAL = PERGUNTAS.length;

/* ---------- Idioma ----------
   T`texto` devolve a versão em inglês (ingles.js) quando o jogo está em inglês. */
const ingles = () => mem.idioma === 'en';
const T = (s, ...v) => { const k = s.join('{}'); let n = 0; return (ingles() && EN.textos[k] || k).replace(/\{\}/g, () => v[n++]); };
const TELAS = ['menu', 'modos', 'como', 'creditos', 'jogo', 'fimjogo'];
// texto comum ou, se começar com #, um desenho
const poe = (e, t) => { if (t[0] === '#') { e.innerHTML = desenho(t.slice(1)); e.classList.add('comdes'); } else e.textContent = t; };
const artes = t => t.split(' ').map(desenho).join('');
const NOMES = { get classico() { return T`Clássico`; }, get tranquilo() { return T`Tranquilo`; } };

/* ---------- Progresso salvo ---------- */
let mem = { rec: { classico: 0, tranquilo: 0 }, tent: { classico: 0, tranquilo: 0 }, som: true, run: null };
try { Object.assign(mem, JSON.parse(localStorage.getItem(EDICAO.id)) || {}); } catch {}
if (mem.v !== 1) { mem.v = 1; mem.run = null; } // aumente quando trocar as perguntas
if (!mem.idioma) mem.idioma = /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en'; // primeira visita: idioma do aparelho
const salva = () => { try { localStorage.setItem(EDICAO.id, JSON.stringify(mem)); } catch {} };

/* ---------- Som ---------- */
let ac;
function toca(notas, tipo = 'triangle') {
  if (!mem.som) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    let t = ac.currentTime;
    for (const [de, ate, d] of notas) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + d);
      g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d;
    }
  } catch {}
}
const somCerto = () => toca([[523, 523, .08], [784, 784, .16]]);
const somErro = () => toca([[420, 130, .13], [380, 110, .2]], 'sawtooth'); // latido
const somTec = () => toca([[660, 760, .06]]);

/* ---------- Telas ---------- */
let relogios = [];
const limpa = () => { relogios.forEach(r => { clearTimeout(r); clearInterval(r); }); relogios = []; };
const depois = (f, ms) => relogios.push(setTimeout(f, ms));
const cada = (f, ms) => relogios.push(setInterval(f, ms));

function tela(id) {
  limpa();
  TELAS.forEach(t => $(t).hidden = t !== id);
  scrollTo(0, 0);
  if (id === 'menu') {
    $('continuar').hidden = !mem.run;
    if (mem.run) $('continuar').textContent = T`Continuar na pergunta ${mem.run.i + 1} (${NOMES[mem.run.modo]})`;
  }
  if (id === 'modos') for (const [m, el] of [['classico', 'rc'], ['tranquilo', 'rt']])
    $(el).textContent = mem.tent[m] ? T`Recorde: ${mem.rec[m]} de ${TOTAL}. Tentativas: ${mem.tent[m]}.` : T`Ainda sem recorde.`;
}

/* ---------- Partida ---------- */
let preso = true, passo = 0; // preso: ignora toques entre uma pergunta e outra
let regra = null;             // regra especial da pergunta: devolve true se já cuidou do toque
const COM_CACHORRO = ['carinho', 'segura', 'arrasta', 'dica', 'atras'];
const palco = html => { $('palco').innerHTML = html; return $('palco'); };

function comeca(modo) {
  mem.tent[modo]++;
  mem.run = { modo, i: 0, vidas: 3 };
  salva(); mostra();
}

const OSSO = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-40 16 16)" fill="${c ? '#d98c3b' : '#fff'}" stroke="#1d1714" stroke-width="2.4" stroke-linejoin="round"><path d="M9 13h14a4 4 0 1 1 5 3 4 4 0 1 1-5 3H9a4 4 0 1 1-5-3 4 4 0 1 1 5-3z"/></g></svg>`;

function mostraVidas() {
  const r = mem.run;
  $('vidas').innerHTML = r.modo === 'classico' ? T`Clássico` : [1, 2, 3].map(n => OSSO(n <= r.vidas)).join('');
  $('vidas').setAttribute('aria-label', r.modo === 'classico' ? T`Modo clássico` : T`${r.vidas} vidas`);
}

function mostra() {
  tela('jogo');
  const r = mem.run, p = PERGUNTAS[r.i];
  passo = 0; preso = false; regra = null;
  palco(''); $('palco').dataset.verde = '';
  $('rs').hidden = false;
  const j = $('jogo'), d = $('dogq');
  j.classList.remove('escuro', 'chuva', 'espelhado'); d.classList.remove('saiu'); j.onpointerdown = j.onpointermove = null;
  d.onpointerdown = d.onpointerup = d.onpointercancel = null; d.onclick = carinho;
  $('num').textContent = r.i + 1;
  $('jogo').dataset.tipo = p.tipo || (p.painel && (p.avesso || p.painel.length > 3) ? 'painel' : '');
  const pistas = PERGUNTAS.slice(0, r.i).map(x => x.pista).filter(Boolean);
  $('rua').textContent = (ingles() ? EN.ruas : RUAS)[Math.floor(r.i / 10)];
  $('pistas').textContent = pistas.length ? T`Pistas:` + ' ' + pistas.join(' ') : '';
  $('prog').style.width = r.i / TOTAL * 100 + '%';
  $('fala').textContent = '';
  $('jogo').classList.toggle('virado', p.tipo === 'virado');
  $('dogq').hidden = !COM_CACHORRO.includes(p.tipo);
  mostraVidas();

  // [[palavra]] no enunciado vira a resposta escondida
  $('q').replaceChildren(...p.q.split(/\[\[|\]\]/).map((s, k) => {
    if (k % 2 === 0) return document.createTextNode(s);
    const b = document.createElement('button');
    b.textContent = s; b.id = 'palavra'; b.onclick = () => certo(b);
    return b;
  }));

  $('rs').replaceChildren(...p.a.map((txt, k) => {
    const b = document.createElement('button');
    poe(b, txt);
    b.onclick = () => responde(k, b);
    return b;
  }));
  if (p.arte) { palco('<div class="arte"></div>').firstChild.innerHTML = artes(p.arte); }
  if (p.painel) {
    const c = palco('<div class="painel"></div>').firstChild;
    c.classList.toggle('avesso', !!p.avesso); c.dataset.linhas = p.painel.length;
    c.innerHTML = p.painel.map(l => `<div>${l.map(x => x[0] === '#' ? desenho(x.slice(1)) : `<span>${x}</span>`).join('')}</div>`).join('');
  }
  $('cron').hidden = true;
  if (p.seg) prazo(p.seg);
  brinca(p, [...$('rs').children]);
}

/* Faixa vermelha que encolhe: acabou, errou */
function prazo(s) {
  const c = $('cron'), f = c.firstElementChild, t0 = performance.now();
  c.hidden = false; f.style.width = '100%';
  cada(() => {
    if (preso) return;
    const r = 1 - (performance.now() - t0) / 1000 / s;
    f.style.width = Math.max(0, r) * 100 + '%';
    if (r <= 0) errado(null, T`Acabou o tempo! O juiz apitou.`);
  }, 100);
}

/* As brincadeiras dos botões */
function brinca(p, bs) {
  const alvo = bs[p.c];
  if (p.tipo === 'foge') {
    const falas = [T`Ops!`, T`Quase!`, T`Lento!`, T`Tá bom, cansei.`];
    const caixa = $('rs');
    let f = 0;
    alvo.style.zIndex = 2;
    alvo.addEventListener('pointerdown', e => {
      if (f >= falas.length || preso) return;
      e.preventDefault();
      alvo.dataset.fugiu = '1';
      const { offsetWidth: w, offsetHeight: h, offsetLeft: x, offsetTop: y } = alvo;
      const lugares = [[0, caixa.clientHeight - h], [caixa.clientWidth - w, caixa.clientHeight - h], [0, 0], [x, y]];
      const [nx, ny] = lugares[f];
      alvo.style.transform = `translate(${nx - x}px,${ny - y}px)`;
      $('fala').textContent = falas[f++]; somTec();
    });
  }
  if (p.tipo === 'tamanhos') bs.forEach((b, k) => b.style.transform = `scale(${[.94, 1, .8, .9][k]})`);
  if (p.cores) bs.forEach((b, k) => { b.style.background = p.cores[k]; b.style.color = p.cores[k] === '#f5c927' ? '#000' : '#fff'; });
  if (p.tipo === 'espera') {
    let s = 5;
    $('fala').textContent = 'Faltam 5…';
    cada(() => { if (preso) return; if (--s > 0) $('fala').textContent = `Faltam ${s}…`; else certo(); }, 1000);
  }
  if (p.tipo === 'tempo') {
    let s = 8;
    $('fala').textContent = T`8 segundos!`;
    cada(() => { if (preso) return; if (--s > 0) $('fala').textContent = `${s}!`; else errado(null, T`Acabou o tempo! Até eu, que sou cachorro, respondi.`); }, 1000);
  }
  if (p.tipo === 'troca') cada(() => {
    if (preso) return;
    const c = [...$('rs').children];
    $('rs').append(c[0]); // cada botão anda uma casa
  }, 1300);
  if (p.tipo === 'encolhe') {
    let e = 1;
    cada(() => { if (preso) return; e = Math.max(.42, e - .06); alvo.style.transform = `scale(${e})`; }, 500);
  }

  /* --- tempo --- */
  if (p.tipo === 'hoje') {
    const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toLocaleDateString(ingles() ? 'en-US' : 'pt-BR', { weekday: 'long' }); };
    [d(-1), d(0), d(1), T`Dia de maldade`].forEach((t, k) => bs[k].textContent = t[0].toUpperCase() + t.slice(1));
  }
  if (p.tipo === 'semaforo') {
    const fases = [['#d3222f', 1800], ['#f5c927', 900], ['#d3222f', 1500], ['#2f9e4f', 1300], ['#f5c927', 700]];
    const luz = palco('<div class="semaforo"><i></i><i></i><i></i></div>').querySelectorAll('i');
    let f = -1;
    const anda = () => {
      f = (f + 1) % fases.length;
      const cor = fases[f][0], n = ['#d3222f', '#f5c927', '#2f9e4f'].indexOf(cor);
      luz.forEach((l, k) => l.style.background = k === n ? cor : '#444');
      $('palco').dataset.verde = n === 2 ? '1' : '';
      depois(() => { if (!preso) anda(); }, fases[f][1]);
    };
    anda();
    regra = (k, b) => k === p.c && !$('palco').dataset.verde && (errado(b, p.z[0]), true);
  }
  if (p.tipo === 'cronometro') {
    const v = palco('<div class="visor">' + T`0,0` + '</div>').firstChild, t0 = performance.now();
    const seg = () => (performance.now() - t0) / 1000, txt = s => s.toFixed(1).replace('.', T`,`);
    cada(() => { if (!preso) v.textContent = seg() < 2.5 ? txt(seg()) : T`?,?`; }, 100);
    regra = (k, b) => {
      if (k !== p.c) return false;
      const s = seg(); v.textContent = txt(s);
      if (Math.abs(s - (p.alvo || 5)) <= .7) certo(b);
      else errado(b, T`Parou em ${txt(s)}. ${s < (p.alvo || 5) ? T`Apressadinho!` : T`Dormiu no ponto!`}`);
      return true;
    };
  }
  if (p.tipo === 'var') {
    let analise = false;
    regra = (k, b) => {
      if (analise) { errado(b, T`Tocou durante a análise! O VAR anulou.`); return true; }
      if (k !== p.c) return false;
      analise = true; somTec();
      palco('<div class="visor var">VAR</div>');
      $('q').textContent = T`Lance em análise. NÃO toque em nada!`;
      let s = 4; $('fala').textContent = T`Olhando a câmera 4…`;
      cada(() => { if (preso) return; if (--s > 0) $('fala').textContent = T`Olhando a câmera ${s}…`; else { $('q').textContent = T`Gol confirmado!`; certo(b); } }, 1000);
      return true;
    };
  }
  if (p.tipo === 'relogio') palco(`<svg class="relogio" viewBox="0 0 200 200" role="img" aria-label="Relógio no espelho: o ponteiro pequeno aponta para a esquerda e o grande para cima"><rect x="6" y="6" width="188" height="188" rx="8" fill="#dff1fa" stroke="#7c3a10" stroke-width="10"/><circle cx="100" cy="100" r="74" fill="#fff" stroke="#000" stroke-width="6"/>${[...Array(12)].map((_, i) => `<path d="M100 32v${i % 3 ? 8 : 15}" stroke="#000" stroke-width="5" transform="rotate(${i * 30} 100 100)"/>`).join('')}<path d="M100 100V46M100 100H62" stroke="#000" stroke-width="8" stroke-linecap="round"/></svg>`);

  /* --- tela --- */
  if (p.tipo === 'lanterna') {
    const j = $('jogo');
    j.classList.add('escuro');
    const luz = (x, y) => { j.style.setProperty('--x', x + 'px'); j.style.setProperty('--y', y + 'px'); };
    luz(innerWidth / 2, innerHeight * .4);
    let ini = null, moveu = false;
    j.onpointerdown = e => { ini = [e.clientX, e.clientY]; moveu = false; luz(...ini); };
    j.onpointermove = e => { luz(e.clientX, e.clientY); if (ini && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 12) moveu = true; };
    regra = () => { const m = moveu; moveu = false; return m; }; // arrastar a luz não conta como resposta
  }
  if (p.tipo === 'carrega') {
    const b = palco('<button class="carrega" aria-label="Barra em 99%"><i></i><span>99%</span></button>').firstChild;
    b.onclick = () => {
      if (preso) return;
      somTec();
      if (++passo < 3) $('fala').textContent = ['', T`Mexeu um pouquinho!`, T`Mais um!`][passo];
      else { b.querySelector('span').textContent = '100%'; b.querySelector('i').style.width = '100%'; certo(); }
    };
  }

  /* --- cachorro --- */
  if (p.tipo === 'desfile') {
    $('rs').hidden = true;
    const c = palco('<div class="pista"></div>').firstChild;
    const saltos = [0, 700, 1000, 1900, 2150, 3000, 3250, 4000, 4300];
    for (let n = 0; n < p.total; n++) depois(() => {
      const i = new Image(); i.src = 'caramelo.png'; i.alt = '';
      i.style.animationDuration = 1.5 + n % 3 * .25 + 's';
      c.append(i); somTec();
    }, 500 + saltos[n]);
    depois(() => { $('rs').hidden = false; $('q').textContent = T`Quantos caramelos passaram?`; }, 2700 + saltos[p.total - 1]);
  }
  if (p.tipo === 'segura') {
    const d = $('dogq');
    let t;
    d.onpointerdown = e => {
      if (preso) return;
      e.preventDefault(); d.setPointerCapture(e.pointerId);
      $('fala').textContent = T`Hmmm… não solta…`;
      t = setTimeout(() => certo(), 3000); relogios.push(t);
    };
    d.onpointerup = d.onpointercancel = () => { clearTimeout(t); if (!preso) $('fala').textContent = T`Ei, soltou! De novo.`; };
  }
  if (p.tipo === 'arrasta') {
    alvo.classList.add('arrasta');
    let ini, foi = false;
    alvo.onpointerdown = e => { if (preso) return; ini = [e.clientX, e.clientY]; foi = false; alvo.setPointerCapture(e.pointerId); alvo.style.transition = 'none'; alvo.style.zIndex = 3; };
    alvo.onpointermove = e => { if (!ini || preso) return; const x = e.clientX - ini[0], y = e.clientY - ini[1]; if (Math.hypot(x, y) > 12) foi = true; alvo.style.transform = `translate(${x}px,${y}px) scale(.7)`; };
    alvo.onpointerup = e => {
      if (!ini || preso) return;
      ini = null;
      const r = $('dogq').getBoundingClientRect();
      if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { alvo.style.visibility = 'hidden'; return certo(); }
      alvo.style.transition = ''; alvo.style.transform = '';
    };
    regra = (k, b) => {
      if (k !== p.c) return false;
      if (!foi) errado(b, p.z[k]); // só tocou; se arrastou para o lugar errado, volta sem punição
      return true;
    };
  }
  if (p.tipo === 'dica') $('dogq').onclick = () => { if (!preso) { $('fala').textContent = p.dica; somTec(); } };

  /* --- desafios --- */
  if (p.tipo === 'diferente') {
    const certoN = [6, 9, 3, 12][Math.floor(Math.random() * 4)];
    palco('<div class="grade">' + '<button aria-label="Quadradinho"></button>'.repeat(16) + '</div>').querySelectorAll('button').forEach((b, k) => {
      b.style.background = k === certoN ? '#e9a75c' : '#d98c3b';
      b.onclick = () => k === certoN ? certo(b) : errado(null, T`Esse é igualzinho aos outros!`);
    });
  }
  if (p.tipo === 'sequencia') {
    let pronto = false;
    $('fala').textContent = T`Preste atenção…`;
    p.ordem.forEach((k, n) => {
      depois(() => { bs[k].classList.add('acesa'); toca([[330 + k * 110, 330 + k * 110, .3]]); }, 700 + n * 800);
      depois(() => bs[k].classList.remove('acesa'), 1200 + n * 800);
    });
    depois(() => { pronto = true; $('fala').textContent = T`Sua vez!`; }, 700 + p.ordem.length * 800);
    regra = (k, b) => {
      if (!pronto) { $('fala').textContent = T`Calma, ainda não terminei!`; return true; }
      if (k !== p.ordem[passo]) return false;
      toca([[330 + k * 110, 330 + k * 110, .2]]);
      if (++passo === p.ordem.length) certo(b); else $('fala').textContent = T`${passo} de ${p.ordem.length}`;
      return true;
    };
  }
  if (p.tipo === 'penalti') {
    const g = palco('<div class="gol"><img src="caramelo.png" alt="Goleiro caramelo"><i></i></div>').firstChild, gk = g.querySelector('img'), bola = g.querySelector('i');
    const t0 = performance.now(), pos = () => .5 + .5 * Math.sin((performance.now() - t0) / 520); // 0 = esquerda, 1 = direita
    cada(() => { if (!preso) gk.style.left = pos() * 68 + '%'; }, 30);
    regra = (k, b) => {
      if (k !== p.c) return false;
      const x = pos();
      bola.classList.add('chute');
      if (p.lado === 'e' ? x > .55 : x < .45) { $('q').textContent = T`GOOOOL!`; certo(b); } else errado(b, p.z[0]);
      return true;
    };
  }
  if (p.tipo === 'atrasa') { alvo.style.visibility = 'hidden'; depois(() => { alvo.style.visibility = ''; somTec(); }, 6000); }
  if (p.tipo === 'copos') {
    // lugar[k] = casa da grade em que está o copo k
    let lugar = [0, 1, 2, 3], pronto = false;
    const casas = bs.map(b => [b.offsetLeft, b.offsetTop]);
    bs.forEach((b, k) => b.setAttribute('aria-label', `Copo ${k + 1}`));
    alvo.innerHTML = desenho('bola'); alvo.classList.add('comdes');
    $('fala').textContent = T`Ela está aqui. Decore!`;
    depois(() => { alvo.textContent = ''; alvo.classList.remove('comdes'); $('fala').textContent = T`Misturando…`; }, 1300);
    const trocas = p.rapido ? [[2, 0], [1, 3], [2, 3], [0, 1], [2, 1], [3, 0], [2, 0], [1, 3], [2, 3]] : [[1, 0], [1, 3], [2, 0], [1, 2], [3, 1]], passoMs = p.rapido ? 400 : 620;
    trocas.forEach(([a, b], n) => depois(() => {
      [lugar[a], lugar[b]] = [lugar[b], lugar[a]];
      bs.forEach((x, k) => x.style.transform = `translate(${casas[lugar[k]][0] - casas[k][0]}px,${casas[lugar[k]][1] - casas[k][1]}px)`);
      somTec();
    }, 1700 + n * passoMs));
    depois(() => { pronto = true; $('fala').textContent = T`Onde está a bolinha?`; }, 1800 + trocas.length * passoMs);
    regra = () => !pronto;
  }

  /* ===== Trollagens da edição 2 ===== */
  const mistura = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  if (p.tipo === 'muda') depois(() => { if (!preso) { $('q').textContent = p.q2; somTec(); } }, 2600);
  if (p.tipo === 'certeza') {
    const etapas = [[T`Tem certeza?`, [T`Não`, T`Sim`, T`Não`, T`Não`], 1], [T`Certeza ABSOLUTA?`, [T`Não`, T`Não`, T`Não`, T`Sim`], 3], [T`Quer mudar de ideia?`, [T`Sim`, T`Sim`, T`Não`, T`Sim`], 2]];
    regra = (k, b) => {
      const ok = passo ? etapas[passo - 1][2] : p.c;
      if (k !== ok) { if (!passo) return false; errado(b, T`Na dúvida, perdeu. Eu sou LINDO!`); return true; }
      if (passo === etapas.length) { certo(b); return true; }
      const e = etapas[passo++];
      $('q').textContent = e[0]; bs.forEach((x, n) => x.textContent = e[1][n]); somTec();
      return true;
    };
  }
  if (p.tipo === 'trocou') regra = (k, b) => { // o primeiro toque só troca as placas de lugar
    if (!passo) { passo = 1; bs.forEach((x, n) => x.textContent = p.a[3 - n]); $('fala').textContent = T`TROQUEI TUDO! Leia de novo.`; somTec(); return true; }
    if (k === 3 - p.c) certo(b); else errado(b, p.z[3 - k]);
    return true;
  };
  if (p.tipo === 'pisca') bs.forEach((b, k) => { b.classList.add('timido'); b.style.animationDelay = k * .55 + 's'; });
  if (p.tipo === 'chuva') { $('jogo').classList.add('chuva'); bs.forEach((b, k) => b.style.animationDelay = -k * 1.5 + 's'); }
  if (p.tipo === 'gira') bs.forEach((b, k) => { b.classList.add('tonto'); b.style.animationDirection = k % 2 ? 'reverse' : 'normal'; });
  if (p.tipo === 'espelho') $('jogo').classList.add('espelhado');
  if (p.tintas) bs.forEach((b, k) => { b.style.background = '#fff'; b.style.color = p.tintas[k]; b.style.webkitTextStroke = '1.5px'; });
  if (p.tipo === 'engorda') {
    const g = bs[(p.c + 1) % 4]; let e = 1;
    g.style.zIndex = 5;
    cada(() => { if (preso) return; e += .22; if (e > 3.6) { e = 1; $('fala').textContent = T`BUUURP! Ele vai comer de novo!`; somTec(); } g.style.transform = `scale(${e})`; }, 400);
  }
  if (p.tipo === 'baratas') {
    $('rs').hidden = true;
    const c = palco('<div class="cozinha"></div>').firstChild;
    const anda = b => { b.style.left = Math.random() * 82 + '%'; b.style.top = Math.random() * 82 + '%'; b.style.rotate = Math.random() * 360 + 'deg'; };
    for (let n = 0; n < p.total; n++) {
      const b = document.createElement('button');
      b.innerHTML = desenho('barata'); b.setAttribute('aria-label', T`Barata`); anda(b);
      b.onpointerdown = () => {
        if (preso || !b.isConnected) return;
        b.remove(); somTec();
        const f = c.children.length;
        if (f) $('fala').textContent = ['', T`Só mais UMA!`, T`Eca!`, T`Que nojo!`, T`Peguei!`, T`PLAFT!`][f]; else certo();
      };
      c.append(b);
    }
    cada(() => { if (!preso) [...c.children].forEach(anda); }, 850);
  }
  if (p.tipo === 'anuncios') {
    $('rs').hidden = true;
    const textos = p.anuncios || [[T`PARABÉNS!`, T`Você é o visitante número 1.000.000!`, 'confete'], [T`Seu celular está com 87 vírus`, T`E um deles é um cachorro.`, 'virus'], [T`Ração 50% OFF`, T`Compre 2 e pague 4!`, 'osso'], [T`Este anúncio não fecha`, T`Tente. Eu duvido.`, 'convencido']];
    const c = palco('<div class="anuncios"></div>').firstChild;
    textos.slice().reverse().forEach(([t, s, e], n) => {
      const d = document.createElement('div');
      d.className = 'anuncio'; d.style.transform = `translate(${(n % 2 ? 1 : -1) * n * 4}px,${n * 9}px) rotate(${[-3, 2, -1, 3][n]}deg)`;
      d.innerHTML = `<button class="x" aria-label="${T`Fechar anúncio`}">X</button><span>${desenho(e)}</span><b>${t}</b><p>${s}</p><button class="clica">${T`CLIQUE AQUI`}</button>`;
      let foge = n === 0 ? 3 : 0; // o último anúncio brinca com o X
      const x = d.querySelector('.x');
      x.onclick = ev => {
        ev.stopPropagation();
        if (preso) return;
        somTec();
        if (foge) { foge--; x.style.cssText = [['right:auto;left:8px'], ['top:auto;bottom:8px;right:auto;left:8px'], ['top:auto;bottom:8px']][foge][0]; $('fala').textContent = [T`Tá bom, pode fechar.`, T`Lento!`, T`Ops!`][foge]; return; }
        d.remove(); if (!c.children.length) certo();
      };
      d.querySelector('.clica').onclick = () => errado(null, T`Clicou no anúncio! Agora você tem 88 vírus.`);
      c.append(d);
    });
  }
  if (p.tipo === 'caca') {
    $('rs').hidden = true;
    const N = 56, onde = 8 + Math.floor(Math.random() * 40);
    palco('<div class="caca">' + '<button></button>'.repeat(N) + '</div>').querySelectorAll('button').forEach((b, k) => {
      poe(b, p.grade[k === onde ? 1 : 0]);
      if (k === onde) b.dataset.alvo = '1';
      b.onclick = () => k === onde ? (b.style.background = '#3fbf5f', certo()) : errado(null, p.z[0]);
    });
  }
  if (p.tipo === 'digita') {
    $('rs').hidden = true;
    const c = palco(`<div class="arte">${artes(p.arte)}</div><div class="casas">${'<b></b>'.repeat(p.palavra.length)}</div><div class="teclas"></div>`);
    const t = c.querySelector('.teclas'), casas = c.querySelectorAll('.casas b');
    mistura([...new Set(p.palavra + p.extras)]).forEach(l => {
      const b = document.createElement('button');
      b.textContent = l;
      b.onclick = () => {
        if (preso) return;
        if (l !== p.palavra[passo]) return errado(null, p.z[0]);
        casas[passo++].textContent = l; somTec();
        if (passo === p.palavra.length) return certo();
        if (p.embaralha) t.append(...mistura([...t.children]));
      };
      t.append(b);
    });
  }
  if (p.tipo === 'bomba' || p.tipo === 'coragem') {
    let s = p.tipo === 'bomba' ? 12 : 7;
    const c = palco(`<div class="arte treme">${desenho(p.icone || 'bomba')}</div><div class="visor">${s}</div><div class="fios"></div>`), v = c.querySelector('.visor');
    if (p.fios) {
      $('rs').hidden = true;
      p.fios.forEach(([cor, nome], k) => {
        const b = document.createElement('button');
        b.style.setProperty('--f', cor); b.innerHTML = `<span>${nome}</span>`;
        b.onclick = () => { if (preso) return; b.classList.add('cortado'); k === p.c ? certo() : errado(null, p.z[k]); };
        c.querySelector('.fios').append(b);
      });
    }
    cada(() => {
      if (preso) return;
      v.textContent = --s; somTec();
      if (s > 0) return;
      if (p.fios) return errado(null, T`BUM! Acabou o tempo.`);
      c.querySelector('.arte').innerHTML = desenho('confete'); $('q').textContent = p.fim || T`Era confete!`; certo();
    }, 1000);
  }
  if (p.tipo === 'raspa') {
    const c = palco(`<div class="raspa"><b>${p.segredo}</b><canvas width="600" height="220" aria-label="${T`Raspadinha`}"></canvas></div>`).querySelector('canvas'), x = c.getContext('2d');
    x.fillStyle = '#9aa3ad'; x.fillRect(0, 0, 600, 220);
    x.fillStyle = '#fff'; x.font = '56px Paint, sans-serif'; x.textAlign = 'center'; x.fillText(T`RASPE AQUI`, 300, 130);
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = 70; x.lineCap = 'round';
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 220 / r.height]; };
    let u = null;
    c.onpointerdown = e => { u = pt(e); c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!u) return; const n = pt(e); x.beginPath(); x.moveTo(...u); x.lineTo(...n); x.stroke(); u = n; };
    c.onpointerup = c.onpointercancel = () => u = null;
  }
  if (p.tipo === 'balao') {
    let n = 0;
    const c = palco(`<div class="arte balao">${desenho('balao')}</div><div class="conta">0</div>`);
    regra = (k, b) => {
      if (k === 0) {
        n++; somTec();
        c.firstChild.style.scale = 1 + n * .1;
        c.lastChild.textContent = n < 4 ? n : 'zzz…';
        if (n > p.alvo) { c.firstChild.innerHTML = desenho('bum'); errado(b, p.z[0]); }
        return true;
      }
      if (k !== p.c) return false;
      c.lastChild.textContent = n;
      if (n === p.alvo) certo(b); else errado(b, T`Você parou no ${n}. Era para parar no ${p.alvo}!`);
      return true;
    };
  }
  if (p.tipo === 'flash') {
    const s = ['hamburguer', 'cachorroquente', 'rosquinha', 'batata', 'pizza', 'queijo', 'melancia', 'taco', 'pizza', 'rosquinha', 'melancia'], c = palco(`<div class="arte">${desenho('hamburguer')}</div>`).firstChild;
    let n = 0, saiu = 0;
    c.dataset.pizza = '';
    cada(() => {
      if (preso) return;
      if (s[n % s.length] === 'pizza') saiu = performance.now();
      const x = s[++n % s.length]; c.innerHTML = desenho(x); c.dataset.pizza = x === 'pizza' ? '1' : '';
    }, 850);
    regra = (k, b) => k === p.c && !c.dataset.pizza && performance.now() - saiu > 200 && (errado(b, p.z[0]), true); // 0,2 s de tolerância
  }
  if (p.tipo === 'bate') {
    let v = 0;
    const c = palco('<div class="balde"><i></i></div>').querySelector('i');
    cada(() => { if (preso) return; v = Math.max(0, v - 1.3); c.style.height = v + '%'; }, 100);
    regra = (k, b) => {
      if (k !== p.c) return false;
      v += 7; c.style.height = Math.min(100, v) + '%'; toca([[300 + v * 5, 320 + v * 5, .05]]);
      if (v >= 100) certo(b);
      return true;
    };
  }
  /* ===== Bairro: novidades da edição 4 ===== */
  const seta = d => `<svg class="seta" viewBox="0 0 40 40" style="rotate:${{ '^': -90, v: 90, '<': 180, '>': 0 }[d]}deg" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20H32M22 9L33 20L22 31"/></svg>`;
  const botao = (txt, f, classe = '') => { const b = document.createElement('button'); b.className = classe; b.innerHTML = txt; b.onclick = () => { if (!preso) f(b); }; return b; };
  if (p.tipo === 'anagrama') { // toca em duas letras para trocar de lugar
    $('rs').hidden = true;
    const c = palco(`<div class="arte peq">${p.arte ? artes(p.arte) : ''}</div><div class="letras"></div>`).querySelector('.letras');
    let um = null;
    [...p.inicio].forEach(l => c.append(botao(l, b => {
      somTec();
      if (!um) { um = b; b.classList.add('pega'); return; }
      um.classList.remove('pega');
      [um.textContent, b.textContent] = [b.textContent, um.textContent]; um = null;
      if (c.textContent === p.palavra) { c.classList.add('ok'); certo(); }
    })));
  }
  if (p.tipo === 'diferencas') {
    $('rs').hidden = true;
    const itens = ['pao', 'ovo', 'gato', 'pipa', 'sol', 'flor', 'bola', 'galinha', 'caracol', 'linguica', 'lixeira', 'sino'], T4 = 20;
    const cima = [...Array(T4)].map(() => itens[Math.floor(Math.random() * itens.length)]), troca = mistura([...Array(T4).keys()]).slice(0, p.n);
    const baixo = cima.map((x, k) => troca.includes(k) ? itens[(itens.indexOf(x) + 1 + Math.floor(Math.random() * 10)) % 12] : x);
    const c = palco(`<div class="vitrine">${cima.map(x => `<span>${desenho(x)}</span>`).join('')}</div><div class="vitrine baixo"></div>`).querySelector('.baixo');
    baixo.forEach((x, k) => {
      const b = botao(desenho(x), () => {
        if (b.classList.contains('achou')) return;
        if (!troca.includes(k)) return errado(null, p.z[0]);
        b.classList.add('achou'); somTec(); $('fala').textContent = T`Achou ${++passo} de ${p.n}`;
        if (passo === p.n) certo();
      });
      if (troca.includes(k)) b.dataset.alvo = '1';
      c.append(b);
    });
  }
  if (p.tipo === 'elevador') {
    $('rs').hidden = true;
    let andar = 0;
    const c = palco(`<div class="predio">${[...Array(11)].map((_, k) => `<span class="${10 - k === p.alvo ? 'meta' : ''}">${10 - k}</span>`).join('')}<i>${desenho('cachorro')}</i></div><div class="ops"></div>`), i = c.querySelector('i');
    const poeE = () => { i.style.bottom = andar * 100 / 11 + '%'; c.dataset.andar = andar; };
    poeE();
    p.ops.forEach(o => c.querySelector('.ops').append(botao(o > 0 ? T`Sobe ${o}` : T`Desce ${-o}`, () => {
      const n = andar + o;
      if (n < 0 || n > 10) { $('fala').textContent = T`Fim da rua!`; return; }
      andar = n; poeE(); toca([[300 + n * 50, 300 + n * 50, .1]]); $('fala').textContent = `${++passo} / ${p.max}`;
      if (andar === p.alvo) certo(); else if (passo >= p.max) errado(null, p.z[0]);
    }, 'placa')));
  }
  if (p.tipo === 'fios4') {
    const cor = ['#e3342f', '#2563c9', '#ffd21f', '#2f9e4f'], X = k => 38 + k * 75, ord = p.no ? [[250, 40, 190, 115], [60, 260, 120, 230], [30, 200, 270, 90]] : [[200, 60, 270, 110], [120, 250, 40, 190]];
    const linha = k => { // passa por pontos do meio para enroscar
      const pts = [[X(k), 58], ...ord.map((o, n) => [o[k], 58 + (n + 1) * 130 / (ord.length + 1)]), [X(p.perm[k]), 188]];
      return pts.slice(1).reduce((s, q, n) => { const a = pts[n], m = (a[1] + q[1]) / 2; return `${s}C${a[0]} ${m} ${q[0]} ${m} ${q[0]} ${q[1]}`; }, `M${pts[0]}`);
    };
    palco(`<svg class="novelo" viewBox="0 0 300 226" fill="none" stroke="#000" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${cor.map((_, k) => `<path d="${linha(k)}"/>`).join('')}${cor.map((f, k) => `<path d="M${X(k)} 4l22 27l-22 27l-22 -27z" fill="${f}" stroke-width="4.5"/><path d="M${X(k)} 4v54M${X(k) - 22} 31h44" stroke-width="2.5"/><circle cx="${X(k)}" cy="204" r="18" fill="#f6dfae" stroke-width="4.5"/><text x="${X(k)}" y="213" text-anchor="middle" fill="#000" stroke="none" font-size="26">${k + 1}</text>`).join('')}</svg>`);
  }
  if (p.tipo === 'setas') {
    const alvos = p.a.map(x => x.slice(1));
    palco(`<div class="setas" style="--c:${p.grade[0].length}">${p.grade.map((l, y) => [...l].map((x, k) => `<span class="${y + k ? '' : 'ini'}">${/\d/.test(x) ? desenho(alvos[x - 1]) : seta(x)}${y + k ? '' : `<em>${desenho('cachorro')}</em>`}</span>`).join('')).join('')}</div>`);
  }
  if (p.tipo === 'luzes') {
    $('rs').hidden = true;
    const c = palco('<div class="luzes"></div>').firstChild, on = Array(9).fill(true);
    const vira = k => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const x = k % 3 + a, y = Math.floor(k / 3) + b; if (x >= 0 && x < 3 && y >= 0 && y < 3) on[y * 3 + x] = !on[y * 3 + x]; });
    p.toques.forEach(vira);
    const pinta = () => [...c.children].forEach((b, k) => b.classList.toggle('acesa', on[k]));
    on.forEach((_, k) => { const b = botao('', () => { vira(k); pinta(); somTec(); if (on.every(Boolean)) certo(); }); b.setAttribute('aria-label', T`Janela`); c.append(b); });
    pinta();
  }
  if (p.tipo === 'cacapalavra') {
    $('rs').hidden = true;
    const C = 8, w = p.palavra, D8 = [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1]];
    let g, pontas;
    const acha = () => { const r = []; for (let k = 0; k < C * C; k++) for (const [a, b] of D8) { const cel = [...w].map((_, n) => [k % C + a * n, Math.floor(k / C) + b * n]); if (cel.every(([x, y], n) => x >= 0 && y >= 0 && x < C && y < C && g[y * C + x] === w[n])) r.push([k, cel[w.length - 1][1] * C + cel[w.length - 1][0]]); } return r; };
    do { // sorteia até a palavra aparecer uma única vez
      g = [...Array(C * C)].map(() => w[Math.floor(Math.random() * w.length)]);
      for (let n = 0; n < 200 && acha().length; n++) acha().forEach(([k]) => g[k] = w[Math.floor(Math.random() * w.length)]);
      const [a, b] = D8[Math.floor(Math.random() * 4)], x = a < 0 ? w.length - 1 + Math.floor(Math.random() * (C - w.length + 1)) : Math.floor(Math.random() * (a ? C - w.length + 1 : C)), y = Math.floor(Math.random() * (b ? C - w.length + 1 : C));
      [...w].forEach((l, n) => g[(y + b * n) * C + x + a * n] = l);
      pontas = acha();
    } while (pontas.length !== 1);
    const c = palco('<div class="letreiro"></div>').firstChild;
    g.forEach((l, k) => {
      const b = botao(l, () => {
        if (b.classList.contains('pega')) return;
        if (!pontas[0].includes(k)) return errado(null, p.z[0]);
        b.classList.add('pega'); somTec();
        if (++passo === 2) certo(); else $('fala').textContent = T`Agora a última letra!`;
      });
      if (pontas[0].includes(k)) b.dataset.alvo = '1';
      c.append(b);
    });
  }
  if (p.tipo === 'tesouro') {
    $('rs').hidden = true;
    const deco = { '1,1': 'casa', '3,0': 'flor', '3,4': 'casa', '4,2': 'lixeira', '0,3': 'poste', '4,4': 'padaria', '2,2': 'flor' };
    const c = palco(`${p.bussola ? '<svg class="bussola" viewBox="0 0 90 90" fill="none" stroke="#000" stroke-width="4" stroke-linejoin="round"><circle cx="45" cy="47" r="30" fill="#fff"/><path d="M45 26L53 47H37Z" fill="#e3342f"/><path d="M45 68L53 47H37Z" fill="#fff"/><text x="45" y="15" text-anchor="middle" fill="#000" stroke="none" font-size="19">N</text></svg>' : ''}<div class="mapa pergaminho"></div>`).querySelector('.mapa');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const aqui = y === p.ini[0] && x === p.ini[1], fim = y === p.fim[0] && x === p.fim[1];
      const b = botao(aqui ? desenho('cachorro') : deco[y + ',' + x] && !fim ? desenho(deco[y + ',' + x]) : '', () => {
        if (aqui) return;
        b.innerHTML = fim ? desenho('osso') : '<b class="x">X</b>';
        fim ? certo() : errado(null, p.z[0]);
      });
      b.setAttribute('aria-label', `${x + 1}, ${y + 1}`); if (fim) b.dataset.alvo = '1';
      c.append(b);
    }
  }
  if (p.tipo === 'senha') {
    $('rs').hidden = true;
    const c = $('palco'); if (!p.painel) c.innerHTML = '';
    c.insertAdjacentHTML('beforeend', '<div class="cofre"><div class="visor"></div><div class="numeros"></div></div>');
    let s = ''; const v = c.querySelector('.visor'), poeS = () => v.textContent = s.padEnd(p.senha.length, '_').split('').join(' ');
    poeS();
    for (const n of '1234567890') c.querySelector('.numeros').append(botao(n, () => { s += n; poeS(); somTec(); if (s.length === p.senha.length) s === p.senha ? certo() : errado(null, p.z[0]); }));
  }
  if (p.tipo === 'percurso') { // toque ou arraste; voltar uma casa também vale
    $('rs').hidden = true;
    const L = p.grade[0].length, tudo = p.grade.join(''), total = [...tudo].filter(x => x !== '#').length;
    const c = palco(`<div class="andada" style="--c:${L}">${[...tudo].map((x, k) => `<span data-k="${k}">${x === '#' ? desenho('casa') : x === 'S' ? desenho('cachorro') : ''}</span>`).join('')}</div>`).firstChild, cel = [...c.children];
    let trilha = [tudo.indexOf('S')];
    const pintaT = () => { cel.forEach((e, k) => { e.classList.toggle('pisou', trilha.includes(k)); e.classList.toggle('ponta', trilha.at(-1) === k); }); $('fala').textContent = T`Faltam ${total - trilha.length} quadrados.`; };
    const pisa = e => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-k]'); if (preso || !el || !c.contains(el)) return;
      const k = +el.dataset.k, u = trilha.at(-1);
      if (k === trilha.at(-2)) { trilha.pop(); return pintaT(); }
      const viz = Math.abs(k % L - u % L) + Math.abs(Math.floor(k / L) - Math.floor(u / L)) === 1;
      if (!viz || tudo[k] === '#' || trilha.includes(k)) return;
      trilha.push(k); toca([[300 + trilha.length * 25, 320 + trilha.length * 25, .05]]); pintaT();
      if (trilha.length === total) certo();
    };
    let baixo = false;
    c.onpointerdown = e => { e.preventDefault(); baixo = true; pisa(e); }; c.onpointermove = e => { if (baixo) pisa(e); };
    c.onpointerup = c.onpointercancel = () => baixo = false;
    $('palco').append(botao(T`Recomeçar`, () => { trilha = [trilha[0]]; pintaT(); }, 'placa')); pintaT();
  }
  if (p.tipo === 'jarras') {
    $('rs').hidden = true;
    const n = [0, 0], c = palco(`<div class="baldes">${p.jarras.map((m, k) => `<div><div class="jarra" style="--m:${m}"><i></i><b></b></div><div class="acoes"></div></div>`).join('')}</div>`), js = [...c.querySelectorAll('.jarra')];
    const poeJ = () => { js.forEach((e, k) => { e.firstChild.style.height = n[k] / p.jarras[k] * 100 + '%'; e.lastChild.textContent = `${n[k]} / ${p.jarras[k]}`; }); if (n.includes(p.alvo)) certo(); };
    [0, 1].forEach(k => c.querySelectorAll('.acoes')[k].append(
      botao(T`Encher`, () => { n[k] = p.jarras[k]; somTec(); poeJ(); }, 'placa'),
      botao(T`Passar`, () => { const o = 1 - k, q = Math.min(n[k], p.jarras[o] - n[o]); n[k] -= q; n[o] += q; somTec(); poeJ(); }, 'placa'),
      botao(T`Esvaziar`, () => { n[k] = 0; somTec(); poeJ(); }, 'placa')));
    poeJ();
  }
  if (p.tipo === 'palitos') { // números de 7 palitos; a conta é conferida de verdade
    $('rs').hidden = true;
    const seg = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'].map(x => [...x].sort().join('')), pos = { a: [10, 6, 0], b: [84, 10, 1], c: [84, 54, 1], d: [10, 94, 0], e: [1, 54, 1], f: [1, 10, 1], g: [10, 50, 0] };
    const partes = [...p.conta].map(x => /\d/.test(x) ? seg[x].split('') : x);
    const c = palco('<div class="palitos"></div>').firstChild;
    partes.forEach((q, n) => {
      if (typeof q === 'string') { c.insertAdjacentHTML('beforeend', `<span>${q === '-' ? '−' : q}</span>`); return; }
      const dg = document.createElement('div'); if (p.conta[n] === '1') dg.className = 'um';
      q.forEach(s => {
        const [x, y, pe] = pos[s], b = botao('', () => {
          b.classList.add('caiu');
          const d = seg.indexOf(q.filter(z => z !== s).join('')), txt = partes.map((r, m) => typeof r === 'string' ? r : m === n ? d : seg.indexOf(r.join(''))).join('');
          const m = txt.match(/^(\d)([+-])(\d)=(\d)$/);
          m && (m[2] === '+' ? +m[1] + +m[3] : m[1] - m[3]) === +m[4] ? certo() : errado(null, p.z[0]);
        }, pe ? 'pe' : '');
        b.style.left = x + '%'; b.style.top = y + '%'; b.setAttribute('aria-label', T`Palito`); b.dataset.s = n + s; dg.append(b);
      });
      c.append(dg);
    });
  }
  if (p.tipo === 'travessia') {
    $('rs').hidden = true;
    const itens = ['gato', 'galinha', 'pao'], lado = [0, 0, 0]; let barco = 0, leva = -1;
    const c = palco('<div class="rio"><div class="margem"></div><div class="agua"></div><div class="margem"></div></div>').firstChild;
    const poeR = () => {
      const [e, agua, d] = c.children; [e, agua, d].forEach(x => x.replaceChildren());
      itens.forEach((x, k) => { const b = botao(desenho(x), () => { if (lado[k] !== barco) return; leva = leva === k ? -1 : k; somTec(); poeR(); }); b.dataset.item = x; b.setAttribute('aria-label', x); if (leva === k) b.classList.add('pega'); (lado[k] ? d : e).append(b); });
      agua.innerHTML = `<span class="barca ${barco ? 'la' : ''}">${desenho('barco')}</span>`;
    };
    $('palco').append(botao(T`Atravessar`, () => {
      if (leva >= 0) lado[leva] = 1 - lado[leva];
      barco = 1 - barco; leva = -1; poeR(); toca([[200, 320, .2]]);
      if (lado.every(x => x === 1)) return certo();
      if (lado[1] !== barco) { if (lado[0] === lado[1]) return errado(null, p.z[0]); if (lado[2] === lado[1]) return errado(null, p.z[1]); }
    }, 'placa vai'));
    $('fala').textContent = T`Toque em quem vai no barco.`; poeR();
  }
  if (p.tipo === 'rota') {
    const c = palco(`<div class="mapa curto">${p.mapa.map(l => [...l].map(x => `<span>${x === '#' ? desenho('casa') : x === 'B' ? desenho('balde') : x === 'P' ? desenho('padaria') : ''}</span>`).join('')).join('')}<b class="eu">${desenho('cachorro')}</b></div><div class="fila"><span></span></div>`), fila = c.querySelector('.fila'), eu = c.querySelector('.eu'), rota = [];
    let indo = false; const poeF = () => fila.firstChild.innerHTML = rota.map(k => seta('^v<>'[k])).join('') || '…';
    regra = k => { if (indo) return true; if (rota.length >= p.max) $('fala').textContent = T`Rota cheia!`; else { rota.push(k); somTec(); poeF(); } return true; };
    fila.append(botao(T`Apagar`, () => { if (!indo) { rota.pop(); poeF(); } }, 'placa'), botao(T`VAI!`, () => {
      if (indo) return;
      if (!rota.length) { $('fala').textContent = T`Rota vazia!`; return; }
      indo = true; let x = 0, y = 0, n = 0;
      cada(() => {
        if (preso) return;
        if (n === rota.length) return errado(null, p.z[0]);
        const k = rota[n++]; x += [0, 0, -1, 1][k]; y += [-1, 1, 0, 0][k];
        const q = p.mapa[y]?.[x];
        if (!q || q === '#') return errado(null, p.z[0]);
        eu.style.transform = `translate(${x * 100}%,${y * 100}%)`; somTec();
        if (q === 'B') return errado(null, p.z[1]);
        if (q === 'P') certo();
      }, 320);
    }, 'placa vai'));
    poeF();
  }
  if (p.tipo === 'janelas') { // o gato aparece nas janelas; a vovó atrapalha
    $('rs').hidden = true;
    const c = palco(`<div class="janelas">${'<button></button>'.repeat(9)}</div>`).firstChild, js = [...c.children];
    let onde = -1, vez = 0;
    const limpaJ = () => js.forEach(b => { b.textContent = ''; delete b.dataset.quem; });
    const muda = () => {
      if (preso) return;
      limpaJ(); let n; do n = Math.floor(Math.random() * 9); while (n === onde);
      const quem = ++vez % 3 === 0 && vez > 2 ? 'vovo' : 'gato';
      onde = n; js[n].innerHTML = desenho(quem); js[n].dataset.quem = quem;
    };
    js.forEach(b => b.onpointerdown = e => {
      e.preventDefault();
      if (preso || !b.dataset.quem) return;
      if (b.dataset.quem === 'vovo') return errado(null, p.z[0]);
      limpaJ(); somTec(); $('fala').textContent = T`Na janela: ${++passo} de ${p.alvo}`;
      if (passo === p.alvo) certo();
    });
    muda(); cada(muda, p.pressa ? 780 : 1150);
  }
  if (p.tipo === 'mapa') { // C = caramelo, P = padaria, B = banho, # = casa; os botões são as direções
    const c = palco(`<div class="mapa">${p.mapa.map((l, y) => [...l].map((x, k) => `<span data-p="${y},${k}">${x === '#' ? desenho('casa') : x === 'B' ? `<i class="banho">${desenho('balde')}</i>` : x === 'P' ? desenho('padaria') : ''}</span>`).join('')).join('')}<b class="eu">${desenho('cachorro')}</b></div>`).firstChild, eu = c.querySelector('.eu');
    let x = 0, y = 0, livre = !p.some;
    if (p.some) depois(() => { livre = true; c.classList.add('sumiu'); $('fala').textContent = T`Os banhos sumiram!`; somTec(); }, 4000);
    regra = k => {
      if (!livre) { $('fala').textContent = T`Decorando…`; return true; }
      const nx = x + [0, 0, -1, 1][k], ny = y + [-1, 1, 0, 0][k], q = p.mapa[ny]?.[nx];
      if (!q) { $('fala').textContent = T`Fim da rua!`; return true; }
      if (q === '#') { $('fala').textContent = T`Aí tem uma casa!`; return true; }
      x = nx; y = ny; eu.style.transform = `translate(${x * 100}%,${y * 100}%)`; somTec(); $('fala').textContent = '';
      if (q === 'B') { c.classList.remove('sumiu'); errado(null, p.z[0]); }
      if (q === 'P') certo();
      return true;
    };
  }
  if (p.tipo === 'pipa') {
    $('rs').hidden = true;
    const c = palco(`<div class="campo ceu"><svg class="fios2" viewBox="0 0 100 20" preserveAspectRatio="none" fill="none" stroke="#000"><path d="M0 4Q50 14 100 4M0 12Q50 22 100 12" vector-effect="non-scaling-stroke" stroke-width="4"/></svg><b class="conta">${p.dura}</b><span class="voa">${desenho('pipa')}</span></div>`).firstChild, k = c.querySelector('.voa'), conta = c.querySelector('.conta');
    const A = () => c.clientHeight - k.offsetHeight, X = () => (c.clientWidth - k.offsetWidth) / 2, topo = () => c.clientHeight * .17;
    let y = A() * .55, vy = 0, solta = false, antes = 0, ini = 0;
    const poeP = () => { k.style.transform = `translate(${X()}px,${y}px) rotate(${Math.max(-20, Math.min(20, vy / 14))}deg)`; };
    poeP(); $('fala').textContent = T`Toque para a pipa subir!`;
    c.onpointerdown = e => {
      if (preso) return;
      e.preventDefault();
      if (!solta) { solta = true; antes = ini = performance.now(); $('fala').textContent = ''; }
      vy = -190; somTec();
    };
    cada(() => {
      if (preso || !solta) return;
      const t = performance.now(), d = Math.min(.05, (t - antes) / 1000); antes = t;
      vy += 520 * d; y += vy * d; c.dataset.y = (y / A()).toFixed(2); poeP();
      conta.textContent = Math.max(0, Math.ceil(p.dura - (t - ini) / 1000));
      if (y < topo()) return errado(null, p.z[1]);
      if (y > A()) return errado(null, p.z[0]);
      if (t - ini > p.dura * 1000) certo();
    }, 16);
  }
  if (p.tipo === 'conta') { // mostra uma frase por vez e só depois pergunta
    $('rs').hidden = true;
    p.linhas.forEach((l, n) => depois(() => { $('q').textContent = l; somTec(); }, 1700 + n * p.ms));
    depois(() => { $('q').textContent = p.q2; $('rs').hidden = false; somTec(); }, 1700 + p.linhas.length * p.ms);
  }
  if (p.tipo === 'moedas') {
    $('rs').hidden = true;
    const txt = v => (v / 100).toFixed(2).replace('.', T`,`);
    const c = palco(`<div class="visor">${txt(0)}</div><div class="moedas"></div>`);
    p.moedas.forEach(v => {
      const b = document.createElement('button');
      b.textContent = txt(v); b.dataset.v = v;
      b.onclick = () => {
        if (preso) return;
        passo += v; somTec(); c.querySelector('.visor').textContent = txt(passo);
        if (passo === p.valor) certo(); else if (passo > p.valor) errado(null, p.z[0]);
      };
      c.querySelector('.moedas').append(b);
    });
  }
  /* ===== Futebol: novidades da edição 3 ===== */
  if (p.tipo === 'embaixa') {
    $('rs').hidden = true;
    const c = palco(`<div class="campo"><b class="conta">0</b><button aria-label="${T`Bola`}">${desenho('bola')}</button></div>`).firstChild, b = c.querySelector('button'), conta = c.querySelector('.conta');
    const G = p.pressa ? 1000 : 720, V = p.pressa ? 500 : 460, L = () => c.clientWidth - b.offsetWidth, A = () => c.clientHeight - b.offsetHeight;
    let x = L() / 2, y = A() * .55, vx = 0, vy = 0, solta = false, giro = 0, antes = 0;
    const poeBola = () => { b.style.transform = `translate(${x}px,${y}px) rotate(${giro}deg)`; };
    poeBola(); $('fala').textContent = T`Toque na bola para começar!`;
    b.onpointerdown = e => {
      if (preso || solta && vy < -V * .6) return; // um toque por subida
      e.preventDefault();
      if (!solta) { solta = true; antes = performance.now(); $('fala').textContent = ''; }
      vy = -V; vx = (Math.random() - .5) * (p.pressa ? 260 : 170); somTec();
      conta.textContent = ++passo;
      if (passo === p.alvo) certo();
    };
    cada(() => {
      if (preso || !solta) return;
      const d = Math.min(.05, (performance.now() - antes) / 1000); antes = performance.now();
      vy += G * d; x += vx * d; y += vy * d; giro += vx * d * 1.5;
      if (x < 0 || x > L()) { vx = -vx; x = Math.max(0, Math.min(L(), x)); }
      if (y < 0) { y = 0; vy = Math.abs(vy) * .4; }
      c.dataset.cai = vy > 0 ? '1' : '';
      if (y >= A()) { y = A(); poeBola(); return errado(null, p.z[0]); }
      poeBola();
    }, 16);
  }
  if (p.tipo === 'mira') {
    const c = palco(`<div class="falta">${[0, 1, 2, 3, 4].map(n => n === 3 ? '<span></span>' : desenho('boneco')).join('')}<i>${desenho('bola')}</i></div>`).firstChild, bola = c.querySelector('i');
    const t0 = performance.now(), pos = () => .5 + .5 * Math.sin((performance.now() - t0) / 620 - 1.5); // 0 = esquerda, 1 = direita
    const livre = () => pos() > .64 && pos() < .87; // o buraco vai de 60% a 80%; a bola ocupa 20%
    cada(() => { if (preso) return; bola.style.left = pos() * 80 + '%'; c.dataset.livre = livre() ? '1' : ''; }, 16);
    regra = (k, b) => {
      if (k !== p.c) return false;
      const ok = livre(); bola.classList.add('chute');
      if (ok) { $('q').textContent = T`GOOOOL!`; certo(b); } else errado(b, p.z[0]);
      return true;
    };
  }
  if (p.tipo === 'album') {
    $('rs').hidden = true;
    const c = palco('<div class="album"></div>').firstChild;
    let aberta = null, espera = false, erros = 0, feitos = 0;
    mistura([...p.pares, ...p.pares]).forEach(n => {
      const b = document.createElement('button');
      const fecha = () => { b.textContent = '?'; b.classList.remove('vista'); b.setAttribute('aria-label', T`Figurinha virada`); };
      fecha(); b.dataset.fig = n;
      b.onclick = () => {
        if (preso || espera || b.classList.contains('vista')) return;
        b.innerHTML = desenho(n); b.classList.add('vista'); b.removeAttribute('aria-label'); somTec();
        if (!aberta) { aberta = { n, fecha }; return; }
        const a = aberta; aberta = null;
        if (a.n === n) { if (++feitos === p.pares.length) certo(); return; }
        $('fala').textContent = T`Erros: ${++erros} de ${p.erros}`;
        if (erros > p.erros) return errado(null, p.z[0]);
        espera = true; depois(() => { a.fecha(); fecha(); espera = false; }, 800);
      };
      c.append(b);
    });
  }
  if (p.tipo === 'zoom' || p.tipo === 'sombra') {
    const c = $('palco').firstChild; c.classList.add(p.tipo);
    regra = () => { c.classList.remove(p.tipo); return false; }; // mostra o desenho inteiro na hora da resposta
  }
  if (p.tipo === 'apaga') {
    $('rs').hidden = true; $('fala').textContent = T`Decorando…`;
    depois(() => { $('q').textContent = p.q2; $('fala').textContent = ''; $('rs').hidden = false; somTec(); }, 4500);
  }
  if (p.tipo === 'atras') {
    alvo.style.visibility = 'hidden';
    const d = $('dogq');
    d.onclick = () => { if (preso) return; d.classList.add('saiu'); alvo.style.visibility = ''; $('fala').textContent = T`Tá bom, eu devolvo.`; somTec(); };
  }
  if (p.tipo === 'rachada') {
    palco('<svg class="racha" viewBox="0 0 400 800" preserveAspectRatio="none" aria-hidden="true"><path d="M230 330L170 250L190 170L110 90L90 0M230 330L300 240L290 150L350 60L340 0M230 330L320 350L360 320L400 340M230 330L250 450L210 540L260 660L230 800M230 330L130 380L80 350L0 400M170 250L240 215L300 240L320 350L250 450L130 380Z M190 170L290 150M80 350L110 210L190 170M210 540L100 520L80 350M360 320L340 480L250 450"/></svg>');
    toca([[900, 200, .12], [1400, 300, .1], [700, 90, .2]], 'square');
    regra = (k, b) => { if (k !== p.c) return false; $('palco').innerHTML = `<div class="fita">${T`FITA ADESIVA`}</div>`; $('q').textContent = T`Novinha em folha!`; certo(b); return true; };
  }
  if (p.tipo === 'chamada') { $('palco').firstChild.classList.add('treme'); cada(() => { if (!preso) toca([[880, 880, .1], [1100, 1100, .1], [880, 880, .1]]); }, 1100); }
}

function responde(k, b) {
  if (preso) return;
  const p = PERGUNTAS[mem.run.i];
  if (regra && regra(k, b)) return;
  if (b.dataset.fugiu === '1' && $('fala').textContent !== T`Tá bom, cansei.`) return;
  if (b.dataset.fugiu === '1') { b.dataset.fugiu = 'parou'; return; } // o toque que cansou o botão ainda não vale
  if (p.tipo === 'ordem' && k === p.ordem[passo]) {
    b.classList.add('feito'); somTec();
    if (++passo === p.ordem.length) certo(b); else b.disabled = true;
    return;
  }
  if (p.tipo === 'cinco' && k === p.c) {
    if (++passo === 5) return certo(b);
    b.textContent = ['', 'Um!', 'Dois!', 'Três, faz cócegas!', 'Quatro…'][passo]; somTec();
    return;
  }
  if (k === p.c) certo(b); else errado(b, p.z[k]);
}

function certo(b) {
  if (preso) return;
  preso = true; limpa(); somCerto();
  $('jogo').classList.remove('escuro');
  if (b && b.closest('#rs')) b.classList.add('ok');
  const r = mem.run, pista = PERGUNTAS[r.i].pista;
  $('fala').textContent = pista ? T`Nova pista: ${pista}` : ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)];
  r.i++;
  mem.rec[r.modo] = Math.max(mem.rec[r.modo], r.i);
  const acabou = r.i === TOTAL;
  if (acabou) mem.run = null;
  salva();
  depois(() => acabou ? final(r.modo, TOTAL) : mostra(), 750);
}

function errado(b, zoeira) {
  if (preso) return;
  preso = true; limpa(); somErro();
  $('jogo').classList.remove('escuro');
  const r = mem.run;
  const morreu = r.modo === 'classico' || --r.vidas === 0;
  if (b) { b.classList.add('nao'); b.textContent = [T`Errou!`, T`Eu não!`, T`Ha, ha!`, T`Caiu!`][r.i % 4]; }
  $('fala').textContent = zoeira;
  if (morreu) mem.run = null;
  salva();
  if (morreu) return depois(() => final(r.modo, r.i, zoeira), 900);
  mostraVidas();
  depois(mostra, 2200); // tempo de ler a piada e tentar de novo
}

/* ---------- Final: o Rodrigo vira amigo. Só para quem acerta as 50 ---------- */
const papel = () => [...Array(46)].map((_, i) => `<i class="papel" style="left:${(i * 37) % 100}%;background:${['#ffd21f', '#0b9a48', '#2563c9', '#e3342f', '#d98c3b'][i % 5]};animation-delay:${(i * 7 % 26) / 10}s;animation-duration:${2.2 + (i % 5) * .35}s"></i>`).join('');
function festa(fim) {
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; // sem tremores para quem pede menos movimento
  const f = $('festa'), relogio = [], quando = (g, s) => relogio.push(setTimeout(g, s * 1000));
  const acaba = () => { relogio.forEach(clearTimeout); f.hidden = true; f.innerHTML = ''; fim(); };
  f.innerHTML = `<div class="cena bairro"><b class="legenda"></b><span class="c1">${desenho('casa')}</span><span class="c2">${desenho('casa')}</span><i class="muro"></i>
    <span class="lata">${desenho('lixeira')}</span><div class="mau"><div class="normal">${desenho('gato')}</div><div class="ko">${desenho('gatotriste')}</div></div>
    <span class="grelha">${desenho('churrasqueira')}</span><div class="zag">${desenho('rodrigofeliz')}</div>
    <div class="cao"><img src="caramelo.png" alt=""><svg class="brava" viewBox="0 0 486 358" fill="none" stroke="#000" stroke-width="20" stroke-linecap="round"><path d="M140 38L232 80M362 38L270 80"/></svg></div>
    <span class="roubo">${desenho('linguica')}</span><span class="bol">${desenho('bola')}</span><span class="pow">${desenho('pow')}</span><span class="amor">${desenho('coracao')}</span>
    <b class="balao"></b><b class="gool">${T`AMIGOS!`}</b></div>
    <button class="b" id="pular">${T`Pular`}</button>`;
  f.hidden = false; $('pular').onclick = acaba;
  const e = c => f.querySelector('.' + c), L = e('cena').clientWidth, fora = .55 + (innerWidth - L) / 2 / L; // fora = distância até sair da tela
  // anima(quem, quadros [x, y, resto] em fração da largura, início e duração em segundos)
  const anima = (c, quadros, ini, dur, mais = {}) => e(c).animate(quadros.map(q => Array.isArray(q) ? { transform: `translate(${q[0] * L}px,${q[1] * L}px) ${q[2] || ''}`, ...q[3] } : q), { delay: ini * 1000, duration: dur * 1000, fill: 'forwards', easing: 'linear', ...mais });
  const diz = (s, txt) => quando(() => { e('legenda').textContent = txt; e('legenda').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 250); }, s);
  const fala = (s, txt, ate) => { quando(() => { e('balao').textContent = txt; e('balao').style.opacity = 1; }, s); quando(() => { e('balao').style.opacity = 0; }, ate); };
  const some = [{ opacity: 1 }, { opacity: 0 }], surge = [{ opacity: 0 }, { opacity: 1 }];

  const lado = (c, s) => quando(() => { e('balao').className = 'balao ' + c; }, s);
  // 1. Churrasco, e todo mundo feliz
  diz(0, T`Dia de churrasco no bairro!`);
  anima('cao', [[0, 0], [0, -.05], [0, 0]], .2, .4, { iterations: 5 });
  // 2. Dom Bigode rouba a linguiça e volta para o muro
  diz(2.4, T`Dom Bigode roubou a linguiça!`);
  anima('mau', [[0, 0], [-.12, -.16, 'rotate(-12deg)'], [-.29, .2, 'rotate(8deg)'], [-.12, -.16, 'rotate(-12deg)'], [0, 0]], 2.4, 1.3);
  anima('roubo', [[0, 0], [.17, -.36], [.29, -.2]], 3.05, .65);
  quando(() => toca([[500, 900, .15], [900, 600, .2]], 'square'), 3);
  lado('dir', 3.8); fala(3.9, T`Miau, perdedores!`, 6);
  // 3. O caramelo pula e não alcança
  diz(4.9, T`O caramelo não alcança…`);
  anima('brava', surge, 4.7, .15);
  anima('cao', [[0, 0], [.13, -.17, 'rotate(8deg)'], [0, 0]], 5, .7, { iterations: 3 });
  [5, 5.7, 6.4].forEach(s => quando(somTec, s));
  // 4. O Rodrigo chega, e veio em paz
  anima('zag', [[-fora - .1, 0], [0, 0]], 7.2, .8, { easing: 'ease-out' });
  anima('bol', [[-fora - .1, 0], [0, 0, 'rotate(500deg)']], 7.2, .8, { easing: 'ease-out' });
  diz(7.3, T`O RODRIGO?!`);
  lado('esq', 8); fala(8.2, T`Calma! Vim ajudar.`, 10.2);
  anima('brava', some, 9.6, .3);
  // 5. Que chute!
  anima('zag', [[0, 0], [-.05, 0, 'rotate(-10deg)'], [.05, 0, 'rotate(12deg)'], [0, 0]], 10.3, .7);
  anima('bol', [[0, 0], [.25, -.42, 'rotate(500deg)'], [.55, -.4, 'rotate(900deg)']], 10.7, .45);
  anima('pow', [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.15) rotate(8deg)' }, { opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.1)' }], 11.1, .7);
  if (!calmo) anima('cena', [[0, 0], [.02, .01], [-.02, -.01], [.01, 0], [0, 0]], 11.12, .3);
  quando(() => { e('legenda').textContent = ''; toca([[200, 40, .25]], 'square'); }, 11.1);
  anima('normal', some, 11.12, .01); anima('ko', surge, 11.12, .01);
  // o gato cai sentado na lixeira e a linguiça volta para o caramelo
  anima('mau', [[0, 0], [.02, -.14, 'rotate(120deg)'], [-.01, .13, 'rotate(360deg)']], 11.2, .8);
  anima('bol', [[.55, -.4], [.35, -.1, 'rotate(-300deg)'], [.1, 0, 'rotate(-600deg)']], 11.2, .9);
  anima('roubo', [[.29, -.2], [.1, -.5, 'rotate(-160deg)'], [-.06, -.03, 'rotate(-360deg)']], 11.2, 1);
  diz(12.2, T`Que chute!`); lado('gat', 12.2); fala(12.4, T`Miau…`, 14);
  // 6. Amigos
  anima('zag', [[0, 0], [0, -.09], [0, 0]], 13, .45, { iterations: 9 });
  anima('cao', [[0, 0], [0, -.07], [0, 0]], 13.2, .45, { iterations: 9 });
  anima('roubo', [[-.06, -.03], [-.06, -.1], [-.06, -.03]], 13.2, .45, { iterations: 9 });
  anima('amor', [{ opacity: 1, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.2)' }, { opacity: 1, transform: 'scale(1)' }], 14, .5);
  quando(() => { e('legenda').textContent = ''; f.insertAdjacentHTML('beforeend', papel()); toca([[523, 523, .1], [659, 659, .1], [784, 784, .3]]); }, 14.2);
  anima('gool', [{ opacity: 1, transform: 'scale(.1) rotate(-20deg)' }, { opacity: 1, transform: 'scale(1.15) rotate(5deg)' }, { opacity: 1, transform: 'rotate(-4deg)' }], 14.2, .5);
  quando(acaba, 17);
}

function final(modo, acertos, zoeira) {
  tela('fimjogo');
  const venceu = acertos === TOTAL;
  $('ft').textContent = venceu ? T`Você zerou!` : T`Errou!`;
  $('zoa').textContent = venceu ? T`Você salvou o churrasco. E o Rodrigo agora é seu amigo!` : zoeira;
  $('placar').textContent = T`${NOMES[modo]}: ${acertos} de ${TOTAL} certas. Recorde: ${mem.rec[modo]}.`;
  $('titulo').textContent = TITULOS.filter(t => acertos >= t[0]).pop()[1];
  $('denovo').textContent = venceu ? T`Jogar de novo` : T`Voltar à pergunta 1`;
  $('denovo').onclick = () => comeca(modo);
  $('defesta').hidden = !venceu;
  $('defesta').onclick = () => festa(() => {});
  $('fimjogo').classList.toggle('venceu', venceu);
  $('vitoria').innerHTML = venceu ? `${papel()}<div class="podio"><span class="tac">${desenho('coracao')}</span><img src="caramelo.png" alt=""><span class="lin">${desenho('linguica')}</span><span class="tri">${desenho('rodrigofeliz')}</span><span class="viz v1">${desenho('vovo')}</span><span class="viz v2">${desenho('padeiro')}</span></div>` : '';
  if (venceu) festa(() => toca([[523, 523, .14], [523, 523, .14], [784, 784, .28], [659, 659, .14], [784, 784, .14], [1046, 1046, .5]]));
}

/* ---------- Troca de idioma ---------- */
const PT = { perguntas: [...PERGUNTAS], titulos: TITULOS.map(t => [...t]), elogios: [...ELOGIOS] };
const fixos = []; // textos do index.html: [onde, original, como trocar]
{
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const x = w.currentNode, s = x.data.trim(); if (s && x.parentNode.tagName !== 'SCRIPT') fixos.push([s, v => x.data = x.data.replace(x.data.trim(), () => v)]); }
  for (const a of ['aria-label', 'alt']) document.querySelectorAll(`[${a}]`).forEach(e => e.getAttribute(a) && fixos.push([e.getAttribute(a), v => e.setAttribute(a, v)]));
}
function traduz() {
  const en = ingles();
  PERGUNTAS.splice(0, TOTAL, ...PT.perguntas.map((p, i) => en ? { ...p, ...EN.perguntas[i] } : p));
  TITULOS.forEach((t, i) => t[1] = en ? EN.titulos[i] : PT.titulos[i][1]);
  ELOGIOS.splice(0, ELOGIOS.length, ...(en ? EN.elogios : PT.elogios));
  fixos.forEach(([s, poe]) => poe(en && EN.textos[s] || s));
  document.documentElement.lang = en ? 'en' : 'pt-BR';
  $('idioma').textContent = en ? 'Português' : 'English';
  $('idioma').lang = en ? 'pt-BR' : 'en';
}
traduz();
$('idioma').onclick = () => { mem.idioma = ingles() ? 'pt' : 'en'; salva(); traduz(); mostraSom(); tela('menu'); };

/* ---------- Botões fixos ---------- */
$('ed').textContent = EDICAO.numero;
$('enfeites').innerHTML = artes('casa pipa gato onibus');
document.documentElement.style.setProperty('--cor', EDICAO.cor);
let trollou = false; // a primeira trollagem é no próprio menu
$('jogar').onclick = () => { if (trollou) { $('jogar').textContent = T`Começar`; return tela('modos'); } trollou = true; $('jogar').textContent = T`De novo!`; somTec(); };
$('bcomo').onclick = () => tela('como');
$('bcred').onclick = () => tela('creditos');
$('classico').onclick = () => comeca('classico');
$('tranquilo').onclick = () => comeca('tranquilo');
$('continuar').onclick = () => { mostra(); if (saiu === mem.run.i) { saiu = -1; certo(); } };
$('pmenu').onclick = () => tela('menu');
let saiu = -1; // pergunta que só passa saindo e voltando
$('sair').onclick = () => { if (!preso && tipoAtual() === 'sair') saiu = mem.run.i; tela('menu'); };
document.querySelectorAll('.volta').forEach(b => b.onclick = () => tela('menu'));
const tipoAtual = () => mem.run && PERGUNTAS[mem.run.i].tipo;
$('num').onclick = () => { if (!preso && tipoAtual() === 'numero') certo(); };
$('barra').onclick = () => { if (!preso && tipoAtual() === 'barra') certo(); };
function carinho() {
  if (preso || tipoAtual() !== 'carinho') return;
  if (++passo < 3) { $('fala').textContent = ['', 'Hmm… mais.', 'Atrás da orelha…'][passo]; somTec(); } else certo();
}
const mostraSom = () => $('som').textContent = mem.som ? T`Som: sim` : T`Som: não`;
$('som').onclick = () => {
  if (!preso && tipoAtual() === 'som') return certo(); // silêncio! não muda a preferência de som
  mem.som = !mem.som; salva(); mostraSom(); };
mostraSom();
tela('menu');

/* Funciona sem internet quando instalado pelo GitHub Pages */
if (location.hostname.endsWith('github.io') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Endereço terminado em #festa mostra só a animação, sem contar como vitória
if (location.hash === '#festa') festa(() => {});
