import { teste, igual, verdade } from './mini.js';
import * as R from '../js/regras.js';

const base = { id: 'a1', nome: 'X', secao: 'animes', status: 'terminei', nota: 5, ano: 2024, criadoEm: '2026-12-27T22:00:00Z' };

teste('status de jogos tem Sem fim e rótulos de jogo', () => {
  igual(R.statusDaSecao('jogos').map(s => s.rotulo), ['Jogando agora', 'Terminei', 'Sem fim', 'Quero jogar', 'Larguei']);
  igual(R.statusDaSecao('filmes').map(s => s.rotulo), ['Vendo agora', 'Terminei', 'Quero ver', 'Larguei']);
});

teste('regras de nota e ano', () => {
  igual(['terminei', 'semfim', 'vendo', 'larguei', 'quero'].map(R.regraNota), ['obrigatoria', 'obrigatoria', 'opcional', 'opcional', 'nenhuma']);
  igual(['terminei', 'larguei', 'vendo', 'semfim', 'quero'].map(R.temAno), [true, true, false, false, false]);
});

teste('validarItem aceita item válido e "não lembro"', () => {
  igual(R.validarItem(base), []);
  igual(R.validarItem({ ...base, ano: null }), []);
});

teste('validarItem recusa o que a spec proíbe', () => {
  verdade(R.validarItem({ ...base, nome: '   ' }).length > 0, 'nome vazio');
  verdade(R.validarItem({ ...base, nota: null }).length > 0, 'terminei sem nota');
  verdade(R.validarItem({ ...base, nota: 8 }).length > 0, 'nota fora de 1..7');
  verdade(R.validarItem({ ...base, status: 'semfim' }).length > 0, 'semfim fora de jogos');
  verdade(R.validarItem({ ...base, status: 'quero', nota: 3, ano: null }).length > 0, 'quero com nota');
  verdade(R.validarItem({ ...base, status: 'vendo', nota: null, ano: 2024 }).length > 0, 'vendo com ano');
});

teste('ordenarGrupo: nota desc, ano desc, "não lembro" e sem nota no fim', () => {
  const it = (nome, nota, ano) => ({ ...base, status: 'larguei', nome, nota, ano });
  const r = R.ordenarGrupo([it('a', 5, null), it('b', null, 2020), it('c', 5, 2023), it('d', 7, 2010), it('e', 5, 2019)], 'larguei');
  igual(r.map(i => i.nome), ['d', 'c', 'e', 'a', 'b']);
});

teste('ordenarGrupo: vendo/quero pelo criadoEm mais recente', () => {
  const it = (nome, criadoEm) => ({ ...base, status: 'quero', nota: null, ano: null, nome, criadoEm });
  igual(R.ordenarGrupo([it('velho', '2026-01-01T00:00:00Z'), it('novo', '2026-06-01T00:00:00Z')], 'quero').map(i => i.nome), ['novo', 'velho']);
});

teste('agruparSecao: ordem dos grupos, omite vazios, filtra seção', () => {
  const itens = [
    { ...base, id: '1', secao: 'jogos', status: 'larguei', nota: 3, ano: null },
    { ...base, id: '2', secao: 'jogos', status: 'semfim', nota: 7, ano: null },
    { ...base, id: '3', secao: 'jogos', status: 'terminei' },
    { ...base, id: '4', secao: 'animes' },
  ];
  igual(R.agruparSecao(itens, 'jogos').map(g => g.status), ['terminei', 'semfim', 'larguei']);
});

teste('primeiraSecaoComItens', () => {
  igual(R.primeiraSecaoComItens([{ ...base, secao: 'animes' }, { ...base, secao: 'jogos' }]), 'jogos');
  igual(R.primeiraSecaoComItens([]), 'filmes');
});

teste('urlGoogle leva o tipo e codifica', () => {
  igual(R.urlGoogle({ ...base, nome: 'Tom & Jerry', secao: 'series' }), 'https://www.google.com/search?q=Tom%20%26%20Jerry%20s%C3%A9rie');
});

teste('mudanças não mutam e mensagens de commit', () => {
  const dados = { itens: [base] };
  const novo = { ...base, id: 'b2', nome: 'Frieren' };
  igual(R.adicionarItem(dados, novo).itens.length, 2);
  igual(dados.itens.length, 1);
  igual(R.atualizarItem(dados, { ...base, nota: 7 }).itens[0].nota, 7);
  igual(R.removerItem(dados, 'a1').itens, []);
  igual(R.mensagemCommit('adicionar', novo), 'Adiciona Frieren (animes)');
  igual(R.mensagemCommit('atualizar', { nome: 'Dark' }), 'Atualiza Dark');
  igual(R.mensagemCommit('remover', { nome: 'Cats' }), 'Remove Cats');
});

teste('novoId tem 8 caracteres a-z0-9', () => verdade(/^[a-z0-9]{8}$/.test(R.novoId())));
