import { teste, igual, verdade } from './mini.js';
import * as R from '../js/regras.js';

const base = { id: 'a1', nome: 'X', secao: 'animes', status: 'terminei', nota: 5, criadoEm: '2026-12-27T22:00:00Z' };

teste('escala de 6 níveis', () => {
  igual(R.NIVEIS.slice(1), ['péssimo', 'ruim', 'ok', 'bom', 'ótimo', '★ perfeito']);
});

teste('status de jogos tem Sem fim e rótulos de jogo', () => {
  igual(R.statusDaSecao('jogos').map(s => s.rotulo), ['Jogando', 'Terminei', 'Sem fim', 'Quero jogar', 'Larguei']);
  igual(R.statusDaSecao('filmes').map(s => s.rotulo), ['Vendo', 'Terminei', 'Quero ver', 'Larguei']);
  igual([R.rotuloStatus('jogos', 'quero'), R.rotuloStatus('series', 'vendo')], ['Quero jogar', 'Vendo']);
});

teste('regras de nota', () => {
  igual(['terminei', 'semfim', 'vendo', 'larguei', 'quero'].map(R.regraNota), ['obrigatoria', 'obrigatoria', 'opcional', 'opcional', 'nenhuma']);
});

teste('validarItem aceita item válido sem ano', () => {
  igual(R.validarItem(base), []);
  igual(R.validarItem({ ...base, nota: 6 }), []);
  igual(R.validarItem({ ...base, status: 'quero', nota: null }), []);
});

teste('validarItem recusa o que a spec proíbe', () => {
  verdade(R.validarItem({ ...base, nome: '   ' }).length > 0, 'nome vazio');
  verdade(R.validarItem({ ...base, nota: null }).length > 0, 'terminei sem nota');
  verdade(R.validarItem({ ...base, nota: 7 }).length > 0, 'nota fora de 1..6');
  verdade(R.validarItem({ ...base, nota: 0 }).length > 0, 'nota zero');
  verdade(R.validarItem({ ...base, status: 'semfim' }).length > 0, 'semfim fora de jogos');
  verdade(R.validarItem({ ...base, status: 'quero', nota: 3 }).length > 0, 'quero com nota');
});

teste('ordenarSecao: nota desc, empate A–Z, sem nota no fim pelo mais recente', () => {
  const it = (nome, status, nota, criadoEm = '2026-01-01T00:00:00Z') => ({ ...base, id: nome, secao: 'jogos', nome, status, nota, criadoEm });
  const r = R.ordenarSecao([
    it('Celeste', 'larguei', 3),
    it('quero velho', 'quero', null, '2026-01-01T00:00:00Z'),
    it('Minecraft', 'semfim', 6),
    it('vendo sem nota', 'vendo', null, '2026-03-01T00:00:00Z'),
    it('Balatro', 'larguei', 3),
    it('Hades', 'terminei', 5),
    it('quero novo', 'quero', null, '2026-06-01T00:00:00Z'),
    { ...base, nome: 'Outra seção', nota: 6 },
  ], 'jogos');
  igual(r.map(i => i.nome), ['Minecraft', 'Hades', 'Balatro', 'Celeste', 'quero novo', 'vendo sem nota', 'quero velho']);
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
  igual(R.atualizarItem(dados, { ...base, nota: 6 }).itens[0].nota, 6);
  igual(R.removerItem(dados, 'a1').itens, []);
  igual(R.mensagemCommit('adicionar', novo), 'Adiciona Frieren (animes)');
  igual(R.mensagemCommit('atualizar', { nome: 'Dark' }), 'Atualiza Dark');
  igual(R.mensagemCommit('remover', { nome: 'Cats' }), 'Remove Cats');
});

teste('novoId tem 8 caracteres a-z0-9', () => verdade(/^[a-z0-9]{8}$/.test(R.novoId())));
