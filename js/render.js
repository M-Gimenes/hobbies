// Gera o HTML da lista a partir dos itens (funções puras).
import { NIVEIS, ordenarSecao, rotuloStatus, urlGoogle } from './regras.js';

const ICONE_LAPIS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>';

export function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function linha(item, logado) {
  const nota = item.nota ? `<span class="nota n${item.nota}">${NIVEIS[item.nota]}</span>` : '';
  const editar = logado
    ? `<button class="editar" type="button" data-id="${escapar(item.id)}" aria-label="Editar ${escapar(item.nome)}">${ICONE_LAPIS}</button>`
    : '';
  return `<li class="item" data-id="${escapar(item.id)}">`
    + `<a class="titulo" href="${escapar(urlGoogle(item))}" target="_blank" rel="noopener">${escapar(item.nome)}</a>`
    + `<span class="meta"><span class="status">${rotuloStatus(item.secao, item.status)}</span>${nota}${editar}</span></li>`;
}

export function htmlSecao(itens, secaoId, { logado }) {
  const lista = ordenarSecao(itens, secaoId);
  if (!lista.length) return '<p class="vazio">Nada por aqui ainda.</p>';
  return `<ul class="lista">${lista.map(i => linha(i, logado)).join('')}</ul>`;
}
