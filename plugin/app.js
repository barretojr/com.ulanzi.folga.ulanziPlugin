// Plugin do Folga para o Ulanzi Deck. O Folga lê os sensores e desenha as teclas; aqui só se pede e mostra.
import fs from 'fs';
import http from 'http';
import path from 'path';
import UlanzideckApi from '../libs/node/ulanzideckApi.js';

const $UD = new UlanzideckApi();
const teclas = new Map(); // context -> { tipo, ativa, ultima, pagina, segura }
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
async function atualizar() {
  if (ocupado) return;
  ocupado = true;
  try {
    const imagens = new Map(); // um pedido por tipo, mesmo com teclas repetidas
    for (const [context, tecla] of teclas) {
      if (!tecla.ativa || Date.now() < tecla.segura) continue; // mostrando a resposta de um aperto
      tecla.pagina = 0; // passou o tempo: discos voltam à visão geral
      if (!imagens.has(tecla.tipo)) imagens.set(tecla.tipo, await pedir('GET', `/tecla?v=${tecla.tipo}`));
      const png = imagens.get(tecla.tipo)?.png;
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
  }
}

$UD.connect('com.ulanzi.ulanzideck.folga');

$UD.onAdd((jsn) => {
  teclas.set(jsn.context, { tipo: jsn.uuid.split('.').pop(), ativa: true, ultima: '', pagina: 0, segura: 0 });
  atualizar();
});

$UD.onSetActive((jsn) => {
  const tecla = teclas.get(jsn.context);
  if (tecla) { tecla.ativa = jsn.active !== false; tecla.ultima = ''; }
});

$UD.onClear((jsn) => {
  for (const item of jsn.param || []) teclas.delete(item.context);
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
  if (tecla.tipo === 'painel') {
    ok = await pedir('POST', '/painel');
  } else if (tecla.tipo === 'discos') {
    // cada aperto mostra o disco seguinte; depois do último volta para todos
    let pagina = tecla.pagina + 1;
    ok = await pedir('GET', `/tecla?v=discos:${pagina}`);
    const geral = await pedir('GET', '/tecla?v=discos');
    if (ok && geral && ok.png === geral.png) pagina = 0;
    if (ok) { tecla.pagina = pagina; mostrar(ok.png, pagina ? 10 : 0); }
  } else {
    ok = await pedir('POST', `/apertar?v=${tecla.tipo}`);
    if (ok) mostrar(ok.png, ok.segundos);
  }
  if (!ok) $UD.toast('O Folga está fechado ou com a integração desligada.');
});

setInterval(atualizar, 2000);
