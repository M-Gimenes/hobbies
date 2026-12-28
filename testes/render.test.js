import { teste, igual, verdade } from './mini.js';
import { htmlSecao, htmlEscala, escapar } from '../js/render.js';

const doc = (html) => new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
const it = (o) => ({ id: 'x', nome: 'Hades', secao: 'jogos', status: 'terminei', nota: 6, ano: null, criadoEm: '2026-12-27T22:00:00Z', ...o });

teste('grupos na ordem com rótulos de jogos e contagem', () => {
  const d = doc(htmlSecao([it({ id: '1', status: 'quero', nota: null }), it({ id: '2' }), it({ id: '3', status: 'semfim', nota: 4 })], 'jogos', { logado: false }));
  igual([...d.querySelectorAll('.nome-grupo')].map(e => e.textContent), ['Terminei', 'Sem fim', 'Quero jogar']);
  igual(d.querySelector('.contagem').textContent, '1');
});

teste('linha: "não lembro", etiqueta, link do Google', () => {
  const li = doc(htmlSecao([it({})], 'jogos', { logado: false })).querySelector('li.item');
  igual(li.querySelector('.ano').textContent, 'não lembro');
  igual(li.querySelector('.nota').className, 'nota n6');
  igual(li.querySelector('.nota').textContent, 'ótimo');
  igual(li.querySelector('a.titulo').getAttribute('href'), 'https://www.google.com/search?q=Hades%20jogo');
  igual(li.querySelector('a.titulo').getAttribute('target'), '_blank');
});

teste('sem ano em vendo/semfim/quero e sem etiqueta sem nota', () => {
  const d = doc(htmlSecao([it({ status: 'vendo', nota: null }), it({ id: 'y', status: 'semfim', nota: 7 })], 'jogos', { logado: false }));
  igual(d.querySelectorAll('.ano').length, 0);
  igual(d.querySelectorAll('.nota').length, 1);
});

teste('Larguei marca .largado; lápis só logado', () => {
  const html = htmlSecao([it({ status: 'larguei', nota: 2, ano: 2019 })], 'jogos', { logado: true });
  const d = doc(html);
  verdade(d.querySelector('li.item').classList.contains('largado'));
  igual(d.querySelector('.ano').textContent, '2019');
  igual(d.querySelectorAll('button.editar').length, 1);
  igual(doc(htmlSecao([it({})], 'jogos', { logado: false })).querySelectorAll('button.editar').length, 0);
});

teste('nome com HTML aparece literal', () => {
  const d = doc(htmlSecao([it({ nome: '<b>Tom & "Jerry"</b>' })], 'jogos', { logado: false }));
  igual(d.querySelector('a.titulo').textContent, '<b>Tom & "Jerry"</b>');
  igual(d.querySelectorAll('b').length, 0);
  igual(escapar(`<'&">`), '&lt;&#39;&amp;&quot;&gt;');
});

teste('seção vazia e escala', () => {
  igual(doc(htmlSecao([], 'filmes', { logado: false })).querySelector('.vazio').textContent, 'Nada por aqui ainda.');
  igual([...doc(htmlEscala()).querySelectorAll('.nota')].map(e => e.textContent), ['muito ruim', 'ruim', 'fraco', 'ok', 'bom', 'ótimo', '★ perfeito']);
});
