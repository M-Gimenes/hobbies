// Gera o HTML da lista a partir dos itens (funções puras).
import { SECOES, NIVEIS, ordenarSecao, rotuloStatus, urlGoogle, filtrarPorNome, trechoEncontrado } from './regras.js';

const ICONE_LAPIS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>';
const SINGULAR = { filmes: 'filme', series: 'série', jogos: 'jogo', animes: 'anime' };
const PLURAL = { filmes: 'filmes', series: 'séries', jogos: 'jogos', animes: 'animes' };

export function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const semEstrela = (n) => NIVEIS[n].replace('★ ', '');

function destacar(nome, busca) {
  const trecho = trechoEncontrado(nome, busca);
  if (!trecho) return escapar(nome);
  const [ini, fim] = trecho;
  return escapar(nome.slice(0, ini)) + `<mark>${escapar(nome.slice(ini, fim))}</mark>` + escapar(nome.slice(fim));
}

function linha(item, logado, indice, busca) {
  const nota = item.nota ? `<span class="nota n${item.nota}">${NIVEIS[item.nota]}</span>` : '';
  const editar = logado
    ? `<button class="editar" type="button" data-id="${escapar(item.id)}" aria-label="Editar ${escapar(item.nome)}">${ICONE_LAPIS}</button>`
    : '';
  return `<li class="item" data-id="${escapar(item.id)}" style="--i:${Math.min(indice, 18)}">`
    + `<a class="titulo" href="${escapar(urlGoogle(item))}" target="_blank" rel="noopener">${destacar(item.nome, busca)}</a>`
    + `<span class="meta"><span class="status">${rotuloStatus(item.secao, item.status)}</span>${nota}${editar}</span></li>`;
}

export function htmlSecao(itens, secaoId, { logado, busca = '' }) {
  const daSecao = itens.filter(i => i.secao === secaoId);
  if (!daSecao.length) return '<p class="vazio">Nada por aqui ainda.</p>';
  const lista = ordenarSecao(filtrarPorNome(daSecao, busca), secaoId);
  if (!lista.length) {
    const nome = SECOES.find(s => s.id === secaoId)?.nome ?? '';
    return `<p class="vazio">Nada com “${escapar(busca.trim())}” em ${nome}.</p>`;
  }
  return `<ul class="lista">${lista.map((i, k) => linha(i, logado, k, busca)).join('')}</ul>`;
}

export function htmlResumo(resumo, secaoId) {
  const { total, perfeitos, vendo, porNota } = resumo;
  const numeros = `<div class="numeros">`
    + `<span><b>${total}</b>${total === 1 ? SINGULAR[secaoId] : PLURAL[secaoId]}</span>`
    + `<span><b>${perfeitos}</b>${perfeitos === 1 ? 'perfeito' : 'perfeitos'}</span>`
    + `<span><b>${vendo}</b>${rotuloStatus(secaoId, 'vendo').toLowerCase()} agora</span></div>`;
  if (!porNota.length) return numeros;
  const rotulo = 'Notas: ' + porNota.map(([n, qtd]) => `${qtd} ${semEstrela(n)}`).join(', ');
  const barra = `<div class="barra" role="img" aria-label="${rotulo}">`
    + porNota.map(([n, qtd]) => `<span class="b${n}" style="flex-grow:${qtd}" title="${semEstrela(n)}: ${qtd}"></span>`).join('')
    + '</div>';
  return numeros + barra;
}

export function htmlTambem(outras) {
  if (!outras.length) return '';
  const botoes = outras.map(s => `<button type="button" data-ir="${escapar(s.id)}">${escapar(s.nome)} (${s.total})</button>`);
  const ultima = botoes.pop();
  return `Também tem em ${botoes.length ? botoes.join(', ') + ' e ' : ''}${ultima}.`;
}
