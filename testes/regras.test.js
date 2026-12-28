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

teste('normalizar tira acento e maiúscula', () => {
  igual(R.normalizar('Pokémon Ação ŌKAMI'), 'pokemon acao okami');
});

teste('filtrarPorNome ignora acento, maiúscula e espaços nas pontas', () => {
  const itens = ['Pokémon Yellow', 'Shōgun', 'Hades', 'hades 2'].map((nome, k) => ({ ...base, id: String(k), nome }));
  igual(R.filtrarPorNome(itens, '  POKE ').map(i => i.nome), ['Pokémon Yellow']);
  igual(R.filtrarPorNome(itens, 'shogun').map(i => i.nome), ['Shōgun']);
  igual(R.filtrarPorNome(itens, 'hades').length, 2);
  igual(R.filtrarPorNome(itens, '').length, 4);
});

teste('trechoEncontrado aponta o trecho certo mesmo com acento', () => {
  igual(R.trechoEncontrado('Pokémon', 'kemo'), [2, 6]);
  igual(R.trechoEncontrado('Shōgun Total', 'OGUN'), [2, 6]);
  igual(R.trechoEncontrado('Hades', 'xyz'), null);
  igual(R.trechoEncontrado('Hades', ''), null);
});

teste('outrasSecoes conta onde mais a busca acha', () => {
  const itens = [
    { ...base, id: '1', secao: 'jogos', nome: 'Naruto Storm' },
    { ...base, id: '2', secao: 'animes', nome: 'Naruto' },
    { ...base, id: '3', secao: 'animes', nome: 'Naruto Shippuden' },
  ];
  igual(R.outrasSecoes(itens, 'naruto', 'jogos'), [{ id: 'animes', nome: 'Animes', total: 2 }]);
  igual(R.outrasSecoes(itens, '', 'jogos'), []);
});

teste('resumoSecao conta total, perfeitos, vendo e notas', () => {
  const it = (id, status, nota) => ({ ...base, id, secao: 'jogos', status, nota });
  const r = R.resumoSecao([it('1', 'terminei', 6), it('2', 'vendo', 5), it('3', 'vendo', null), it('4', 'larguei', 5), it('5', 'quero', null), { ...base, secao: 'animes', nota: 6 }], 'jogos');
  igual([r.total, r.perfeitos, r.vendo], [5, 1, 2]);
});

teste('secaoVizinha anda pelas abas sem dar a volta', () => {
  igual([R.secaoVizinha('jogos', 1), R.secaoVizinha('jogos', -1)], ['animes', 'series']);
  igual([R.secaoVizinha('animes', 1), R.secaoVizinha('filmes', -1)], [null, null]);
});

teste('busca ignora pontuação e acento solto', () => {
  const itens = ['GTA: 5', 'Counter-Strike Go/2', 'Hades'].map((nome, k) => ({ ...base, id: String(k), nome }));
  igual(R.filtrarPorNome(itens, 'gta 5').map(i => i.nome), ['GTA: 5']);
  igual(R.filtrarPorNome(itens, 'counter strike').map(i => i.nome), ['Counter-Strike Go/2']);
  igual(R.trechoEncontrado('GTA: 5', 'gta 5'), [0, 6]);
  igual(R.outrasSecoes([{ ...base, secao: 'animes' }], '´', 'jogos'), []);
});
