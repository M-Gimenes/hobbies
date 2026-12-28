import { teste, igual, verdade } from './mini.js';
import { validarItem } from '../js/regras.js';

// Confere o arquivo real e uma cópia com uma edição a mais: o teste precisa
// continuar verde depois que a lista mudar pelo site.
const real = await (await fetch('../dados.json?t=' + Date.now())).json();
const editado = {
  itens: [...real.itens, { id: 'zz999999', nome: 'Teste', secao: 'filmes', status: 'terminei', nota: 4, criadoEm: '2026-12-28T10:00:00Z' }],
};
const CAMPOS = ['id', 'nome', 'secao', 'status', 'nota', 'criadoEm'];

for (const [rotulo, dados] of [['dados.json', real], ['dados.json depois de uma edição', editado]]) {
  teste(`${rotulo}: lista com todos os itens válidos`, () => {
    verdade(Array.isArray(dados.itens) && dados.itens.length > 0, 'lista vazia ou ausente');
    igual(dados.itens.flatMap(i => validarItem(i).map(e => `${i.nome}: ${e}`)), []);
  });

  teste(`${rotulo}: ids únicos`, () => {
    igual(new Set(dados.itens.map(i => i.id)).size, dados.itens.length);
  });

  teste(`${rotulo}: só os campos do modelo (sem ano)`, () => {
    igual(dados.itens.filter(i => Object.keys(i).join() !== CAMPOS.join()).map(i => i.nome), []);
  });
}
