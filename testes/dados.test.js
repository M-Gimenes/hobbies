import { teste, igual } from './mini.js';
import { validarItem } from '../js/regras.js';

const dados = await (await fetch('../dados.json?t=' + Date.now())).json();
const conta = (f) => dados.itens.filter(f).length;

teste('dados.json: 94 itens, todos válidos', () => {
  igual(dados.itens.length, 94);
  igual(dados.itens.flatMap(i => validarItem(i).map(e => `${i.nome}: ${e}`)), []);
});

teste('dados.json: contagens por seção e status', () => {
  igual([conta(i => i.secao === 'animes'), conta(i => i.secao === 'jogos'), conta(i => i.secao === 'filmes' || i.secao === 'series')], [33, 61, 0]);
  igual(['quero', 'vendo', 'terminei', 'larguei'].map(s => conta(i => i.secao === 'animes' && i.status === s)), [4, 3, 17, 9]);
  igual(['terminei', 'semfim', 'larguei'].map(s => conta(i => i.secao === 'jogos' && i.status === s)), [27, 17, 17]);
});

teste('dados.json: conversões pontuais', () => {
  const n = (nome) => dados.itens.find(i => i.nome === nome);
  igual(dados.itens.filter(i => i.nota === 7).map(i => i.nome).sort(), ['Attack on Titan', 'Hollow Knight: Silksong', 'Minecraft', 'Your lie in April']);
  igual([n('Jujutsu Kaisen').status, n('Jujutsu Kaisen').nota], ['vendo', 6]);
  igual([n('Charlotte').nota, n('Zankyou no Terror').nota, n('Parasyte').nota, n('Celeste').nota], [4, 5, 1, 3]);
  igual([n('Chants of Sennar').status, n('Boruto').nota, n('Mob Psycho').nota], ['terminei', 3, null]);
  igual(dados.itens.every(i => i.ano === null), true);
});
