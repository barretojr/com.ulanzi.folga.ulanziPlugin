export const INICIO = ['cpu', 'gpu', 'ram', 'discos', 'fps', 'rede', 'limpar', 'grupo', 'painel'];

export const DETALHES = {
  cpu: ['cpu-uso', 'cpu-temp', 'cpu-watts', 'cpu-mhz', 'fan'],
  gpu: ['gpu-uso', 'gpu-temp', 'gpu-watts', 'gpu-mhz', 'vram'],
  ram: ['ram', 'reservada', ...Array.from({ length: 10 }, (_, i) => `app:${i + 1}`)],
  discos: ['disco:1', 'disco:2', 'disco:3', 'disco:4', 'disco:5', 'disco:6'],
  rede: ['rede-desce', 'rede-sobe', 'rede-ping', 'rede-agora', 'rede-testar'],
};

export const VOLTA_SOZINHO = 60000;

const FAMILIAS = {
  cpu: 'cpu', 'cpu-uso': 'cpu', 'cpu-temp': 'cpu', 'cpu-watts': 'cpu', 'cpu-mhz': 'cpu',
  gpu: 'gpu', 'gpu-uso': 'gpu', 'gpu-temp': 'gpu', 'gpu-watts': 'gpu', 'gpu-mhz': 'gpu', vram: 'gpu',
  ram: 'ram', reservada: 'ram', discos: 'discos', rede: 'rede',
};

export const novoDeck = () => ({ tela: null, origem: null, pagina: 0, ultimoAperto: 0 });

export function voltar(deck) {
  Object.assign(deck, { tela: null, origem: null, pagina: 0 });
}

const emOrdem = (teclas) =>
  [...teclas].filter(([, t]) => t.ativa).sort(([, a], [, b]) => a.posicao[1] - b.posicao[1] || a.posicao[0] - b.posicao[0]);

export function arrumar(teclas, deck) {
  const ativas = emOrdem(teclas);
  if (deck.tela && !ativas.some(([context]) => context === deck.origem)) voltar(deck);

  const novos = new Map();
  if (!deck.tela) {
    const fixos = new Set(ativas.map(([, t]) => t.fixo).filter(Boolean));
    const livres = INICIO.filter((item) => !fixos.has(item));
    let proximo = 0;
    for (const [context, t] of ativas) novos.set(context, t.fixo || livres[proximo++] || 'vazio');
  } else {
    const itens = DETALHES[deck.tela];
    const outras = ativas.filter(([context]) => context !== deck.origem);
    const paginar = itens.length > outras.length && outras.length > 1;
    const vagas = Math.max(1, outras.length - (paginar ? 1 : 0));
    if (deck.pagina * vagas >= itens.length) deck.pagina = 0;
    const lista = itens.slice(deck.pagina * vagas, (deck.pagina + 1) * vagas);
    outras.forEach(([context], i) => novos.set(context, paginar && i === outras.length - 1 ? 'mais' : lista[i] || 'vazio'));
    novos.set(deck.origem, 'voltar');
  }

  for (const [context, item] of novos) {
    const t = teclas.get(context);
    if (t.item !== item) Object.assign(t, { item, alvo: null, ultima: '', segura: 0 });
  }
}

export function apertar(teclas, deck, context) {
  const tecla = teclas.get(context);
  const item = tecla?.item;
  if (!item || item === 'vazio') return { tipo: 'nada' };

  if (item === 'voltar') {
    voltar(deck);
    return { tipo: 'redesenhar' };
  }
  if (item === 'mais') {
    deck.pagina += 1;
    return { tipo: 'redesenhar' };
  }
  if (item.startsWith('app:')) return tecla.alvo ? { tipo: 'apertar', valor: `fechar:${tecla.alvo}` } : { tipo: 'nada' };
  if (['limpar', 'grupo', 'rede-testar'].includes(item)) return { tipo: 'apertar', valor: item };
  if (item === 'painel') return { tipo: 'painel' };
  if (deck.tela) return { tipo: 'nada' };

  const familia = FAMILIAS[item];
  const sobra = emOrdem(teclas).length > 1;
  if (!familia || !sobra) return { tipo: 'painel' };
  Object.assign(deck, { tela: familia, origem: context, pagina: 0 });
  return { tipo: 'redesenhar' };
}
