// Gera o HTML da lista a partir dos itens (funções puras).
import { NIVEIS, agruparSecao, urlGoogle, temAno } from './regras.js';

const ICONE_LAPIS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>';

export function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const etiqueta = (nota) => `<span class="nota n${nota}">${NIVEIS[nota]}</span>`;

function linha(item, logado) {
  const ano = temAno(item.status) ? `<span class="ano">${item.ano ?? 'não lembro'}</span>` : '';
  const nota = item.nota ? etiqueta(item.nota) : '';
  const editar = logado
    ? `<button class="editar" type="button" data-id="${escapar(item.id)}" aria-label="Editar ${escapar(item.nome)}">${ICONE_LAPIS}</button>`
    : '';
  return `<li class="item${item.status === 'larguei' ? ' largado' : ''}" data-id="${escapar(item.id)}">`
    + `<a class="titulo" href="${escapar(urlGoogle(item))}" target="_blank" rel="noopener">${escapar(item.nome)}</a>`
    + `<span class="meta">${ano}${nota}${editar}</span></li>`;
}

export function htmlSecao(itens, secaoId, { logado }) {
  const grupos = agruparSecao(itens, secaoId);
  if (!grupos.length) return '<p class="vazio">Nada por aqui ainda.</p>';
  return grupos.map(g =>
    `<section class="grupo"><h2><span class="nome-grupo">${g.rotulo}</span><span class="contagem">${g.itens.length}</span></h2>`
    + `<ul>${g.itens.map(i => linha(i, logado)).join('')}</ul></section>`
  ).join('');
}

export function htmlEscala() {
  return [1, 2, 3, 4, 5, 6, 7].map(etiqueta).join('');
}
