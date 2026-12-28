import { teste, igual, verdade } from './mini.js';
import { htmlSecao, escapar } from '../js/render.js';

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
