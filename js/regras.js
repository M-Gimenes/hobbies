// Regras de domínio do Hobbies: seções, status, notas, validação e ordem.

export const SECOES = [
  { id: 'filmes', nome: 'Filmes', tipo: 'filme' },
  { id: 'series', nome: 'Séries', tipo: 'série' },
  { id: 'jogos', nome: 'Jogos', tipo: 'jogo' },
  { id: 'animes', nome: 'Animes', tipo: 'anime' },
];

export const NIVEIS = ['', 'muito ruim', 'ruim', 'fraco', 'ok', 'bom', 'ótimo', '★ perfeito'];

const STATUS_GERAL = [
  { id: 'vendo', rotulo: 'Vendo agora' },
  { id: 'terminei', rotulo: 'Terminei' },
  { id: 'quero', rotulo: 'Quero ver' },
  { id: 'larguei', rotulo: 'Larguei' },
];

const STATUS_JOGOS = [
  { id: 'vendo', rotulo: 'Jogando agora' },
  { id: 'terminei', rotulo: 'Terminei' },
  { id: 'semfim', rotulo: 'Sem fim' },
  { id: 'quero', rotulo: 'Quero jogar' },
  { id: 'larguei', rotulo: 'Larguei' },
];

const ORDEM_POR_NOTA = new Set(['terminei', 'semfim', 'larguei']);

export function statusDaSecao(secaoId) {
  return secaoId === 'jogos' ? STATUS_JOGOS : STATUS_GERAL;
}

export function regraNota(status) {
  if (status === 'terminei' || status === 'semfim') return 'obrigatoria';
  if (status === 'vendo' || status === 'larguei') return 'opcional';
  return 'nenhuma';
}

export function temAno(status) {
  return status === 'terminei' || status === 'larguei';
}

export function validarItem(item) {
  const erros = [];
  if (typeof item.id !== 'string' || !item.id) erros.push('Item sem id.');
  if (typeof item.nome !== 'string' || !item.nome.trim()) erros.push('Escreva o nome.');
  if (!SECOES.some(s => s.id === item.secao)) erros.push('Escolha uma seção.');
  if (!statusDaSecao(item.secao).some(s => s.id === item.status)) erros.push('Escolha um status válido pra essa seção.');

  const regra = regraNota(item.status);
  const notaValida = Number.isInteger(item.nota) && item.nota >= 1 && item.nota <= 7;
  if (regra === 'obrigatoria' && !notaValida) erros.push('Escolha uma nota.');
  if (regra === 'opcional' && item.nota !== null && !notaValida) erros.push('Nota inválida.');
  if (regra === 'nenhuma' && item.nota !== null) erros.push('Esse status não leva nota.');

  if (temAno(item.status)) {
    const anoValido = item.ano === null || (Number.isInteger(item.ano) && item.ano >= 1900 && item.ano <= 2100);
    if (!anoValido) erros.push('Ano inválido.');
  } else if (item.ano !== null) {
    erros.push('Esse status não leva ano.');
  }

  if (typeof item.criadoEm !== 'string' || !item.criadoEm) erros.push('Item sem data de criação.');
  return erros;
}

// null vai pro fim; maiores primeiro.
const desc = (a, b) => (a === null) - (b === null) || (b ?? 0) - (a ?? 0);

export function ordenarGrupo(itens, status) {
  const copia = [...itens];
  if (ORDEM_POR_NOTA.has(status)) {
    return copia.sort((a, b) => desc(a.nota, b.nota) || desc(a.ano, b.ano) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }
  return copia.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function agruparSecao(itens, secaoId) {
  const daSecao = itens.filter(i => i.secao === secaoId);
  return statusDaSecao(secaoId)
    .map(({ id, rotulo }) => ({ status: id, rotulo, itens: ordenarGrupo(daSecao.filter(i => i.status === id), id) }))
    .filter(g => g.itens.length > 0);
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
