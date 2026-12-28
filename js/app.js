// Ponto de entrada: carrega os dados, desenha as abas e a lista.
import { SECOES, primeiraSecaoComItens } from './regras.js';
import { htmlSecao, htmlEscala } from './render.js';

const $ = (sel) => document.querySelector(sel);

const estado = { itens: [], secao: 'filmes', token: null };

const ICONE_LUA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>';
const ICONE_SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>';

function secaoDoEndereco() {
  const id = location.hash.slice(1);
  return SECOES.some(s => s.id === id) ? id : null;
}

function mostrar() {
  estado.secao = secaoDoEndereco() ?? primeiraSecaoComItens(estado.itens);
  document.querySelectorAll('.abas button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.secao === estado.secao)));
  $('#lista').innerHTML = htmlSecao(estado.itens, estado.secao, { logado: Boolean(estado.token) });
}

function montarAbas() {
  $('.abas').innerHTML = SECOES.map(s => `<button type="button" role="tab" data-secao="${s.id}">${s.nome}</button>`).join('');
  $('.abas').addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-secao]');
    if (botao) location.hash = botao.dataset.secao;
  });
  window.addEventListener('hashchange', mostrar);
}

function aplicarTema(tema, salvar) {
  document.documentElement.dataset.theme = tema;
  $('#tema').innerHTML = tema === 'dark' ? `${ICONE_SOL} Tema claro` : `${ICONE_LUA} Tema escuro`;
  if (salvar) {
    try { localStorage.setItem('hobbies-tema', tema); } catch (e) { /* sem armazenamento: só não lembra */ }
  }
}

async function carregar() {
  try {
    const resposta = await fetch('dados.json?t=' + Date.now(), { cache: 'no-store' });
    if (!resposta.ok) throw new Error(String(resposta.status));
    estado.itens = (await resposta.json()).itens;
    mostrar();
  } catch (e) {
    $('#lista').innerHTML = '<p class="vazio">Não consegui carregar a lista. Recarregue a página.</p>';
  }
}

montarAbas();
$('#escala').innerHTML = htmlEscala();
aplicarTema(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', false);
$('#tema').addEventListener('click', () => aplicarTema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true));
mostrar();
carregar();
