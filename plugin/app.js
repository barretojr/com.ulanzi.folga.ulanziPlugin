// Plugin do Folga para o Ulanzi Deck. O Folga lê os sensores e desenha as teclas; aqui só se pede e mostra.
import fs from 'fs';
import http from 'http';
import path from 'path';
import UlanzideckApi from '../libs/node/ulanzideckApi.js';
import { VOLTA_SOZINHO, apertar, arrumar, novoDeck, voltar } from './menu.js';

const $UD = new UlanzideckApi();
const teclas = new Map(); // context -> { ativa, posicao, fixo, item, alvo, ultima, segura }
const deck = novoDeck();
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

let ocupado = false;
let repetir = false;
async function atualizar() {
  if (ocupado) { repetir = true; return; }
  ocupado = true;
  try {
    const imagens = new Map(); // um pedido por item, mesmo com teclas repetidas
    for (const [context, tecla] of teclas) {
      if (!tecla.ativa || !tecla.item || Date.now() < tecla.segura) continue; // mostrando a resposta de um aperto
      const item = tecla.item;
      if (!imagens.has(item)) imagens.set(item, await pedir('GET', `/tecla?v=${encodeURIComponent(item)}`));
      // A tela pode ter mudado, ou a tecla sido apertada, enquanto a imagem vinha.
      if (tecla.item !== item || Date.now() < tecla.segura) continue;
      const resposta = imagens.get(item);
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

function redesenhar() {
  arrumar(teclas, deck);
  atualizar();
}

function configurar(context, param) {
  const tecla = teclas.get(context);
  if (!tecla || typeof param?.fixo !== 'string' || tecla.fixo === param.fixo) return;
  tecla.fixo = param.fixo;
  voltar(deck);
  redesenhar();
}

$UD.connect('com.ulanzi.ulanzideck.folga');

$UD.onAdd((jsn) => {
  const posicao = String(jsn.key || '0_0').split('_').map(Number);
  const fixo = typeof jsn.param?.fixo === 'string' ? jsn.param.fixo : '';
  teclas.set(jsn.context, { ativa: true, posicao, fixo, item: null, alvo: null, ultima: '', segura: 0 });
  redesenhar();
});

// A escolha feita no inspetor chega por um destes dois eventos.
$UD.onParamFromApp((jsn) => configurar(jsn.context, jsn.param));
$UD.onParamFromPlugin((jsn) => configurar(jsn.context, jsn.param));

$UD.onSetActive((jsn) => {
  const tecla = teclas.get(jsn.context);
  if (!tecla) return;
  tecla.ativa = jsn.active !== false;
  tecla.ultima = '';
  redesenhar();
});

$UD.onClear((jsn) => {
  for (const item of jsn.param || []) teclas.delete(item.context);
  redesenhar();
});

$UD.onRun(async (jsn) => {
  const tecla = teclas.get(jsn.context);
  if (!tecla) return;
  deck.ultimoAperto = Date.now();
  const acao = apertar(teclas, deck, jsn.context);
  if (acao.tipo === 'redesenhar') return redesenhar();
  if (acao.tipo === 'nada') return;

  let ok;
  if (acao.tipo === 'painel') {
    ok = await pedir('POST', '/painel');
  } else {
    // Segura já, para a atualização não trocar o app debaixo do dedo antes da confirmação.
    tecla.segura = Date.now() + 90000;
    ok = await pedir('POST', `/apertar?v=${encodeURIComponent(acao.valor)}`);
    if (ok) {
      $UD.setBaseDataIcon(jsn.context, ok.png);
      tecla.ultima = ok.png;
      tecla.segura = Date.now() + ok.segundos * 1000;
    } else tecla.segura = 0;
  }
  if (!ok) $UD.toast('O Folga está fechado, desatualizado ou com a integração desligada.');
});

setInterval(() => {
  if (deck.tela && Date.now() - deck.ultimoAperto > VOLTA_SOZINHO) {
    voltar(deck);
    redesenhar();
  } else atualizar();
}, 2000);
