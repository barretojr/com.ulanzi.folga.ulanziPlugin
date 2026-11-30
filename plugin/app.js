// Plugin do Folga para o Ulanzi Deck. O Folga lê os sensores e desenha as teclas; aqui só se pede e mostra.
import fs from 'fs';
import http from 'http';
import path from 'path';
import UlanzideckApi from '../libs/node/ulanzideckApi.js';

const $UD = new UlanzideckApi();
const teclas = new Map(); // context -> { tipo, ativa, ultima, pagina, segura, posicao, item, alvo }
const API = path.join(process.env.APPDATA || '', 'Folga', 'api.json');

function pedir(metodo, caminho) {
  return new Promise((resolve) => {
    let api;
    try { api = JSON.parse(fs.readFileSync(API, 'utf8')); } catch { return resolve(null); }
    const req = http.request(
      { host: '127.0.0.1', port: api.porta, path: caminho, method: metodo, timeout: 90000, headers: { 'X-Folga': api.senha } },
      (res) => {
        let corpo = '';
        res.on('data', (c) => (corpo += c));
        res.on('end', () => {
          try { resolve(res.statusCode === 200 ? JSON.parse(corpo) : null); } catch { resolve(null); }
        });
      }
    );
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(null));
    req.end();
  });
}

// ----- Painel Folga: várias teclas iguais viram um menu que muda conforme o aperto -----
const TELAS = {
  inicio: ['cpu', 'gpu', 'ram', 'discos', 'fps', 'rede', 'limpar', 'grupo', 'painel'],
  cpu: ['cpu-temp', 'cpu-uso', 'cpu-watts', 'cpu-mhz', 'fan'],
  gpu: ['gpu-temp', 'gpu-uso', 'gpu-watts', 'gpu-mhz', 'vram'],
  ram: ['ram', 'reservada', ...Array.from({ length: 10 }, (_, i) => `app:${i + 1}`)],
  discos: ['disco:1', 'disco:2', 'disco:3', 'disco:4', 'disco:5', 'disco:6'],
};
const CAPA = { cpu: 'cpu-uso', gpu: 'gpu-temp' }; // o que a tecla de entrada mostra
// Sobrando teclas no início, entram estas leituras (apertar só abre o painel).
const EXTRAS = ['cpu-temp', 'gpu-uso', 'vram', 'cpu-watts', 'gpu-watts', 'disco-temp', 'fan', 'cpu-mhz', 'gpu-mhz'];
const VOLTA_SOZINHO = 60000;
const deck = { tela: 'inicio', pagina: 0, ultimoAperto: 0 };

/** Distribui os itens da tela atual pelas teclas do painel, na ordem de leitura. */
function arrumar() {
  const minhas = [...teclas.values()]
    .filter((t) => t.tipo === 'deck' && t.ativa && !t.fixo)
    .sort((a, b) => a.posicao[1] - b.posicao[1] || a.posicao[0] - b.posicao[0]);
  if (!minhas.length) return;
  const fixas = deck.tela === 'inicio' ? [] : ['voltar'];
  let vagas = Math.max(1, minhas.length - fixas.length);
  // No início, completa as teclas que sobrarem para nenhuma ficar vazia.
  const itens = deck.tela === 'inicio'
    ? [...TELAS.inicio, ...EXTRAS.slice(0, Math.max(0, vagas - TELAS.inicio.length))]
    : TELAS[deck.tela];
  const paginar = itens.length > vagas;
  if (paginar) vagas = Math.max(1, vagas - 1);
  if (deck.pagina * vagas >= itens.length) deck.pagina = 0;
  const lista = [...fixas, ...itens.slice(deck.pagina * vagas, (deck.pagina + 1) * vagas)];
  while (lista.length < minhas.length - (paginar ? 1 : 0)) lista.push('vazio');
  if (paginar) lista.push('mais');
  minhas.forEach((t, i) => {
    const item = lista[i] || 'vazio';
    if (t.item !== item) Object.assign(t, { item, alvo: null, ultima: '', segura: 0 });
  });
}

function irPara(tela, pagina = 0) {
  Object.assign(deck, { tela, pagina });
  for (const t of teclas.values()) if (t.tipo === 'deck' && !t.fixo) Object.assign(t, { item: null, segura: 0 });
  arrumar();
  atualizar();
}

/** Uma tecla com item escolhido se comporta como uma tecla daquele tipo. */
const efetivo = (t) => (t.tipo === 'deck' && t.fixo ? t.fixo : t.tipo);
const pedido = (t) => (efetivo(t) === 'deck' ? CAPA[t.item] || t.item : efetivo(t));

function configurar(context, param) {
  const tecla = teclas.get(context);
  if (!tecla || tecla.tipo !== 'deck' || typeof param?.fixo !== 'string' || tecla.fixo === param.fixo) return;
  Object.assign(tecla, { fixo: param.fixo, item: null, alvo: null, ultima: '', segura: 0, pagina: 0 });
  arrumar();
  atualizar();
}

