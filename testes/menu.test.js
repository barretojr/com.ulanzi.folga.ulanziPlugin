import test from 'node:test';
import assert from 'node:assert/strict';
import { DETALHES, apertar, arrumar, novoDeck } from '../plugin/menu.js';

function montar(quantas, fixos = {}) {
  const teclas = new Map();
  for (let i = 0; i < quantas; i++)
    teclas.set(`t${i}`, { ativa: true, posicao: [i % 5, Math.floor(i / 5)], fixo: fixos[i] || '', item: null, alvo: null });
  const deck = novoDeck();
  arrumar(teclas, deck);
  return { teclas, deck };
}

const itens = (teclas) => [...teclas.values()].map((t) => t.item);

function tocar({ teclas, deck }, context) {
  const acao = apertar(teclas, deck, context);
  arrumar(teclas, deck);
  return acao;
}

test('tela inicial sem repetir e com as sobras em branco', () => {
  const { teclas } = montar(12);
  assert.deepEqual(itens(teclas), ['cpu', 'gpu', 'ram', 'discos', 'fps', 'rede', 'limpar', 'grupo', 'painel', 'vazio', 'vazio', 'vazio']);
});

test('tecla fixa fica no item dela e as automáticas não o repetem', () => {
  const { teclas } = montar(5, { 0: 'ram', 3: 'gpu-temp' });
  assert.deepEqual(itens(teclas), ['ram', 'cpu', 'gpu', 'gpu-temp', 'discos']);
});

test('apertar uma tecla fixa transforma as outras, inclusive as fixas, no detalhe', () => {
  const m = montar(8, { 2: 'cpu-temp', 5: 'painel' });
  assert.equal(tocar(m, 't2').tipo, 'redesenhar');
  assert.deepEqual(itens(m.teclas), ['cpu-uso', 'cpu-temp', 'voltar', 'cpu-watts', 'cpu-mhz', 'fan', 'vazio', 'vazio']);
  assert.equal(tocar(m, 't0').tipo, 'nada');
  tocar(m, 't2');
  assert.equal(m.teclas.get('t2').item, 'cpu-temp');
  assert.equal(m.teclas.get('t5').item, 'painel');
});

test('com poucas teclas o detalhe pagina', () => {
  const m = montar(4);
  tocar(m, 't2');
  assert.deepEqual(itens(m.teclas), ['ram', 'reservada', 'voltar', 'mais']);
  tocar(m, 't3');
  assert.deepEqual(itens(m.teclas), ['app:1', 'app:2', 'voltar', 'mais']);
  for (let i = 0; i < Math.ceil(DETALHES.ram.length / 2) - 1; i++) tocar(m, 't3');
  assert.deepEqual(itens(m.teclas), ['ram', 'reservada', 'voltar', 'mais']);
});

test('ações pedem ao Folga e leitura sem detalhe abre o app', () => {
  const m = montar(9);
  assert.deepEqual(tocar(m, 't6'), { tipo: 'apertar', valor: 'limpar' });
  assert.deepEqual(tocar(m, 't7'), { tipo: 'apertar', valor: 'grupo' });
  assert.equal(tocar(m, 't8').tipo, 'painel');
  assert.equal(tocar(m, 't4').tipo, 'painel');
  tocar(m, 't2');
  const app = [...m.teclas.entries()].find(([, t]) => t.item === 'app:1');
  assert.equal(tocar(m, app[0]).tipo, 'nada');
  app[1].alvo = 'discord';
  assert.deepEqual(tocar(m, app[0]), { tipo: 'apertar', valor: 'fechar:discord' });
});

test('sair da página da tecla apertada volta ao início', () => {
  const m = montar(6);
  tocar(m, 't0');
  m.teclas.get('t0').ativa = false;
  arrumar(m.teclas, m.deck);
  assert.equal(m.deck.tela, null);
  assert.equal(m.teclas.get('t1').item, 'cpu');
});

test('uma tecla sozinha não entra em detalhe', () => {
  const m = montar(1, { 0: 'cpu' });
  assert.equal(tocar(m, 't0').tipo, 'painel');
});
