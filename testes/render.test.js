import { teste, igual, verdade } from './mini.js';
import { htmlSecao, htmlResumo, htmlTambem, escapar } from '../js/render.js';

const doc = (html) => new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
const it = (o) => ({ id: 'x', nome: 'Hades', secao: 'jogos', status: 'terminei', nota: 5, criadoEm: '2026-12-27T22:00:00Z', ...o });

teste('uma lista só, na ordem da nota, sem grupos', () => {
  const d = doc(htmlSecao([it({ id: '1', nome: 'Quero', status: 'quero', nota: null }), it({ id: '2', nome: 'Bom', nota: 4 }), it({ id: '3', nome: 'Mine', status: 'semfim', nota: 6 })], 'jogos', { logado: false }));
  igual(d.querySelectorAll('ul.lista').length, 1);
  igual(d.querySelectorAll('h2, section').length, 0);
  igual([...d.querySelectorAll('li.item a.titulo')].map(a => a.textContent), ['Mine', 'Bom', 'Quero']);
});

teste('linha: etiqueta de status e de nota, link do Google', () => {
  const li = doc(htmlSecao([it({})], 'jogos', { logado: false })).querySelector('li.item');
  igual(li.querySelector('.status').textContent, 'Terminei');
  igual(li.querySelector('.nota').className, 'nota n5');
  igual(li.querySelector('.nota').textContent, 'ótimo');
  igual(li.querySelector('a.titulo').getAttribute('href'), 'https://www.google.com/search?q=Hades%20jogo');
  igual(li.querySelector('a.titulo').getAttribute('target'), '_blank');
});

teste('sem nota mostra só o status; nada de ano', () => {
  const d = doc(htmlSecao([it({ status: 'quero', nota: null })], 'jogos', { logado: false }));
  igual(d.querySelector('.status').textContent, 'Quero jogar');
  igual(d.querySelectorAll('.nota').length, 0);
  igual(d.querySelectorAll('.ano').length, 0);
});

teste('rótulo de status depende da seção', () => {
  igual(doc(htmlSecao([it({ secao: 'filmes', status: 'vendo', nota: null })], 'filmes', { logado: false })).querySelector('.status').textContent, 'Vendo');
});

teste('lápis só logado', () => {
  igual(doc(htmlSecao([it({})], 'jogos', { logado: true })).querySelectorAll('button.editar').length, 1);
  igual(doc(htmlSecao([it({})], 'jogos', { logado: false })).querySelectorAll('button.editar').length, 0);
});

teste('nome com HTML aparece literal', () => {
  const d = doc(htmlSecao([it({ nome: '<b>Tom & "Jerry"</b>' })], 'jogos', { logado: false }));
  igual(d.querySelector('a.titulo').textContent, '<b>Tom & "Jerry"</b>');
  igual(d.querySelectorAll('b').length, 0);
  igual(escapar(`<'&">`), '&lt;&#39;&amp;&quot;&gt;');
});

teste('seção vazia', () => {
  igual(doc(htmlSecao([], 'filmes', { logado: false })).querySelector('.vazio').textContent, 'Nada por aqui ainda.');
  verdade(!doc(htmlSecao([], 'filmes', { logado: false })).querySelector('ul'));
});

teste('busca filtra e destaca o trecho, sem deixar HTML passar', () => {
  const itens = [it({ id: '1', nome: 'Pokémon <b>X</b>' }), it({ id: '2', nome: 'Hades' })];
  const d = doc(htmlSecao(itens, 'jogos', { logado: false, busca: 'POKE' }));
  igual(d.querySelectorAll('li.item').length, 1);
  igual(d.querySelector('a.titulo mark').textContent, 'Poké');
  igual(d.querySelector('a.titulo').textContent, 'Pokémon <b>X</b>');
  igual(d.querySelectorAll('a.titulo b').length, 0);
});

teste('busca sem resultado avisa com o texto escapado', () => {
  const d = doc(htmlSecao([it({})], 'jogos', { logado: false, busca: '<i>zz' }));
  igual(d.querySelector('.vazio').textContent, 'Nada com “<i>zz” em Jogos.');
  igual(d.querySelectorAll('.vazio i').length, 0);
});

teste('linhas levam o índice da cascata (até 18)', () => {
  const itens = Array.from({ length: 25 }, (_, k) => it({ id: String(k), nome: 'N' + String(k).padStart(2, '0') }));
  const lis = [...doc(htmlSecao(itens, 'jogos', { logado: false })).querySelectorAll('li.item')];
  igual([lis[0].style.getPropertyValue('--i'), lis[3].style.getPropertyValue('--i'), lis[24].style.getPropertyValue('--i')], ['0', '3', '18']);
});

teste('resumo: números com singular/plural e barra só de leitura', () => {
  const d = doc(htmlResumo({ total: 1, perfeitos: 1, vendo: 0, porNota: [[6, 1]] }, 'jogos'));
  igual([...d.querySelectorAll('.numeros span')].map(s => s.textContent), ['1jogo', '1perfeito', '0jogando agora']);
  const d2 = doc(htmlResumo({ total: 33, perfeitos: 2, vendo: 3, porNota: [[6, 2], [5, 5], [1, 1]] }, 'animes'));
  igual([...d2.querySelectorAll('.numeros span')].map(s => s.textContent), ['33animes', '2perfeitos', '3vendo agora']);
  const segs = [...d2.querySelectorAll('.barra span')];
  igual(segs.map(s => [s.className, s.style.flexGrow]), [['b6', '2'], ['b5', '5'], ['b1', '1']]);
  igual(d2.querySelectorAll('.barra button, .barra a').length, 0);
  igual(d2.querySelector('.barra').getAttribute('aria-label'), 'Notas: 2 perfeito, 5 ótimo, 1 péssimo');
});

teste('também tem em: um botão por seção, com "e" no fim', () => {
  igual(htmlTambem([]), '');
  const d = doc(htmlTambem([{ id: 'animes', nome: 'Animes', total: 2 }, { id: 'filmes', nome: 'Filmes', total: 1 }, { id: 'series', nome: 'Séries', total: 3 }]));
  igual(d.body.textContent, 'Também tem em Animes (2), Filmes (1) e Séries (3).');
  igual([...d.querySelectorAll('button[data-ir]')].map(b => b.dataset.ir), ['animes', 'filmes', 'series']);
  igual(doc(htmlTambem([{ id: 'animes', nome: 'Animes', total: 1 }])).body.textContent, 'Também tem em Animes (1).');
});