let ocupado = false;
let repetir = false;
async function atualizar() {
  if (ocupado) { repetir = true; return; }
  ocupado = true;
  try {
    const imagens = new Map(); // um pedido por tipo, mesmo com teclas repetidas
    for (const [context, tecla] of teclas) {
      if (!tecla.ativa || Date.now() < tecla.segura) continue; // mostrando a resposta de um aperto
      tecla.pagina = 0; // passou o tempo: discos voltam à visão geral
      const tipo = pedido(tecla);
      if (!tipo) continue;
      if (!imagens.has(tipo)) imagens.set(tipo, await pedir('GET', `/tecla?v=${tipo}`));
      // A tela pode ter mudado, ou a tecla sido apertada, enquanto a imagem vinha.
      if (pedido(tecla) !== tipo || Date.now() < tecla.segura) continue;
      const resposta = imagens.get(tipo);
      const png = resposta?.png;
      tecla.alvo = resposta?.alvo || null;
      if (!png) {
        if (tecla.ultima !== 'fechado') $UD.setStateIcon(context, 0, 'Abra o Folga');
        tecla.ultima = 'fechado';
      } else if (tecla.ultima !== png) {
        $UD.setBaseDataIcon(context, png);
        tecla.ultima = png;
      }
    }
  } finally {
    ocupado = false;
    if (repetir) { repetir = false; setImmediate(atualizar); }
  }
}

$UD.connect('com.ulanzi.ulanzideck.folga');

$UD.onAdd((jsn) => {
  const posicao = String(jsn.key || '0_0').split('_').map(Number);
  const fixo = typeof jsn.param?.fixo === 'string' ? jsn.param.fixo : '';
  teclas.set(jsn.context, { tipo: jsn.uuid.split('.').pop(), ativa: true, ultima: '', pagina: 0, segura: 0, posicao, fixo });
  arrumar();
  atualizar();
});

// A escolha feita no inspetor chega por um destes dois eventos.
$UD.onParamFromApp((jsn) => configurar(jsn.context, jsn.param));
$UD.onParamFromPlugin((jsn) => configurar(jsn.context, jsn.param));

$UD.onSetActive((jsn) => {
  const tecla = teclas.get(jsn.context);
  if (tecla) { tecla.ativa = jsn.active !== false; tecla.ultima = ''; arrumar(); }
});

$UD.onClear((jsn) => {
  for (const item of jsn.param || []) teclas.delete(item.context);
  arrumar();
});

$UD.onRun(async (jsn) => {
  const tecla = teclas.get(jsn.context);
  if (!tecla) return;
  const mostrar = (png, segundos) => {
    $UD.setBaseDataIcon(jsn.context, png);
    tecla.ultima = png;
    tecla.segura = Date.now() + segundos * 1000;
  };
  let ok;
  const tipo = efetivo(tecla);
  if (tipo === 'deck') {
    deck.ultimoAperto = Date.now();
    const item = tecla.item;
    if (item === 'voltar') return irPara('inicio');
    if (item === 'mais') return irPara(deck.tela, deck.pagina + 1);
    if (deck.tela === 'inicio' && TELAS[item]) return irPara(item);
    if (item?.startsWith('app:')) {
      if (!tecla.alvo) return;
      // Segura já, para a atualização não trocar o app debaixo do dedo antes da confirmação.
      tecla.segura = Date.now() + 90000;
      ok = await pedir('POST', `/apertar?v=${encodeURIComponent('fechar:' + tecla.alvo)}`);
      if (ok) mostrar(ok.png, ok.segundos); else tecla.segura = 0;
    } else if (deck.tela === 'inicio' && item !== 'vazio') {
      ok = await pedir('POST', item === 'painel' || EXTRAS.includes(item) ? '/painel' : `/apertar?v=${item}`);
      if (ok?.png) mostrar(ok.png, ok.segundos);
    } else return; // nos detalhes as teclas de leitura só mostram
  } else if (tipo === 'painel') {
    ok = await pedir('POST', '/painel');
  } else if (tipo === 'discos') {
    // cada aperto mostra o disco seguinte; depois do último volta para todos
    let pagina = tecla.pagina + 1;
    ok = await pedir('GET', `/tecla?v=discos:${pagina}`);
    const geral = await pedir('GET', '/tecla?v=discos');
    if (ok && geral && ok.png === geral.png) pagina = 0;
    if (ok) { tecla.pagina = pagina; mostrar(ok.png, pagina ? 10 : 0); }
  } else {
    ok = await pedir('POST', `/apertar?v=${tipo}`);
    if (ok) mostrar(ok.png, ok.segundos);
  }
  if (!ok) $UD.toast('O Folga está fechado ou com a integração desligada.');
});

setInterval(() => {
  if (deck.tela !== 'inicio' && Date.now() - deck.ultimoAperto > VOLTA_SOZINHO) irPara('inicio');
  else atualizar();
}, 2000);
