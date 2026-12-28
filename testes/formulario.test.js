import { teste, igual, verdade } from './mini.js';
import { itemDoFormulario } from '../js/formulario.js';
import { validarItem } from '../js/regras.js';

const agora = '2026-12-28T10:00:00Z';
const v = (o) => ({ nome: ' Frieren ', secao: 'animes', status: 'terminei', nota: '6', ...o });

teste('novo item: id gerado, criadoEm agora, nome aparado, nota número, sem ano', () => {
  const i = itemDoFormulario(v({}), null, agora);
  igual([i.nome, i.secao, i.status, i.nota, i.criadoEm], ['Frieren', 'animes', 'terminei', 6, agora]);
  igual(Object.keys(i), ['id', 'nome', 'secao', 'status', 'nota', 'criadoEm']);
  verdade(/^[a-z0-9]{8}$/.test(i.id));
  igual(validarItem(i), []);
});

teste('editar mantém id e criadoEm', () => {
  const orig = { id: 'abc12345', criadoEm: '2026-01-01T00:00:00Z' };
  const i = itemDoFormulario(v({}), orig, agora);
  igual([i.id, i.criadoEm], ['abc12345', '2026-01-01T00:00:00Z']);
});

teste('Terminei → Quero descarta a nota', () => {
  const i = itemDoFormulario(v({ status: 'quero' }), null, agora);
  igual(i.nota, null);
  igual(validarItem(i), []);
});

teste('Vendo mantém nota opcional', () => {
  igual([itemDoFormulario(v({ status: 'vendo', nota: '5' }), null, agora).nota, itemDoFormulario(v({ status: 'vendo', nota: '' }), null, agora).nota], [5, null]);
});

teste('Sem fim em Filmes é recusado pela validação', () => {
  verdade(validarItem(itemDoFormulario(v({ secao: 'filmes', status: 'semfim' }), null, agora)).length > 0);
});
