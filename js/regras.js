// Regras de domínio do Hobbies: seções, status, notas, validação e ordem.

export const SECOES = [
  { id: 'filmes', nome: 'Filmes', tipo: 'filme' },
  { id: 'series', nome: 'Séries', tipo: 'série' },
  { id: 'jogos', nome: 'Jogos', tipo: 'jogo' },
  { id: 'animes', nome: 'Animes', tipo: 'anime' },
];

export const NIVEIS = ['', 'péssimo', 'ruim', 'ok', 'bom', 'ótimo', '★ perfeito'];

const STATUS_GERAL = [
  { id: 'vendo', rotulo: 'Vendo' },
  { id: 'terminei', rotulo: 'Terminei' },
  { id: 'quero', rotulo: 'Quero ver' },
  { id: 'larguei', rotulo: 'Larguei' },
];

const STATUS_JOGOS = [
  { id: 'vendo', rotulo: 'Jogando' },
  { id: 'terminei', rotulo: 'Terminei' },
  { id: 'semfim', rotulo: 'Sem fim' },
  { id: 'quero', rotulo: 'Quero jogar' },
  { id: 'larguei', rotulo: 'Larguei' },
];

export function statusDaSecao(secaoId) {
  return secaoId === 'jogos' ? STATUS_JOGOS : STATUS_GERAL;
}

export function regraNota(status) {
  if (status === 'terminei' || status === 'semfim') return 'obrigatoria';
  if (status === 'vendo' || status === 'larguei') return 'opcional';
  return 'nenhuma';
}

export function validarItem(item) {
  const erros = [];
  if (typeof item.id !== 'string' || !item.id) erros.push('Item sem id.');
  if (typeof item.nome !== 'string' || !item.nome.trim()) erros.push('Escreva o nome.');
  if (!SECOES.some(s => s.id === item.secao)) erros.push('Escolha uma seção.');
  if (!statusDaSecao(item.secao).some(s => s.id === item.status)) erros.push('Escolha um status válido pra essa seção.');

  const regra = regraNota(item.status);
  const notaValida = Number.isInteger(item.nota) && item.nota >= 1 && item.nota < NIVEIS.length;
  if (regra === 'obrigatoria' && !notaValida) erros.push('Escolha uma nota.');
  if (regra === 'opcional' && item.nota !== null && !notaValida) erros.push('Nota inválida.');
  if (regra === 'nenhuma' && item.nota !== null) erros.push('Esse status não leva nota.');

  if (typeof item.criadoEm !== 'string' || !item.criadoEm) erros.push('Item sem data de criação.');
  return erros;
}

export function rotuloStatus(secaoId, status) {
  return statusDaSecao(secaoId).find(s => s.id === status)?.rotulo ?? '';
}

// Lista da seção: com nota primeiro (maior nota, depois A–Z); sem nota no fim (mais recente primeiro).
export function ordenarSecao(itens, secaoId) {
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
  return itens
    .filter(i => i.secao === secaoId)
    .sort((a, b) => {
      if ((a.nota === null) !== (b.nota === null)) return a.nota === null ? 1 : -1;
      if (a.nota !== null) return b.nota - a.nota || porNome(a, b);
      return b.criadoEm.localeCompare(a.criadoEm) || porNome(a, b);
    });
}

export function primeiraSecaoComItens(itens) {
  const achada = SECOES.find(s => itens.some(i => i.secao === s.id));
  return achada ? achada.id : 'filmes';
}

export function urlGoogle(item) {
  const tipo = SECOES.find(s => s.id === item.secao)?.tipo ?? '';
  return 'https://www.google.com/search?q=' + encodeURIComponent(`${item.nome} ${tipo}`.trim());
}

export function novoId() {
  const alfabeto = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, b => alfabeto[b % alfabeto.length]).join('');
}

export function adicionarItem(dados, item) {
  return { ...dados, itens: [...dados.itens, item] };
}

export function atualizarItem(dados, item) {
  return { ...dados, itens: dados.itens.map(i => (i.id === item.id ? item : i)) };
}

export function removerItem(dados, id) {
  return { ...dados, itens: dados.itens.filter(i => i.id !== id) };
}

export function mensagemCommit(acao, item) {
  if (acao === 'adicionar') return `Adiciona ${item.nome} (${item.secao})`;
  if (acao === 'atualizar') return `Atualiza ${item.nome}`;
  return `Remove ${item.nome}`;
}

// ---------- Busca ----------

// Sem acento, minúsculo, pontuação vira espaço e espaços repetidos viram um.
export function normalizar(texto) {
  return String(texto).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ');
}

const alvoDaBusca = (busca) => normalizar(busca ?? '').trim();

export function filtrarPorNome(itens, busca) {
  const alvo = alvoDaBusca(busca);
  return alvo ? itens.filter(i => normalizar(i.nome).includes(alvo)) : itens;
}

// Posição [início, fim) do trecho buscado no nome original, mesmo com acentos.
export function trechoEncontrado(nome, busca) {
  const alvo = alvoDaBusca(busca);
  if (!alvo) return null;
  let plano = '';
  const origem = [];
  let pos = 0;
  for (const ch of nome) {
    let n = normalizar(ch);
    if (n === ' ' && plano.endsWith(' ')) n = '';
    for (let k = 0; k < n.length; k++) origem.push(pos);
    plano += n;
    pos += ch.length;
  }
  origem.push(pos);
  const k = plano.indexOf(alvo);
  return k < 0 ? null : [origem[k], origem[k + alvo.length]];
}

export function outrasSecoes(itens, busca, secaoAtual) {
  if (!alvoDaBusca(busca)) return [];
  return SECOES
    .filter(s => s.id !== secaoAtual)
    .map(s => ({ id: s.id, nome: s.nome, total: filtrarPorNome(itens.filter(i => i.secao === s.id), busca).length }))
    .filter(s => s.total > 0);
}

// ---------- Resumo da aba ----------

export function resumoSecao(itens, secaoId) {
  const daSecao = itens.filter(i => i.secao === secaoId);
  const maior = NIVEIS.length - 1;
  return {
    total: daSecao.length,
    perfeitos: daSecao.filter(i => i.nota === maior).length,
    vendo: daSecao.filter(i => i.status === 'vendo').length,
  };
}

// Aba ao lado (passo 1 = próxima, -1 = anterior); null nas pontas.
export function secaoVizinha(secaoId, passo) {
  return SECOES[SECOES.findIndex(s => s.id === secaoId) + passo]?.id ?? null;
}
